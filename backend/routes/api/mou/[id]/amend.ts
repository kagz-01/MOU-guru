import { Handlers } from "$fresh/server.ts";
import { queryObject } from "../../../../../database/connection.ts";
import { authenticateRequest } from "../../../../../utils/auth_helpers.ts";
import { dispatchMouNotification } from "../../../../../database/models/notification.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    const { id: mouId } = ctx.params;
    try {
      const decoded = await authenticateRequest(req);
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
          "warning",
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
