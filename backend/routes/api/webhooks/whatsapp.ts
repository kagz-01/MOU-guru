// backend/routes/api/webhooks/whatsapp.ts
// Two-way WhatsApp Business API Webhook
//
// Handles two concerns:
//   GET  — Facebook webhook verification challenge (required for API setup)
//   POST — Incoming messages from WhatsApp users, mapped to MOU/party context
//
// How it works:
//   1. When a party receives a WhatsApp MOU invite and replies, Facebook sends
//      a POST to this route.
//   2. We look up which MOU the phone number belongs to via invite_tokens.
//   3. We respond with a relevant status message (e.g. current MOU status,
//      signing instructions, or a help reply).
//
// Environment variables required:
//   WHATSAPP_VERIFY_TOKEN  — arbitrary secret you set in the Facebook App Dashboard
//   WHATSAPP_BUSINESS_ACCESS_TOKEN — Graph API bearer token
//   WHATSAPP_BUSINESS_PHONE_NUMBER_ID — your WhatsApp Business number ID

import { Handlers } from "$fresh/server.ts";
import { findInvitesByMou } from "../../../../database/models/invite_tokens.ts";
import { getAccessibleMOUById } from "../../../../database/models/mou.ts";
import { createLogger } from "../../../../utils/logger.ts";
import { sendDelivery } from "../../../services/delivery.ts";

const logger = createLogger("whatsapp-webhook");

// ---- Types from Meta Webhook payload ----
interface WAMessage {
  from: string;
  id: string;
  timestamp: string;
  type: "text" | "image" | "document" | "audio" | "video" | "sticker" | "reaction" | "unknown";
  text?: { body: string };
}

interface WAChange {
  value: {
    messaging_product: string;
    metadata: { phone_number_id: string };
    messages?: WAMessage[];
    statuses?: Array<{ id: string; status: string; timestamp: string; recipient_id: string }>;
  };
  field: string;
}

interface WAWebhookPayload {
  object: string;
  entry: Array<{ id: string; changes: WAChange[] }>;
}

