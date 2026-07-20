import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { getAccessibleMOUById } from "../../../../../database/models/mou.ts";
import { getPartiesByMOU } from "../../../../../database/models/mou_parties.ts";
import { getContactsByParty } from "../../../../../database/models/contact.ts";
import { createInviteRecord } from "../../../../../database/models/invite_tokens.ts";
import delivery from "../../../../services/delivery.ts";
import { sendEmail } from "../../../../services/notifications.ts";
import { createNotification } from "../../../../../database/models/notification.ts";
import { getUserByEmail } from "../../../../../database/models/user.ts";

const allowedChannels = ["whatsapp", "sms", "email", "in_app"] as const;
export type InviteChannel = (typeof allowedChannels)[number];

function generateToken() {
  return crypto.randomUUID().replace(/-/g, "");
}

function buildInviteLink(mouId: string, token: string) {
  return `${
    Deno.env.get("APP_BASE_URL") || "http://localhost:8000"
  }/mou/${mouId}?invite_token=${token}`;
}

function buildMessage(channel: InviteChannel, link: string) {
  if (channel === "whatsapp") {
    return `Hello! You have an invitation to review and sign a protocol on MOU-Guru. Open the link to continue:\n${link}`;
  }
  if (channel === "sms") {
    return `MOU-Guru invite: ${link} \nOpen the link to review and sign your agreement.`;
  }
  return `You have an invitation from MOU-Guru. Review it here: ${link}`;
}

export const handler: Handlers = {
  async POST(req, ctx) {
    try {
      const { id } = ctx.params;
      const cookies = req.headers.get("cookie") || "";
      const token = cookies.match(/auth_token=([^;]+)/)?.[1] ?? null;
      if (!token) {
        return new Response(JSON.stringify({ message: "Unauthorized" }), {
          status: 401,
        });
      }

      const user = await verifyJWT(token) as unknown as {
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

      const recipientFromPayload = String(body?.recipient || "").trim();
      let recipient = recipientFromPayload;
      if (!recipient) {
        if (channel === "email") {
          recipient = String(contact.email || "").trim();
        } else {
          recipient = String(contact.phone || "").trim();
        }
      }

      if (!recipient) {
        return new Response(
          JSON.stringify({
            message: `Recipient phone/email not available for ${channel}`,
          }),
          { status: 400 },
        );
      }

      const tokenValue = generateToken();
      const link = buildInviteLink(id, tokenValue);
      const message = String(body?.message || buildMessage(channel, link));

      let deliveryResult: { success: boolean; id: string | null } = {
        success: false,
        id: null,
      };
      if (channel === "whatsapp") {
        const result = await delivery.sendDelivery(
          "whatsapp",
          recipient,
          message,
        );
        deliveryResult = { success: result.success, id: result.id ?? null };
      } else if (channel === "sms") {
        const result = await delivery.sendDelivery(
          "sms",
          recipient,
          message,
        );
        deliveryResult = { success: result.success, id: result.id ?? null };
      } else if (channel === "in_app") {
        // For in-app invites, look up the target user and create a notification record
        const invitedUserId = String(body?.invited_user_id || "").trim();
        if (!invitedUserId) {
          return new Response(
            JSON.stringify({ message: "invited_user_id required for in-app invites" }),
            { status: 400 },
          );
        }
        const targetUser = await getUserByEmail(recipient).catch(() => null);
        const recipientId = invitedUserId;
        await createNotification({
          recipient_user_id: recipientId,
          sender_user_id: user.user_id ?? null,
          type: "mou_invite",
          title: `You have been invited to sign an MOU`,
          body: `You've been invited to review and sign "${mou.title || mou.reference_no}". Click to open the document.`,
          action_url: link,
          is_read: false,
          metadata: { mou_id: id, party_id: partyId, token: tokenValue },
        });
        deliveryResult = { success: true, id: recipientId };
        void targetUser; // suppress unused warning
      } else {
        const htmlBody = `<!DOCTYPE html><html><body><p>${
          message.replace(/\n/g, "<br />")
        }</p><p><a href=\"${link}\">Open invitation</a></p></body></html>`;
        const emailSent = await sendEmail(
          recipient,
          `MOU-Guru invitation for ${mou.reference_no}`,
          htmlBody,
        );
        deliveryResult = { success: emailSent, id: null };
      }

      const invite = await createInviteRecord({
        invite_id: crypto.randomUUID(),
        mou_id: id,
        party_id: partyId,
        channel,
        recipient,
        link,
        token: tokenValue,
        status: deliveryResult.success ? "sent" : "failed",
        delivery_id: deliveryResult.id,
        message,
        expires_at: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7)
          .toISOString(),
      });

      return new Response(
        JSON.stringify({
          message: deliveryResult.success
            ? "Invite sent successfully"
            : "Invite was created but delivery failed",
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
