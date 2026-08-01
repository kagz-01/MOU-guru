import { Handlers } from "$fresh/server.ts";
import { type ReportFilters, getFilteredMOUs } from "../../../../utils/reports.ts";
import { getAllMOUs } from "../../../../database/models/mou.ts";

type UserState = {
  user?: {
    id: string;
    tenant_id: string;
  };
};

export const handler: Handlers<unknown, UserState> = {
  async GET(req, ctx) {
    const tenantId = ctx.state.user?.tenant_id;
    if (!tenantId) {
      return new Response(
        JSON.stringify({ error: "Tenant context is required to preview reports" }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    try {
      const url = new URL(req.url);
      
      const filters: ReportFilters = {};
      const status = url.searchParams.get("status");
      const startDate = url.searchParams.get("startDate");
      const endDate = url.searchParams.get("endDate");
      const department = url.searchParams.get("department");
      const reportType = url.searchParams.get("reportType"); 

      if (status) filters.status = status;
      if (startDate) filters.startDate = startDate;
      if (endDate) filters.endDate = endDate;
      if (department) filters.department = department;

      const hasFilters = Object.keys(filters).length > 0;
      let count = 0;

      let records = [];
      if (hasFilters) {
        records = await getFilteredMOUs(tenantId, filters);
      } else {
        records = await getAllMOUs(tenantId);
      }

      if (reportType === "expiring") {
        const now = new Date();
        const ninetyDaysFromNow = new Date();
        ninetyDaysFromNow.setDate(now.getDate() + 90);
        
        records = records.filter(m => {
          if (!m.end_date) return false;
          const end = new Date(m.end_date);
          return end > now && end <= ninetyDaysFromNow;
        });
      }

      count = records.length;
      
      const activeCount = records.filter(m => m.status === "Active" || m.status === "Finalized").length;

      return new Response(
        JSON.stringify({
          count,
          activeCount,
          summary: `Found ${count} matching record${count !== 1 ? 's' : ''}`
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      );
    } catch (e) {
      console.error("report preview failed", e);
      return new Response(JSON.stringify({ error: String(e) }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  },
};