// ---- Phone-to-MOU lookup cache (simple in-memory LRU-like map) ----
// In production this should be a persistent mapping table. For Phase 8,
// we rebuild from invite_tokens on miss.
const phoneToMouCache = new Map<string, { mouId: string; tenantId: string; cachedAt: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function resolvePhoneToMou(phone: string): { mouId: string; tenantId: string } | null {
  const now = Date.now();
  const cached = phoneToMouCache.get(phone);
  if (cached && now - cached.cachedAt < CACHE_TTL_MS) {
    return { mouId: cached.mouId, tenantId: cached.tenantId };
  }

  // We can't efficiently query all invites by phone without a dedicated table.
  // In Phase 8 we track this via the WHATSAPP_PHONE_CONTEXT_<phone> env pattern
  // or a db index. For now, return null and let the generic handler reply.
  return null;
}

// ---- Reply helper ----
async function sendWhatsAppReply(to: string, message: string): Promise<void> {
  try {
    await sendDelivery("whatsapp", to, message);
  } catch (err) {
    logger.warn("Failed to send WhatsApp reply", { to, err: String(err) });
  }
}

// ---- Message intent classifier ----
function classifyIntent(
  body: string,
): "status" | "sign" | "help" | "confirm" | "unknown" {
  const lower = body.toLowerCase().trim();
  if (lower === "1" || lower.includes("status") || lower.includes("check")) return "status";
  if (lower === "2" || lower.includes("sign") || lower.includes("signing")) return "sign";
  if (lower === "yes" || lower === "confirm" || lower === "ok") return "confirm";
  if (lower === "help" || lower === "?" || lower === "menu") return "help";
  return "unknown";
}

// ---- Menu template ----
function buildMenuMessage(mouTitle?: string): string {
  return [
    `📋 *MOU-GURU*`,
    mouTitle ? `Agreement: _${mouTitle}_` : `Agreement reference received.`,
    ``,
    `Reply with a number to continue:`,
    `1️⃣ Check signing status`,
    `2️⃣ Get signing link`,
    `3️⃣ Contact support`,
    ``,
    `_Powered by MOU-Guru — Kenya's Legal Intelligence Platform_`,
  ].join("\n");
}

export const handler: Handlers = {
  // ---- GET: Facebook webhook verification ----
  GET(req) {
    const url = new URL(req.url);
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");

    const verifyToken = Deno.env.get("WHATSAPP_VERIFY_TOKEN");
    if (!verifyToken) {
      logger.warn("WHATSAPP_VERIFY_TOKEN not set — rejecting webhook verification");
      return new Response("Configuration error", { status: 500 });
    }

    if (mode === "subscribe" && token === verifyToken) {
      logger.info("WhatsApp webhook verified successfully");
      return new Response(challenge ?? "", { status: 200 });
    }

    logger.warn("WhatsApp webhook verification failed", { mode, token });
    return new Response("Verification failed", { status: 403 });
  },

  // ---- POST: Incoming message handler ----
  async POST(req) {
    // Always respond 200 immediately — Facebook requires fast acknowledgement
    // to avoid retries. We process asynchronously.
    const rawBody = await req.text().catch(() => "{}");

    // Fire-and-forget processing
    (async () => {
      try {
        const payload: WAWebhookPayload = JSON.parse(rawBody);

        if (payload.object !== "whatsapp_business_account") return;

        for (const entry of payload.entry ?? []) {
          for (const change of entry.changes ?? []) {
            if (change.field !== "messages") continue;

            // Handle delivery status updates (no reply needed)
            for (const status of change.value.statuses ?? []) {
              logger.debug("WA delivery status", {
                id: status.id,
                status: status.status,
                to: status.recipient_id,
              });
            }

            // Handle incoming messages
            for (const msg of change.value.messages ?? []) {
              const from = msg.from; // Sender's phone number (E.164 format)
              const msgBody = msg.type === "text" ? (msg.text?.body ?? "") : "";

              logger.info("WhatsApp inbound message", { from, type: msg.type });

              // Look up MOU context for this phone number
              const context = await resolvePhoneToMou(from);
              const intent = classifyIntent(msgBody);

              if (!context) {
                // No known MOU context — send welcome/help
                if (intent !== "unknown") {
                  await sendWhatsAppReply(
                    from,
                    buildMenuMessage(),
                  );
                } else {
                  await sendWhatsAppReply(
                    from,
                    `👋 Welcome to *MOU-Guru*.\n\nReply *HELP* to see available options, or visit your invitation link to sign your agreement.`,
                  );
                }
                continue;
              }

              // We have MOU context — give a smart reply
              const mou = await getAccessibleMOUById(context.mouId, context.tenantId).catch(() => null);
              const mouTitle = mou?.title ?? context.mouId;

              switch (intent) {
                case "status": {
                  const status = mou?.status ?? "Unknown";
                  const signedCount = (mou?.signed_state as { parties?: unknown[] } | null)?.parties?.length ?? 0;
                  await sendWhatsAppReply(
                    from,
                    `📊 *MOU Status Update*\n\n` +
                    `Agreement: _${mouTitle}_\n` +
                    `Status: *${status}*\n` +
                    `Signatures recorded: ${signedCount}\n\n` +
                    `Reply *2* to get your signing link.`,
                  );
                  break;
                }
                case "sign": {
                  const baseUrl = Deno.env.get("APP_BASE_URL") ?? "https://app.mou-guru.com";
                  const invites = await findInvitesByMou(context.mouId).catch(() => []);
                  const myInvite = invites.find((inv) => {
                    const rec = inv as unknown as Record<string, unknown>;
                    return String(rec.recipient ?? "").includes(from);
                  });
                  const link = myInvite
                    ? `${baseUrl}/api/invites/${(myInvite as unknown as Record<string, unknown>).token}`
                    : `${baseUrl}/mou/${context.mouId}`;
                  await sendWhatsAppReply(
                    from,
                    `✍️ *Sign Your Agreement*\n\n` +
                    `Tap the link below to review and sign:\n${link}\n\n` +
                    `_Link expires in 30 days. Contact support if you have issues._`,
                  );
                  break;
                }
                case "help":
                default: {
                  await sendWhatsAppReply(from, buildMenuMessage(mouTitle));
                  break;
                }
              }
            }
          }
        }
      } catch (err) {
        logger.error("WhatsApp webhook processing error", { err: String(err) });
      }
    })();

    // Always return 200 immediately
    return new Response("OK", { status: 200 });
  },
};
