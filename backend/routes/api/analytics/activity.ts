// backend/routes/api/analytics/activity.ts
// Recent activity feed for analytics dashboard
import { Handlers } from "$fresh/server.ts";
import { authenticateRequest } from "../../../../utils/auth_helpers.ts";
import { queryObject } from "../../../../database/connection.ts";

type ActivityEvent = {
  id: string;
  type: string;
  title: string;
  detail: string;
  timestamp: string;
  entity_type: string;
  entity_id: string;
};

export const handler: Handlers = {
  async GET(req) {
    try {
      const decoded = await authenticateRequest(req);
      const rawTenant = (decoded as { tenant_id?: string })?.tenant_id;
      const tenantId = rawTenant && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(rawTenant) ? rawTenant : null;

      const tid = tenantId ? [tenantId] : [];

      // Combine recent audit log events into an activity feed
      const rows = await queryObject<ActivityEvent>(
        `SELECT
           audit_id as id,
           CASE
             WHEN action = 'create' AND entity_type = 'mou' THEN 'mou_created'
             WHEN action = 'sign' THEN 'mou_signed'
             WHEN action = 'complete' THEN 'obligation_completed'
             WHEN action = 'overdue' THEN 'obligation_overdue'
             WHEN action = 'remind' THEN 'reminder_sent'
             WHEN action = 'milestone' THEN 'milestone_reached'
             ELSE 'mou_created'
           END as type,
           COALESCE(entity_type, 'system') || ' ' || action as title,
           COALESCE(new_values->>'title', entity_type || ' ' || action) as detail,
           created_at::text as timestamp,
           COALESCE(entity_type, 'system') as entity_type,
           COALESCE(entity_id::text, 'unknown') as entity_id
         FROM audit_logs
         ${
          tenantId
            ? "WHERE mou_id IN (SELECT mou_id FROM mous WHERE tenant_id = $1)"
            : ""
        }
         ORDER BY created_at DESC
         LIMIT 20`,
        tid,
      );

      // If no audit logs, generate synthetic activity from recent data
      let events = rows;
      if (events.length === 0) {
        const synthetic = await queryObject<ActivityEvent>(
          `SELECT
             mou_id as id,
             'mou_created' as type,
             title,
             reference_no || ' — ' || status as detail,
             created_at::text as timestamp,
             'mou' as entity_type,
             mou_id::text as entity_id
           FROM mous
           ${tenantId ? "WHERE tenant_id = $1" : ""}
           ORDER BY created_at DESC
           LIMIT 10`,
          tid,
        );
        events = synthetic;
      }

      return new Response(JSON.stringify({ success: true, events }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("Analytics activity error:", err);
      return new Response("Internal Error", { status: 500 });
    }
  },
};
