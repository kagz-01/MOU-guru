import { Handlers } from "$fresh/server.ts";
import {
  getAmendmentById,
  updateAmendmentStatus,
} from "../../../../../database/models/amendment.ts";
import { queryObject } from "../../../../../database/connection.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";

async function dispatchMouNotification(
  mouId: string,
  userId: string,
  title: string,
  body: string,
) {
  try {
    const recipients = await queryObject(
      `SELECT DISTINCT c.user_id
       FROM parties pa
       JOIN contacts c ON c.party_id = pa.party_id
       WHERE pa.mou_id = $1 AND c.user_id IS NOT NULL AND c.user_id != $2`,
      [mouId, userId],
    ) as { user_id: string }[];

    for (const r of recipients) {
      await queryObject(
        `INSERT INTO notifications (user_id, title, body, type, entity_type, entity_id)
         VALUES ($1, $2, $3, 'info', 'amendment', $4)`,
        [r.user_id, title, body, mouId],
      );
    }
  } catch (err) {
    console.error("Failed to dispatch notifications:", err);
  }
}

async function applyAmendmentToMOU(
  mouId: string,
  changes: Record<string, unknown>,
) {
  const updates: string[] = [];
  const params: unknown[] = [];
  let idx = 1;

  if (changes.title) {
    updates.push(`title = $${idx++}`);
    params.push(changes.title);
  }
  if (changes.description) {
    updates.push(`description = $${idx++}`);
    params.push(changes.description);
  }
  if (changes.end_date) {
    updates.push(`end_date = $${idx++}`);
    params.push(changes.end_date);
  }
  if (changes.governing_law) {
    updates.push(`governing_law = $${idx++}`);
    params.push(changes.governing_law);
  }
  if (changes.confidentiality_level) {
    updates.push(`confidentiality_level = $${idx++}`);
    params.push(changes.confidentiality_level);
  }

  if (updates.length === 0) return;

  params.push(mouId);
  await queryObject(
    `UPDATE mous SET ${
      updates.join(", ")
    }, updated_at = CURRENT_TIMESTAMP WHERE mou_id = $${idx}`,
    params,
  );
}

export const handler: Handlers = {
  async PATCH(req, ctx) {
    const { id: amendmentId } = ctx.params;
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
        role: string;
      } | null;
      if (!decoded) {
        return new Response(JSON.stringify({ error: "Invalid session" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      // Only admins can approve/reject
      if (!["admin", "superadmin"].includes(decoded.role)) {
        return new Response(
          JSON.stringify({
            error: "Only admins can approve or reject amendments",
          }),
          {
            status: 403,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      const { action, comments } = await req.json();
      if (!["Accepted", "Rejected"].includes(action)) {
        return new Response(
          JSON.stringify({
            error: "Invalid action. Use 'Accepted' or 'Rejected'.",
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      const amendment = await getAmendmentById(amendmentId);
      if (!amendment) {
        return new Response(JSON.stringify({ error: "Amendment not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" },
        });
      }

      if (amendment.status !== "Proposed") {
        return new Response(
          JSON.stringify({ error: `Amendment is already ${amendment.status}` }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      // Update status
      const updated = await updateAmendmentStatus(
        amendmentId,
        action,
        decoded.user_id,
        comments,
      );

      // If accepted and has content_changes, apply them to the MOU
      if (action === "Accepted" && amendment.changes_json) {
        await applyAmendmentToMOU(amendment.mou_id, amendment.changes_json);
      }

      // Notify the proposer
      await dispatchMouNotification(
        amendment.mou_id,
        amendment.proposed_by,
        action === "Accepted"
          ? `✅ Amendment #${amendment.amendment_no} Accepted`
          : `❌ Amendment #${amendment.amendment_no} Rejected`,
        action === "Accepted"
          ? `Your amendment "${amendment.title}" has been accepted and applied.`
          : `Your amendment "${amendment.title}" has been rejected.${
            comments ? ` Reason: ${comments}` : ""
          }`,
      );

      return new Response(
        JSON.stringify({
          success: true,
          amendment: updated,
        }),
        { headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("Amendment action failed:", err);
      return new Response(JSON.stringify({ error: "Internal error" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  },
};
