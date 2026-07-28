// backend/routes/api/analytics/kpi.ts
// Real-time KPI endpoint for analytics auto-refresh
import { Handlers } from "$fresh/server.ts";
import { queryObject } from "../../../../database/connection.ts";

export const handler: Handlers = {
  async GET(req) {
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

      let tenantId: string | null = null;
      if (token) {
        const { verifyJWT } = await import("../../../../utils/auth.ts");
        const decoded = await verifyJWT(token);
        if (decoded) {
          tenantId = (decoded as { tenant_id?: string }).tenant_id ?? null;
        }
      }

      const tid = tenantId ? [tenantId] : [];
      const tenantJoin = tenantId ? "JOIN mous m ON o.mou_id = m.mou_id" : "";

      const rows = await queryObject<{
        totalMOUs: number;
        activeMOUs: number;
        totalObligations: number;
        completedObligations: number;
        overdueObligations: number;
        upcomingDeadlines: number;
        completionRate: number;
        complianceScore: number;
      }>(
        `SELECT
           (SELECT COUNT(*)::int FROM mous ${
          tenantId ? "WHERE tenant_id = $1" : ""
        }) as "totalMOUs",
           (SELECT COUNT(*)::int FROM mous ${
          tenantId
            ? "WHERE tenant_id = $1 AND status = 'Active'"
            : "WHERE status = 'Active'"
        }) as "activeMOUs",
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin}) as "totalObligations",
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin} WHERE o.status = 'Completed') as "completedObligations",
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin} WHERE o.status = 'Overdue') as "overdueObligations",
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin} WHERE o.due_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '14 days' AND o.status != 'Completed') as "upcomingDeadlines"`,
        tid,
      );

      const kpi = rows[0] || {
        totalMOUs: 0,
        activeMOUs: 0,
        totalObligations: 0,
        completedObligations: 0,
        overdueObligations: 0,
        upcomingDeadlines: 0,
        completionRate: 0,
        complianceScore: 0,
      };

      // Compute rates
      if (kpi.totalObligations > 0) {
        kpi.completionRate = Math.round(
          (kpi.completedObligations / kpi.totalObligations) * 100,
        );
      }
      const overdueRate = kpi.totalObligations > 0
        ? (kpi.overdueObligations / kpi.totalObligations) * 100
        : 0;
      kpi.complianceScore = Math.max(
        0,
        Math.round(kpi.completionRate - overdueRate),
      );

      return new Response(JSON.stringify({ success: true, kpi }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("Analytics KPI error:", err);
      return new Response("Internal Error", { status: 500 });
    }
  },
};
