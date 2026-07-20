// backend/services/delivery.ts
// Notification/delivery service skeleton to support WhatsApp and SMS adapters

import { sendSMS } from "./notifications.ts";

export interface DeliveryOptions {
  templateName?: string;
  templateLanguage?: string;
  templateComponents?: Record<string, unknown>[];
  previewUrl?: boolean;
}

export interface DeliveryAdapter {
  name: string;
  sendPhoneSMS(
    phone: string,
    message: string,
    options?: DeliveryOptions
  ): Promise<{ success: boolean; id?: string }>;
  sendWhatsApp(
    phone: string,
    message: string,
    options?: DeliveryOptions
  ): Promise<{ success: boolean; id?: string }>;
}

const adapters = new Map<string, DeliveryAdapter>();

export function registerDeliveryAdapter(adapter: DeliveryAdapter) {
  adapters.set(adapter.name, adapter);
}

export function listDeliveryAdapters() {
  return Array.from(adapters.keys());
}

export function getDeliveryAdapter(name: string) {
  return adapters.get(name) ?? null;
}

export function sendDelivery(
  channel: "whatsapp" | "sms",
  recipient: string,
  message: string,
  options?: DeliveryOptions
): Promise<{ success: boolean; id?: string }> {
  const adapterName = channel === "whatsapp"
    ? Deno.env.get("DEFAULT_WHATSAPP_ADAPTER") || "whatsapp_business"
    : Deno.env.get("DEFAULT_SMS_ADAPTER") || "africas_talking";

  const adapter = adapters.get(adapterName) ?? adapters.get("mock_delivery");
  if (!adapter) {
    return Promise.resolve({ success: false });
  }

  if (channel === "whatsapp") {
    return adapter.sendWhatsApp(recipient, message, options);
  }

  return adapter.sendPhoneSMS(recipient, message, options);
}

// Mock adapter
export const MockDeliveryAdapter: DeliveryAdapter = {
  name: "mock_delivery",
  sendPhoneSMS(phone, message, options) {
    console.log("[MockDelivery] SMS to", phone, message, options || "");
    return Promise.resolve({
      success: true,
      id: `sms-${Math.random().toString(36).slice(2, 8)}`,
    });
  },
  sendWhatsApp(phone, message, options) {
    console.log("[MockDelivery] WhatsApp to", phone, message, options || "");
    return Promise.resolve({
      success: true,
      id: `wa-${Math.random().toString(36).slice(2, 8)}`,
    });
  },
};

export const AfricaTalkingSMSAdapter: DeliveryAdapter = {
  name: "africas_talking",
  async sendPhoneSMS(phone, message, _options) {
    const success = await sendSMS(phone, message);
    return {
      success,
      id: success ? `at-${crypto.randomUUID().slice(0, 8)}` : undefined,
    };
  },
  sendWhatsApp(_phone: string, _message: string, _options?: DeliveryOptions) {
    console.warn(
      "[AfricaTalkingSMSAdapter] WhatsApp is not supported on Africa's Talking SMS adapter.",
    );
    return Promise.resolve({ success: false });
  },
};

const WHATSAPP_API_URL = Deno.env.get("WHATSAPP_BUSINESS_API_URL") ||
  "https://graph.facebook.com/v17.0";
const WHATSAPP_PHONE_NUMBER_ID = Deno.env.get("WHATSAPP_BUSINESS_PHONE_NUMBER_ID");
const WHATSAPP_TOKEN = Deno.env.get("WHATSAPP_BUSINESS_ACCESS_TOKEN");

export const WhatsAppBusinessAdapter: DeliveryAdapter = {
  name: "whatsapp_business",
  sendPhoneSMS(_phone, _message, _options) {
    console.warn(
      "[WhatsAppBusiness] SMS is not supported on WhatsApp Business adapter. Use sendWhatsApp instead.",
    );
    return Promise.resolve({ success: false });
  },
  async sendWhatsApp(phone, message, options) {
    if (!WHATSAPP_PHONE_NUMBER_ID || !WHATSAPP_TOKEN) {
      console.warn(
        "[WhatsAppBusiness] Missing WhatsApp environment variables. Falling back to mock.",
      );
      return MockDeliveryAdapter.sendWhatsApp(phone, message, options);
    }

    try {
      const payload: Record<string, unknown> = {
        messaging_product: "whatsapp",
        to: phone,
      };

      if (options?.templateName) {
        payload.type = "template";
        payload.template = {
          name: options.templateName,
          language: { code: options.templateLanguage || "en" },
          components: options.templateComponents || [],
        };
      } else {
        payload.type = "text";
        payload.text = { body: message, preview_url: options?.previewUrl ?? true };
      }

      const response = await fetch(
        `${WHATSAPP_API_URL}/${WHATSAPP_PHONE_NUMBER_ID}/messages`,
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${WHATSAPP_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );
      const json = await response.json();
      if (response.ok) {
        return {
          success: true,
          id: json?.messages?.[0]?.id ?? undefined,
        };
      }
      console.error("[WhatsAppBusiness] send failed", json);
      return { success: false };
    } catch (error) {
      console.error("[WhatsAppBusiness] network error", error);
      return { success: false };
    }
  },
};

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
