import { Handlers } from "$fresh/server.ts";
import { queryObject } from "../../../../../database/connection.ts";
import { extractToken } from "../../../../../utils/auth_helpers.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { requireMOUAccess } from "../../../../../utils/mou_guard.ts";
import { createNotification } from "../../../../../database/models/notification.ts";

export const handler: Handlers = {
  /** POST /api/mou/:id/flags - create a clause flag */
  async POST(req, ctx) {
    try {
      const token = extractToken(req);
      if (!token) return new Response("Unauthorized", { status: 401 });
      const decoded = await verifyJWT(token);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const { id: mouId } = ctx.params;

      const tenantId = (decoded as { tenant_id: string }).tenant_id;
      const access = await requireMOUAccess(mouId, tenantId);
      if ("error" in access) return access.error;

      const { clause_ref, clause_snippet, reason } = await req.json();

      if (!reason?.trim()) {
        return new Response("Reason is required", { status: 400 });
      }

      const result = await queryObject(
        `INSERT INTO clause_flags (mou_id, flagged_by, clause_ref, clause_snippet, reason)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING flag_id`,
        [
          mouId,
          decoded.user_id,
          clause_ref || `flag-${Date.now()}`,
          clause_snippet || null,
          reason,
        ],
      ) as { flag_id: string }[];

      // Notify MOU creator & all parties about the new flag
      const mouRes = await queryObject(
        `SELECT created_by FROM mous WHERE mou_id = $1`,
        [mouId],
      ) as { created_by: string }[];

      if (mouRes.length > 0 && mouRes[0].created_by !== decoded.user_id) {
        await createNotification({
          user_id: mouRes[0].created_by,
          type: "warning",
          title: "⚑ Clause Flagged in Your MOU",
          body: `A party has flagged a clause: "${
            (clause_snippet || "").substring(0, 80)
          }"`,
          entity_type: "mou",
          entity_id: mouId,
          is_read: false,
        });
      }

      return new Response(
        JSON.stringify({ success: true, flag_id: result[0].flag_id }),
        {
          headers: { "Content-Type": "application/json" },
          status: 201,
        },
      );
    } catch (err) {
      console.error("Failed to create clause flag", err);
      return new Response("Internal Error", { status: 500 });
    }
  },

  /** PUT /api/mou/:id/flags - resolve or withdraw a flag */
  async PUT(req, ctx) {
    try {
      const token = extractToken(req);
      if (!token) return new Response("Unauthorized", { status: 401 });
      const decoded = await verifyJWT(token);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const { id: mouId } = ctx.params;

      const tenantId = (decoded as { tenant_id: string }).tenant_id;
      const access = await requireMOUAccess(mouId, tenantId);
      if ("error" in access) return access.error;

      const { flag_id, status } = await req.json();

      if (!["resolved", "withdrawn"].includes(status)) {
        return new Response("Invalid status", { status: 400 });
      }

      await queryObject(
        `UPDATE clause_flags SET status = $1, updated_at = NOW()
         WHERE flag_id = $2 AND mou_id = $3`,
        [status, flag_id, mouId],
      );

      return new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("Failed to update clause flag", err);
      return new Response("Internal Error", { status: 500 });
    }
  },
};
