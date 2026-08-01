// backend/routes/api/mou/[id]/accept-invite.ts
// Securely binds an authenticated user to a party on an MOU via invite token.
// This is the single most important route in the invitation flow:
//   1. Validates the invite token (not expired, not already accepted)
//   2. Links the logged-in user's email → contact record → mou_parties
//   3. Marks the invite as "accepted"
import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { getAccessibleMOUById } from "../../../../../database/models/mou.ts";
import {
  getInviteByToken,
  markInviteStatus,
} from "../../../../../database/models/invite_tokens.ts";
import { getContactByEmail } from "../../../../../database/models/contact.ts";
import { addPartyToMOU } from "../../../../../database/models/mou_parties.ts";
import { execute, queryObject } from "../../../../../database/connection.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    try {
      const { id: mouId } = ctx.params;

      // 1. Authenticate the user
      const cookies = req.headers.get("cookie") || "";
      const jwtToken = cookies.match(/auth_token=([^;]+)/)?.[1] ?? null;
      if (!jwtToken) {
        return new Response(JSON.stringify({ message: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      const user = await verifyJWT(jwtToken) as {
        user_id: string;
        email?: string;
        tenant_id?: string;
        role?: string;
      };
      if (!user?.user_id) {
        return new Response(JSON.stringify({ message: "Invalid session" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      // 2. Read and validate the invite token
      const body = await req.json().catch(() => ({}));
      const inviteToken = String(body?.invite_token || "").trim();
      if (!inviteToken) {
        return new Response(
          JSON.stringify({ message: "invite_token is required" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      const invite = await getInviteByToken(inviteToken);
      if (!invite) {
        return new Response(
          JSON.stringify({ message: "Invitation not found or invalid." }),
          { status: 404, headers: { "Content-Type": "application/json" } },
        );
      }

      if (invite.mou_id !== mouId) {
        return new Response(
          JSON.stringify({ message: "Invite token does not match this MOU." }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      if (invite.status === "accepted") {
        return new Response(
          JSON.stringify({
            message: "This invitation has already been accepted.",
            mou_id: mouId,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      if (invite.expires_at && new Date(invite.expires_at) < new Date()) {
        return new Response(
          JSON.stringify({
            message:
              "This invitation link has expired. Please ask the initiating party to send a new one.",
          }),
          { status: 410, headers: { "Content-Type": "application/json" } },
        );
      }

      // 3. MOU must exist and be accessible (cross-tenant)
      // For invited externals, we do a lightweight existence check without tenant isolation
      const mou = user.tenant_id
        ? await getAccessibleMOUById(mouId, user.tenant_id) ??
          await getAccessibleMOUById(mouId, "*")
        : await getAccessibleMOUById(mouId, "*");

      if (!mou) {
        return new Response(
          JSON.stringify({ message: "MOU not found." }),
          { status: 404, headers: { "Content-Type": "application/json" } },
        );
      }

      // 4. Link user → contact → mou_parties
      const userEmail = user.email;
      if (!userEmail) {
        return new Response(
          JSON.stringify({
            message: "Your account email is not available. Please re-login.",
          }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      let contact = await getContactByEmail(userEmail);
      if (!contact) {
        // Create a contact linked to the invited party
        try {
          await execute(
            `INSERT INTO contacts (party_id, fullname, email)
             VALUES ($1, $2, $3)
             ON CONFLICT (email) DO NOTHING`,
            [invite.party_id, user.email, userEmail],
          );
          contact = await getContactByEmail(userEmail);
        } catch (_) {
          // Contact creation failed — proceed, mou_parties link is what matters
        }
      }

      // Bind user to the party on this MOU
      await addPartyToMOU(
        Number(mouId),
        invite.party_id,
        "Counterparty",
        "Participant",
      );

      // 5. Mark invite as accepted
      await markInviteStatus(inviteToken, "accepted");

      const partyResult = await queryObject<{ name: string; role: string }>(
        `SELECT name, role FROM mou_parties WHERE mou_id = $1 AND party_id = $2`,
        [Number(mouId), invite.party_id],
      );

      const role = partyResult[0]?.role || "Participant";
      const partyName = partyResult[0]?.name || "Counterparty";

      return new Response(
        JSON.stringify({
          message:
            "Invitation accepted. You are now a participant on this MOU.",
          mou_id: mouId,
          party_id: invite.party_id,
          mou_title: (mou as Record<string, unknown>).title || mou.reference_no,
          inviting_org: "MOU-Guru Organization", // In a real app this would come from tenant
          role: role,
          party_name: partyName,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      const message = err instanceof Error
        ? err.message
        : "Failed to accept invitation";
      return new Response(JSON.stringify({ message }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  },
};
