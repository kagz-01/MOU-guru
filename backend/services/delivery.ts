// backend/services/delivery.ts
// Production delivery service for WhatsApp Business API (Meta Graph API v17+) and SMS.
// Supports template messaging, delivery receipt hooks, and graceful SMS fallback.

import { sendSMS } from "./notifications.ts";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface TemplateComponent {
  type: "header" | "body" | "button";
  parameters: Array<
    { type: "text"; text: string } | { type: "url"; text: string }
  >;
  sub_type?: string;
  index?: number;
}

export interface DeliveryOptions {
  // Named template (pre-approved in Meta Business Manager)
  templateName?: string;
  templateLanguage?: string;
  templateComponents?: TemplateComponent[];
  // Plain-text options
  previewUrl?: boolean;
  // SMS fallback: if WhatsApp fails, retry via SMS
  smsOnFail?: boolean;
  smsFallbackMessage?: string;
}

export interface DeliveryResult {
  success: boolean;
  id?: string; // Africa's Talking / internal delivery ID
  waMessageId?: string; // Meta API message ID (for webhook correlation)
  channel: "whatsapp" | "sms" | "mock";
  fallbackUsed?: boolean;
}

export interface DeliveryAdapter {
  name: string;
  sendPhoneSMS(
    phone: string,
    message: string,
    opts?: DeliveryOptions,
  ): Promise<DeliveryResult>;
  sendWhatsApp(
    phone: string,
    message: string,
    opts?: DeliveryOptions,
  ): Promise<DeliveryResult>;
}

// ---------------------------------------------------------------------------
// Adapter Registry
// ---------------------------------------------------------------------------

const adapters = new Map<string, DeliveryAdapter>();

export function registerDeliveryAdapter(adapter: DeliveryAdapter) {
  adapters.set(adapter.name, adapter);
}

export function listDeliveryAdapters(): string[] {
  return Array.from(adapters.keys());
}

export function getDeliveryAdapter(name: string): DeliveryAdapter | null {
  return adapters.get(name) ?? null;
}

// ---------------------------------------------------------------------------
// Main Dispatch — with automatic SMS fallback
// ---------------------------------------------------------------------------

export async function sendDelivery(
  channel: "whatsapp" | "sms",
  recipient: string,
  message: string,
  opts?: DeliveryOptions,
): Promise<DeliveryResult> {
  const adapterName = channel === "whatsapp"
    ? Deno.env.get("DEFAULT_WHATSAPP_ADAPTER") || "whatsapp_business"
    : Deno.env.get("DEFAULT_SMS_ADAPTER") || "africas_talking";

  const adapter = adapters.get(adapterName) ?? adapters.get("mock_delivery");

  if (!adapter) {
    console.warn("[Delivery] No adapter found — returning failure.");
    return { success: false, channel };
  }

  if (channel === "whatsapp") {
    const result = await adapter.sendWhatsApp(recipient, message, opts);
    // Automatic SMS fallback if WhatsApp fails and caller opts in
    if (!result.success && opts?.smsOnFail) {
      const fallbackMsg = opts.smsFallbackMessage || message;
      console.warn(
        `[Delivery] WhatsApp failed. Falling back to SMS for ${recipient}.`,
      );
      const smsAdapter = adapters.get("africas_talking") ??
        adapters.get("mock_delivery");
      if (smsAdapter) {
        const smsResult = await smsAdapter.sendPhoneSMS(
          recipient,
          fallbackMsg,
          opts,
        );
        return { ...smsResult, fallbackUsed: true };
      }
    }
    return result;
  }

  return adapter.sendPhoneSMS(recipient, message, opts);
}

// ---------------------------------------------------------------------------
// Mock Adapter (always registered for local dev / CI)
// ---------------------------------------------------------------------------

export const MockDeliveryAdapter: DeliveryAdapter = {
  name: "mock_delivery",
  sendPhoneSMS(phone, message, _opts) {
    console.log("[MockDelivery] SMS to", phone, "→", message.substring(0, 80));
    return Promise.resolve({
      success: true,
      id: `sms-${Math.random().toString(36).slice(2, 8)}`,
      channel: "mock" as const,
    });
  },
  sendWhatsApp(phone, message, _opts) {
    console.log(
      "[MockDelivery] WhatsApp to",
      phone,
      "→",
      message.substring(0, 80),
    );
    return Promise.resolve({
      success: true,
      id: `wa-${Math.random().toString(36).slice(2, 8)}`,
      waMessageId: `mock-wa-${crypto.randomUUID().slice(0, 8)}`,
      channel: "mock" as const,
    });
  },
};

