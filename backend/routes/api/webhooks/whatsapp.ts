// backend/routes/api/webhooks/whatsapp.ts
// Meta WhatsApp Business API webhook handler.
//
// GET  → Verification challenge (Meta handshake on first registration)
// POST → Delivery status updates: 'sent', 'delivered', 'read', 'failed'
//
// Register this URL in your Meta App under:
//   App Dashboard → WhatsApp → Configuration → Webhook
//
// Set the Verify Token to match WHATSAPP_WEBHOOK_VERIFY_TOKEN in .env

import { Handlers } from "$fresh/server.ts";
import { updateDeliveryStatus } from "../../../../database/models/invite_tokens.ts";

const VERIFY_TOKEN = Deno.env.get("WHATSAPP_WEBHOOK_VERIFY_TOKEN") ||
  "mouguru_wh_token";

// ---------------------------------------------------------------------------
// Types matching Meta's webhook payload schema
// ---------------------------------------------------------------------------

type WAStatusUpdate = {
  id: string; // wa_message_id
  status: "sent" | "delivered" | "read" | "failed";
  timestamp: string;
  recipient_id: string;
  errors?: Array<{ code: number; title: string }>;
};

type WAContact = { profile: { name: string }; wa_id: string };

type WAMessage = {
  from: string;
  id: string;
  timestamp: string;
  text?: { body: string };
  type: string;
};

type WAValue = {
  messaging_product: string;
  metadata: { display_phone_number: string; phone_number_id: string };
  statuses?: WAStatusUpdate[];
  messages?: WAMessage[];
  contacts?: WAContact[];
};

type WAChange = {
  value: WAValue;
  field: string;
};

type WAEntry = {
  id: string;
  changes: WAChange[];
};

type WAWebhookPayload = {
  object: string;
  entry: WAEntry[];
};

// ---------------------------------------------------------------------------
// Handlers
// ---------------------------------------------------------------------------

export const handler: Handlers = {
  // --- Webhook Verification (GET) ---
  GET(req) {
    const url = new URL(req.url);
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");

    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      console.log("[WhatsApp Webhook] Verification successful.");
      return new Response(challenge ?? "", { status: 200 });
    }

    console.warn("[WhatsApp Webhook] Verification failed — token mismatch.");
    return new Response("Forbidden", { status: 403 });
  },

  // --- Delivery Status Events (POST) ---
  async POST(req) {
    // Meta requires a 200 OK within 5 seconds or will retry
    const rawBody = await req.text();
    let payload: WAWebhookPayload;

    try {
      payload = JSON.parse(rawBody);
    } catch {
      return new Response("Bad Request", { status: 400 });
    }

    // Validate object type
    if (payload.object !== "whatsapp_business_account") {
      return new Response("OK", { status: 200 });
    }

    // Process all status updates asynchronously (don't await — return 200 fast)
    processStatuses(payload).catch((err) =>
      console.error("[WhatsApp Webhook] Error processing statuses:", err)
    );

    return new Response("OK", { status: 200 });
  },
};

// ---------------------------------------------------------------------------
// Background processing
// ---------------------------------------------------------------------------

async function processStatuses(payload: WAWebhookPayload) {
  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      if (change.field !== "messages") continue;

      // --- Status updates (delivery receipts) ---
      for (const status of change.value.statuses ?? []) {
        const waId = status.id;
        const deliveryStatus = status.status as
          | "sent"
          | "delivered"
          | "read"
          | "failed";

        console.log(
          `[WhatsApp Webhook] msgId=${waId} status=${deliveryStatus}`,
        );

        await updateDeliveryStatus(waId, deliveryStatus);

        // If it's a hard failure, log the error codes for debugging
        if (deliveryStatus === "failed" && status.errors?.length) {
          for (const err of status.errors) {
            console.error(
              `[WhatsApp Webhook] Delivery error code=${err.code}: ${err.title}`,
            );
          }
        }
      }

      // --- Incoming messages (optional: auto-acknowledge) ---
      for (const msg of change.value.messages ?? []) {
        console.log(
          `[WhatsApp Webhook] Incoming message from ${msg.from}: ${
            msg.text?.body ?? "(non-text)"
          }`,
        );
        // Future: route inbound messages to a support queue or auto-reply flow
      }
    }
  }
}
