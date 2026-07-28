// backend/routes/api/mou/[id]/chat-metrics.ts
// Returns chat engagement metrics for the MOU collaboration hub.

import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { requireMOUAccess } from "../../../../../utils/mou_guard.ts";
import { getConnection } from "../../../../../database/connection.ts";

export const handler: Handlers = {
  async GET(req, ctx) {
    const { id: mouId } = ctx.params;
    try {
      const cookies = req.headers.get("cookie") || "";
      const tokenMatch = cookies.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;
      if (!token) {
        return new Response(
          JSON.stringify({ error: "Unauthorized" }),
          { status: 401, headers: { "Content-Type": "application/json" } },
        );
      }
      const decoded = await verifyJWT(token);
      if (!decoded?.tenant_id) {
        return new Response(
          JSON.stringify({ error: "Invalid token" }),
          { status: 401, headers: { "Content-Type": "application/json" } },
        );
      }

      const access = await requireMOUAccess(mouId, decoded.tenant_id);
      if ("error" in access) return access.error;

      const conn = await getConnection();
      try {
        // MOU-level metrics
        const mouMetrics = await conn.queryObject(
          `SELECT
            total_messages,
            total_threads,
            unresolved_count,
            last_message_at,
            most_active_clause,
            average_thread_depth
          FROM mou_comments_metrics
          WHERE mou_id = $1`,
          [mouId],
        );

        // Per-user metrics for this MOU
        const userMetrics = await conn.queryObject(
          `SELECT
            u.user_id::text,
            u.full_name,
            ucm.messages_sent,
            ucm.messages_received,
            ucm.avg_response_time_seconds,
            ucm.engagement_score,
            ucm.last_active_at
          FROM user_comment_metrics ucm
          JOIN app_users u ON ucm.user_id = u.user_id
          WHERE ucm.tenant_id = $1
          ORDER BY ucm.engagement_score DESC`,
          [decoded.tenant_id],
        );

        // Comments per clause breakdown
        const clauseBreakdown = await conn.queryObject(
          `SELECT
            clause_reference,
            COUNT(*) as message_count,
            COUNT(DISTINCT user_id) as unique_senders,
            AVG(
              EXTRACT(EPOCH FROM (
                created_at - LAG(created_at) OVER (
                  PARTITION BY clause_reference ORDER BY created_at
                )
              ))
            ) as avg_response_seconds
          FROM mou_comments
          WHERE mou_id = $1 AND is_deleted = false
          GROUP BY clause_reference
          ORDER BY message_count DESC`,
          [mouId],
        );

        // Unresolved questions (comments with status = 'open')
        const unresolvedResult = await conn.queryObject(
          `SELECT COUNT(*) as count FROM mou_comments
           WHERE mou_id = $1 AND status = 'open' AND is_deleted = false`,
          [mouId],
        );

        return new Response(
          JSON.stringify({
            mou_id: mouId,
            total_messages:
              (mouMetrics.rows[0] as { total_messages: number } | undefined)
                ?.total_messages || 0,
            total_threads:
              (mouMetrics.rows[0] as { total_threads: number } | undefined)
                ?.total_threads || 0,
            unresolved_count:
              (unresolvedResult.rows[0] as { count: number })?.count || 0,
            last_message_at: (mouMetrics.rows[0] as
              | { last_message_at: string | null }
              | undefined)?.last_message_at || null,
            most_active_clause: (mouMetrics.rows[0] as
              | { most_active_clause: string | null }
              | undefined)?.most_active_clause || null,
            average_thread_depth: (mouMetrics.rows[0] as
              | { average_thread_depth: number | null }
              | undefined)?.average_thread_depth || 0,
            per_clause: (clauseBreakdown.rows as Array<{
              clause_reference: string;
              message_count: number;
              unique_senders: number;
              avg_response_seconds: number | null;
            }>) || [],
            users: (userMetrics.rows as Array<{
              user_id: string;
              full_name: string;
              messages_sent: number;
              messages_received: number;
              avg_response_time_seconds: number | null;
              engagement_score: number | null;
              last_active_at: string | null;
            }>) || [],
          }),
          { headers: { "Content-Type": "application/json" } },
        );
      } finally {
        conn.release();
      }
    } catch (err) {
      console.error("Failed to fetch chat metrics", err);
      return new Response(
        JSON.stringify({ error: "Internal error" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};