// ---------------------------------------------------------------------------
// Africa's Talking SMS Adapter
// ---------------------------------------------------------------------------

export const AfricaTalkingSMSAdapter: DeliveryAdapter = {
  name: "africas_talking",
  async sendPhoneSMS(phone, message, _opts) {
    const success = await sendSMS(phone, message);
    return {
      success,
      id: success ? `at-${crypto.randomUUID().slice(0, 8)}` : undefined,
      channel: "sms" as const,
    };
  },
  sendWhatsApp(_phone, _message, _opts) {
    console.warn("[AfricaTalkingSMS] WhatsApp not supported on this adapter.");
    return Promise.resolve({ success: false, channel: "sms" as const });
  },
};

// ---------------------------------------------------------------------------
// WhatsApp Business API Adapter (Meta Graph API)
// ---------------------------------------------------------------------------

const WA_API_URL = Deno.env.get("WHATSAPP_BUSINESS_API_URL") ||
  "https://graph.facebook.com/v17.0";
const WA_PHONE_ID = Deno.env.get("WHATSAPP_BUSINESS_PHONE_NUMBER_ID");
const WA_TOKEN = Deno.env.get("WHATSAPP_BUSINESS_ACCESS_TOKEN");

export const WhatsAppBusinessAdapter: DeliveryAdapter = {
  name: "whatsapp_business",

  sendPhoneSMS(_phone, _message, _opts) {
    console.warn(
      "[WhatsAppBusiness] SMS not supported — use AfricaTalking adapter.",
    );
    return Promise.resolve({ success: false, channel: "sms" as const });
  },

  async sendWhatsApp(phone, message, opts) {
    // If credentials are missing, fall back to mock gracefully
    if (!WA_PHONE_ID || !WA_TOKEN) {
      console.warn("[WhatsAppBusiness] Missing env vars — using mock adapter.");
      return MockDeliveryAdapter.sendWhatsApp(phone, message, opts);
    }

    // Normalize phone: strip leading + and spaces
    const normalizedPhone = phone.replace(/\s+/g, "").replace(/^\+/, "");

    try {
      let payload: Record<string, unknown>;

      if (opts?.templateName) {
        // ----- Template Message (recommended for outbound / first-contact) -----
        payload = {
          messaging_product: "whatsapp",
          to: normalizedPhone,
          type: "template",
          template: {
            name: opts.templateName,
            language: { code: opts.templateLanguage || "en" },
            components: opts.templateComponents || [],
          },
        };
      } else {
        // ----- Plain text message (only allowed within 24-hr window) -----
        payload = {
          messaging_product: "whatsapp",
          to: normalizedPhone,
          type: "text",
          text: { body: message, preview_url: opts?.previewUrl ?? true },
        };
      }

      const res = await fetch(`${WA_API_URL}/${WA_PHONE_ID}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${WA_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));

      if (res.ok) {
        const waMessageId = (json?.messages as Array<{ id?: string }>)?.[0]?.id;
        console.log(
          `[WhatsAppBusiness] Sent ✓ msgId=${
            waMessageId ?? "?"
          } to ${normalizedPhone}`,
        );
        return {
          success: true,
          waMessageId,
          id: waMessageId,
          channel: "whatsapp" as const,
        };
      }

      const errCode = (json?.error as { code?: number })?.code;
      const errMsg = (json?.error as { message?: string })?.message ??
        "Unknown error";
      console.error(
        `[WhatsAppBusiness] Failed (${res.status}), code=${errCode}: ${errMsg}`,
      );
      return { success: false, channel: "whatsapp" as const };
    } catch (err) {
      console.error("[WhatsAppBusiness] Network error:", err);
      return { success: false, channel: "whatsapp" as const };
    }
  },
};

// ---------------------------------------------------------------------------
// Bootstrap — register all adapters
// ---------------------------------------------------------------------------

registerDeliveryAdapter(MockDeliveryAdapter);
registerDeliveryAdapter(AfricaTalkingSMSAdapter);
registerDeliveryAdapter(WhatsAppBusinessAdapter);

export default {
  registerDeliveryAdapter,
  listDeliveryAdapters,
  getDeliveryAdapter,
  sendDelivery,
  MockDeliveryAdapter,
  AfricaTalkingSMSAdapter,
  WhatsAppBusinessAdapter,
};
