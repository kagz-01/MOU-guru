import { Handlers } from "$fresh/server.ts";
import { queryObject } from "../../../../../database/connection.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";

/** Dispatches an in-app notification to all other parties in an MOU */
async function dispatchMouNotification(
  mouId: string,
  proposerUserId: string,
  title: string,
  body: string,
  entityType: string,
  entityId: string,
) {
  try {
    // Get all users linked to this MOU's parties (except the proposer)
    const recipients = await queryObject(
      `SELECT DISTINCT c.user_id
       FROM parties pa
       JOIN contacts c ON c.party_id = pa.party_id
       WHERE pa.mou_id = $1 AND c.user_id IS NOT NULL AND c.user_id != $2`,
      [mouId, proposerUserId],
    ) as { user_id: string }[];

    for (const r of recipients as { user_id: string }[]) {
      await queryObject(
        `INSERT INTO notifications (user_id, title, body, type, entity_type, entity_id)
         VALUES ($1, $2, $3, 'warning', $4, $5)`,
        [r.user_id, title, body, entityType, entityId],
      );
    }
  } catch (err) {
    // Notification dispatch is non-critical — log and continue
    console.error("Failed to dispatch notifications:", err);
  }
}

export const handler: Handlers = {
  async POST(req, ctx) {
    const { id: mouId } = ctx.params;
    try {
      const authHeader = req.headers.get("Authorization");
      let token: string | null = null;
      if (authHeader?.startsWith("Bearer ")) {
        token = authHeader.substring(7);
      } else {
        const cookies = req.headers.get("cookie") || "";
        const tokenMatch = cookies.match(/auth_token=([^;]+)/);
        token = tokenMatch ? tokenMatch[1] : null;
      }

      if (!token) return new Response("Unauthorized", { status: 401 });
      const decoded = await verifyJWT(token);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const { title, description, content_changes } = await req.json();

      if (!title || !description) {
        return new Response("Missing required fields", { status: 400 });
      }

      // Check current amendment count to generate amendment_no
      const countRes = await queryObject(
        `SELECT COUNT(*) as count FROM amendments WHERE mou_id = $1`,
        [mouId],
      ) as { count: string }[];
      const currentCount = parseInt(countRes[0]?.count || "0");
      const amendmentNo = currentCount + 1;

      const insertRes = await queryObject(
        `INSERT INTO amendments (
          mou_id, amendment_no, title, description, proposed_by, content_changes, status
        ) VALUES ($1, $2, $3, $4, $5, $6, 'Proposed')
        RETURNING amendment_id`,
        [
          mouId,
          amendmentNo,
          title,
          description,
          decoded.user_id,
          JSON.stringify(content_changes || {}),
        ],
      );

      const newAmendment = insertRes[0] as { amendment_id: string };

      // Dispatch real-time notification to all counterparties
      if (decoded.user_id) {
        await dispatchMouNotification(
          mouId,
          String(decoded.user_id),
          `📝 Amendment Proposed: ${title}`,
          `A counterparty has proposed Amendment #${amendmentNo}: "${
            description.substring(0, 100)
          }..."`,
          "mou",
          mouId,
        );
      }

      return new Response(
        JSON.stringify({
          success: true,
          amendment_id: newAmendment.amendment_id,
        }),
        {
          headers: { "Content-Type": "application/json" },
        },
      );
    } catch (err) {
      console.error("Failed to propose amendment", err);
      return new Response("Internal Error", { status: 500 });
    }
  },
};
