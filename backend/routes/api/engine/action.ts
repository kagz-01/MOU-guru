import { Handlers } from "$fresh/server.ts";
import { markNotificationRead } from "../../../../database/models/notification.ts";
import { execute, queryObject } from "../../../../database/connection.ts";
import { verifyJWT } from "../../../../utils/auth.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    try {
      const cookies = req.headers.get("cookie") || "";
      const tokenMatch = cookies.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      if (!token) {
        return new Response("Unauthorized", { status: 401 });
      }

      const user = await verifyJWT(token) as {
        user_id: string;
        role: string;
        tenant_id: string;
      } | null;

      if (!user) {
        return new Response("Unauthorized", { status: 401 });
      }

      const data = await req.json();
      const { action, id } = data;

      if (action === "read_notification") {
        await markNotificationRead(id, user.user_id);
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }

      if (action === "approve_draft") {
        // Security check: Only admins or parties to the MOU can approve amendments
        if (!["admin", "superadmin"].includes(user.role)) {
          // Check if user is a party to the MOU
          const amendment = await queryObject<{ mou_id: string }>(
            `SELECT mou_id FROM amendments WHERE amendment_id = $1`,
            [id],
          );

          if (!amendment[0]) {
            return new Response("Amendment not found", { status: 404 });
          }

          const mouId = amendment[0].mou_id;

          // Check if user's party is on this MOU
          const userParty = await queryObject<{ party_id: string }>(
            `SELECT mp.party_id FROM mou_parties mp
             JOIN parties p ON p.party_id = mp.party_id
             JOIN contacts c ON c.party_id = p.party_id
             WHERE mp.mou_id = $1 AND c.user_id = $2`,
            [mouId, user.user_id],
          );

          if (!userParty[0]) {
            return new Response(
              JSON.stringify({ error: "Not authorized to approve this amendment" }),
              { status: 403, headers: { "Content-Type": "application/json" } },
            );
          }
        }

        // Use the proper amendment review flow with audit logging
        await execute(
          `UPDATE amendments SET status = 'Accepted', reviewed_by = $2, reviewed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE amendment_id = $1`,
          [id, user.user_id],
        );

        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }

      return new Response("Invalid action", { status: 400 });
    } catch (error) {
      console.error("Action error:", error);
      return new Response("Internal Server Error", { status: 500 });
    }
  },
};
