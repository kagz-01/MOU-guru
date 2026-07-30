// backend/routes/api/mou/[id]/invite.ts
// Sends signing invitations via WhatsApp (template), SMS, email, or in-app.
// WhatsApp messages use the pre-approved template `mou_guru_invite_v1`.
// If WhatsApp fails, an SMS fallback is attempted automatically.

import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { getAccessibleMOUById } from "../../../../../database/models/mou.ts";
import { getPartiesByMOU } from "../../../../../database/models/mou_parties.ts";
import { getContactsByParty } from "../../../../../database/models/contact.ts";
import { createInviteRecord } from "../../../../../database/models/invite_tokens.ts";
import delivery from "../../../../services/delivery.ts";
import type { TemplateComponent } from "../../../../services/delivery.ts";
import { sendEmail } from "../../../../services/notifications.ts";
import { createNotification } from "../../../../../database/models/notification.ts";
import { getUserByEmail } from "../../../../../database/models/user.ts";

const allowedChannels = [
  "whatsapp",
  "sms",
  "email",
  "in_app",
  "copy_link",
] as const;
export type InviteChannel = (typeof allowedChannels)[number];

const WA_TEMPLATE = Deno.env.get("WHATSAPP_INVITE_TEMPLATE") ||
  "mou_guru_invite_v1";
const WA_TEMPLATE_LANG = Deno.env.get("WHATSAPP_INVITE_TEMPLATE_LANG") || "en";

function generateToken() {
  return crypto.randomUUID().replace(/-/g, "");
}

function buildInviteLink(mouId: string, token: string) {
  const base = Deno.env.get("APP_BASE_URL") || "http://localhost:8000";
  return `${base}/mou/${mouId}?invite_token=${token}`;
}

/**
 * Build the WhatsApp template components for `mou_guru_invite_v1`.
 * Template expects:
 *   Body: {{1}} = Organisation/MOU name | {{2}} = Invite link
 *   Button (url): {{1}} = Invite link
 */
function buildWhatsAppTemplateComponents(
  mouTitle: string,
  link: string,
): TemplateComponent[] {
  return [
    {
      type: "body",
      parameters: [
        { type: "text", text: mouTitle.substring(0, 60) },
        { type: "text", text: link },
      ],
    },
    {
      type: "button",
      sub_type: "url",
      index: 0,
      parameters: [{ type: "url", text: link }],
    },
  ];
}

function buildSmsMessage(mouTitle: string, link: string): string {
  return `MOU-Guru: You've been invited to sign "${
    mouTitle.substring(0, 40)
  }". Open: ${link}`;
}

