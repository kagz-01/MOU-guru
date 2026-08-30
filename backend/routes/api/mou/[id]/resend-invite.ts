// routes/api/mou/[id]/resend-invite.ts
// Resends an invite by creating a new token and sending again
import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { getAccessibleMOUById } from "../../../../../database/models/mou.ts";
import { createInviteRecord } from "../../../../../database/models/invite_tokens.ts";
import { queryObject } from "../../../../../database/connection.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    try {
      const cookies = req.headers.get("cookie") || "";
      const tokenMatch = cookies.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      if (!token) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      const decoded = await verifyJWT(token) as {
        user_id: string;
        tenant_id: string;
      } | null;
      if (!decoded) {
        return new Response(JSON.stringify({ error: "Invalid session" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      const { id: mouId } = ctx.params;
      const mou = await getAccessibleMOUById(mouId, decoded.tenant_id);
      if (!mou) {
        return new Response(JSON.stringify({ error: "MOU not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" },
        });
      }

      const body = await req.json();
      const { party_id, channel } = body;

      if (!party_id) {
        return new Response(JSON.stringify({ error: "party_id is required" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }

      // Check if party exists on this MOU
      const parties = await queryObject<{ party_id: string; name: string }>(
        `SELECT mp.party_id, p.name FROM mou_parties mp
         JOIN parties p ON p.party_id = mp.party_id
         WHERE mp.mou_id = $1 AND mp.party_id = $2`,
        [mouId, party_id],
      );

      if (!parties[0]) {
        return new Response(JSON.stringify({ error: "Party not found on this MOU" }), {
          status: 404,
          headers: { "Content-Type": "application/json" },
        });
      }

      // Generate new invite token
      const inviteToken = crypto.randomUUID().replace(/-/g, "");
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

      // Store the new invite record
      await createInviteRecord({
        mou_id: mouId,
        party_id: Number(party_id),
        token: inviteToken,
        channel: channel || "email",
        invited_by: decoded.user_id,
        expires_at: expiresAt,
      });

      // Build the invite link
      const base = Deno.env.get("APP_BASE_URL") || "http://localhost:8000";
      const inviteLink = `${base}/mou/${mouId}?invite_token=${inviteToken}`;

      console.log(
        `[Resend Invite] Resent invite to party ${party_id} for MOU ${mouId}. Channel: ${channel || "email"}`,
      );

      return new Response(
        JSON.stringify({
          success: true,
          message: "Invite resent successfully",
          invite_link: inviteLink,
          expires_at: expiresAt.toISOString(),
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("Resend invite failed:", err);
      return new Response(JSON.stringify({ error: "Internal error" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  },
};
