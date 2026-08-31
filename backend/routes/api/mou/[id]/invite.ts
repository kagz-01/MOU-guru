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

function buildEmailMessage(
  link: string,
  mouRef: string,
  mouTitle: string,
  partyName: string,
  role: string,
  inviterOrg: string,
): string {
  const displayName = partyName || "Party";
  const displayRole = role || "Signatory";
  const displayOrg = inviterOrg || "an organization on MOU-Guru";
  const displayTitle = mouTitle || mouRef;

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>You've been invited to sign an MOU</title>
    <style>
      * { box-sizing: border-box; }
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #0d0d10; padding: 40px 20px; margin: 0; color: #e5e7eb; }
      .wrapper { max-width: 600px; margin: 0 auto; }
      .card { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 16px; overflow: hidden; border: 1px solid rgba(255,255,255,0.08); }
      .header { padding: 32px 40px 28px; text-align: center; border-bottom: 1px solid rgba(255,255,255,0.06); background: linear-gradient(180deg, rgba(79,70,229,0.1) 0%, transparent 100%); }
      .logo { font-size: 22px; font-weight: 900; font-family: Georgia, serif; color: #a5b4fc; letter-spacing: -0.5px; margin-bottom: 4px; }
      .logo-tagline { font-size: 11px; color: rgba(255,255,255,0.35); text-transform: uppercase; letter-spacing: 0.15em; }
      .content { padding: 36px 40px; }
      .greeting { font-size: 13px; color: rgba(255,255,255,0.5); margin: 0 0 4px; text-transform: uppercase; letter-spacing: 0.1em; font-weight: 600; }
      .headline { font-size: 24px; font-weight: 800; color: #f9fafb; margin: 0 0 24px; line-height: 1.3; font-family: Georgia, serif; }
      .role-badge { display: inline-block; background: rgba(79,70,229,0.2); border: 1px solid rgba(99,102,241,0.4); color: #a5b4fc; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.12em; padding: 5px 12px; border-radius: 20px; margin-bottom: 24px; }
      .detail-card { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.07); border-radius: 12px; padding: 20px; margin: 0 0 28px; }
      .detail-row { display: flex; justify-content: space-between; align-items: flex-start; padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.05); }
      .detail-row:last-child { border-bottom: none; padding-bottom: 0; }
      .detail-label { font-size: 11px; color: rgba(255,255,255,0.35); text-transform: uppercase; letter-spacing: 0.1em; font-weight: 600; flex-shrink: 0; margin-right: 16px; padding-top: 1px; }
      .detail-value { font-size: 13px; color: #e5e7eb; font-weight: 600; text-align: right; }
      .body-text { font-size: 14px; line-height: 1.7; color: rgba(255,255,255,0.6); margin: 0 0 28px; }
      .cta-wrap { text-align: center; margin: 0 0 12px; }
      .button { display: inline-block; background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: #ffffff !important; font-weight: 700; font-size: 15px; padding: 16px 36px; border-radius: 10px; text-decoration: none; letter-spacing: 0.02em; box-shadow: 0 4px 24px rgba(79,70,229,0.4); }
      .link-note { font-size: 12px; color: rgba(255,255,255,0.3); text-align: center; margin: 0 0 0; }
      .link-url { font-size: 11px; color: #6366f1; word-break: break-all; text-align: center; display: block; margin-top: 8px; }
      .footer { padding: 24px 40px; background: rgba(0,0,0,0.3); border-top: 1px solid rgba(255,255,255,0.05); text-align: center; }
      .footer-text { font-size: 12px; color: rgba(255,255,255,0.25); margin: 0 0 6px; line-height: 1.6; }
      .expiry { font-size: 12px; color: rgba(255,255,255,0.4); font-weight: 600; }
    </style>
  </head>
  <body>
    <div class="wrapper">
      <div class="card">
        <div class="header">
          <div class="logo">MOU-Guru</div>
          <div class="logo-tagline">Protocol · Precision · Partnership</div>
        </div>

        <div class="content">
          <p class="greeting">Invitation to Sign</p>
          <h1 class="headline">You've been invited to review &amp; sign an MOU</h1>

          <div class="role-badge">Your Role: ${displayRole}</div>

          <div class="detail-card">
            <div class="detail-row">
              <span class="detail-label">Party</span>
              <span class="detail-value">${displayName}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Agreement</span>
              <span class="detail-value">${displayTitle}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Reference</span>
              <span class="detail-value">${mouRef}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Invited by</span>
              <span class="detail-value">${displayOrg}</span>
            </div>
          </div>

          <p class="body-text">
            ${displayOrg} has prepared a Memorandum of Understanding and designated <strong>${displayName}</strong> as <strong>${displayRole}</strong>.
            Please review the document, verify your identity, and apply your signature to proceed.
          </p>

          <div class="cta-wrap">
            <a href="${link}" class="button">Review &amp; Sign Agreement &rarr;</a>
          </div>

          <p class="link-note">Or copy this link into your browser:</p>
          <span class="link-url">${link}</span>
        </div>

        <div class="footer">
          <p class="expiry">⏳ This invitation expires in <strong>7 days</strong></p>
          <p class="footer-text">If you were not expecting this invitation, you can safely ignore this email.</p>
          <p class="footer-text">MOU-Guru · Secure Agreement Intelligence Platform</p>
        </div>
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
      const partyId = String(body?.party_id || "");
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
      const party = parties.find((p) => String(p.party_id) === partyId);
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
          user_id: invitedUserId,
          type: "mou_invite",
          title: `You have been invited to sign an MOU`,
          body:
            `You've been invited to review and sign "${mouTitle}". Click to open the document.`,
          entity_type: "mou",
          entity_id: id,
          is_read: false,
        });
        deliveryResult = { success: true, id: invitedUserId };
      } else {
        // email
        outboundMessage = outboundMessage ||
          buildEmailMessage(
            link,
            mou.reference_no,
            mouTitle,
            party.name,
            party.role,
            user.email || "an organization"
          );
        const emailSent = await sendEmail(
          recipient,
          `MOU-Guru: Invitation to sign ${mouTitle}`,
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