function buildEmailMessage(link: string, mouRef: string): string {
  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #f9fafb; padding: 40px 20px; margin: 0; color: #111827; }
      .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); border: 1px solid #e5e7eb; }
      .header { padding: 32px 32px 24px; text-align: center; border-bottom: 1px solid #f3f4f6; }
      .logo { font-size: 24px; font-weight: 900; font-family: serif; color: #4338ca; letter-spacing: -0.5px; }
      .content { padding: 32px; text-align: center; }
      .title { font-size: 20px; font-weight: 700; margin: 0 0 16px; color: #111827; }
      .subtitle { font-size: 15px; line-height: 1.6; color: #4b5563; margin: 0 0 8px; }
      .ref-badge { display: inline-block; background-color: #f3f4f6; padding: 6px 12px; border-radius: 6px; font-family: ui-monospace, monospace; font-size: 13px; color: #374151; font-weight: 600; margin: 0 0 32px; }
      .button { display: inline-block; background-color: #4f46e5; color: #ffffff !important; font-weight: 600; font-size: 15px; padding: 14px 28px; border-radius: 8px; text-decoration: none; box-shadow: 0 2px 4px rgba(79, 70, 229, 0.3); transition: all 0.2s; }
      .footer { padding: 24px 32px; background-color: #f9fafb; text-align: center; border-top: 1px solid #f3f4f6; }
      .footer-text { font-size: 12px; color: #6b7280; margin: 0 0 8px; line-height: 1.5; }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="header">
        <div class="logo">MOU-Guru</div>
      </div>
      <div class="content">
        <h1 class="title">You have been invited to sign a Memorandum of Understanding</h1>
        <p class="subtitle">An organization has prepared a document requiring your review and signature.</p>
        <div class="ref-badge">REF: ${mouRef}</div>
        <div>
          <a href="${link}" class="button">Review & Sign Agreement &rarr;</a>
        </div>
      </div>
      <div class="footer">
        <p class="footer-text">This invitation will expire in <strong>7 days</strong> for security purposes.</p>
        <p class="footer-text">If you were not expecting this email, you can safely ignore it.</p>
      </div>
    </div>
  </body>
</html>`;
}

export const handler: Handlers = {
  async POST(req, ctx) {
    try {
      const { id } = ctx.params;
      const cookies = req.headers.get("cookie") || "";
      const authToken = cookies.match(/auth_token=([^;]+)/)?.[1] ?? null;
      if (!authToken) {
        return new Response(JSON.stringify({ message: "Unauthorized" }), {
          status: 401,
        });
      }

      const user = await verifyJWT(authToken) as unknown as {
        tenant_id?: string;
        user_id?: string;
        role?: string;
        email?: string;
      };
      if (!user?.tenant_id) {
        return new Response(
          JSON.stringify({ message: "Tenant context required" }),
          { status: 403 },
        );
      }

      const mou = await getAccessibleMOUById(id, user.tenant_id);
      if (!mou) {
        return new Response(
          JSON.stringify({ message: "MOU not found or access denied" }),
          { status: 404 },
        );
      }

      const body = await req.json().catch(() => ({}));
      const partyId = Number(body?.party_id);
      const channel = String(body?.channel || "whatsapp") as InviteChannel;
      if (!partyId) {
        return new Response(
          JSON.stringify({ message: "party_id is required" }),
          { status: 400 },
        );
      }
      if (!allowedChannels.includes(channel)) {
        return new Response(JSON.stringify({ message: "Invalid channel" }), {
          status: 400,
        });
      }

      const parties = await getPartiesByMOU(id);
      const party = parties.find((p) => Number(p.party_id) === partyId);
      if (!party) {
        return new Response(
          JSON.stringify({ message: "Party not assigned to this MOU" }),
          { status: 404 },
        );
      }

      const contacts = await getContactsByParty(String(partyId));
      if (!contacts || contacts.length === 0) {
        return new Response(
          JSON.stringify({
            message: "No contact details found for the selected party",
          }),
          { status: 404 },
        );
      }
      const contact = contacts[0];

      // Resolve recipient
      const recipientOverride = String(body?.recipient || "").trim();
      let recipient = recipientOverride;

      if (channel !== "copy_link") {
        if (!recipient) {
          recipient = channel === "email"
            ? String(contact.email || "").trim()
            : String(contact.phone || "").trim();
        }
        if (!recipient) {
          return new Response(
            JSON.stringify({
              message: `Recipient ${
                channel === "email" ? "email" : "phone"
              } not available`,
            }),
            { status: 400 },
          );
        }
      }

      const tokenValue = generateToken();
      const link = buildInviteLink(id, tokenValue);
      const mouTitle = (mou as unknown as { title?: string }).title ||
        mou.reference_no;

      // -----------------------------------------------------------------------
      // Dispatch by channel
      // -----------------------------------------------------------------------
      type DispatchResult = {
        success: boolean;
        id?: string | null;
        waMessageId?: string | null;
      };
      let deliveryResult: DispatchResult = {
        success: false,
        id: null,
        waMessageId: null,
      };
      let outboundMessage = String(body?.message || "");

      if (channel === "copy_link") {
        deliveryResult = { success: true, id: null };
        outboundMessage = "Copied to clipboard";
      } else if (channel === "whatsapp") {
        // Use approved template for outbound WhatsApp; fall back to SMS if it fails
        const result = await delivery.sendDelivery("whatsapp", recipient, "", {
          templateName: WA_TEMPLATE,
          templateLanguage: WA_TEMPLATE_LANG,
          templateComponents: buildWhatsAppTemplateComponents(mouTitle, link),
          smsOnFail: true,
          smsFallbackMessage: buildSmsMessage(mouTitle, link),
        });
        deliveryResult = {
          success: result.success,
          id: result.id ?? null,
          waMessageId: result.waMessageId ?? null,
        };
        outboundMessage = buildSmsMessage(mouTitle, link); // store plain text for record
      } else if (channel === "sms") {
        outboundMessage = outboundMessage || buildSmsMessage(mouTitle, link);
        const result = await delivery.sendDelivery(
          "sms",
          recipient,
          outboundMessage,
        );
        deliveryResult = { success: result.success, id: result.id ?? null };
      } else if (channel === "in_app") {
        const invitedUserId = String(body?.invited_user_id || "").trim();
        if (!invitedUserId) {
          return new Response(
            JSON.stringify({
              message: "invited_user_id required for in-app invites",
            }),
            { status: 400 },
          );
        }
        const targetUser = await getUserByEmail(recipient).catch(() => null);
        void targetUser;
        await createNotification({
          recipient_user_id: invitedUserId,
          sender_user_id: user.user_id ?? null,
          type: "mou_invite",
          title: `You have been invited to sign an MOU`,
          body:
            `You've been invited to review and sign "${mouTitle}". Click to open the document.`,
          action_url: link,
          is_read: false,
          metadata: { mou_id: id, party_id: partyId, token: tokenValue },
        });
        deliveryResult = { success: true, id: invitedUserId };
      } else {
        // email
        outboundMessage = outboundMessage ||
          buildEmailMessage(link, mou.reference_no);
        const emailSent = await sendEmail(
          recipient,
          `MOU-Guru: Invitation to sign ${mou.reference_no}`,
          outboundMessage,
        );
        deliveryResult = { success: emailSent, id: null };
      }

      // -----------------------------------------------------------------------
      // Persist invite record
      // -----------------------------------------------------------------------
      const invite = await createInviteRecord({
        invite_id: crypto.randomUUID(),
        mou_id: id,
        party_id: partyId,
        channel,
        recipient,
        link,
        token: tokenValue,
        status: deliveryResult.success ? "sent" : "failed",
        delivery_id: deliveryResult.id ?? null,
        wa_message_id: deliveryResult.waMessageId ?? null,
        delivery_status: deliveryResult.success ? "sent" : "failed",
        message: outboundMessage,
        expires_at: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7)
          .toISOString(),
      });

      return new Response(
        JSON.stringify({
          message: deliveryResult.success
            ? "Invite sent successfully"
            : "Invite created but delivery failed — will retry via fallback",
          invite,
        }),
        {
          status: deliveryResult.success ? 201 : 502,
          headers: { "Content-Type": "application/json" },
        },
      );
    } catch (err) {
      const message = err instanceof Error
        ? err.message
        : "Failed to send invite";
      return new Response(JSON.stringify({ message }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  },
};
