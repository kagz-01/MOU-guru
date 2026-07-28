// routes/api/reports/generate.ts
import { Handlers } from "$fresh/server.ts";
import {
  REPORT_FORMATS,
  reportDownloadPath,
  saveMOUReport,
  type ReportFilters,
} from "../../../../utils/reports.ts";
import { forbidGuestWrites } from "../../../../utils/guards.ts";

type UserState = {
  user?: {
    id: string;
    tenant_id: string;
  };
};

export const handler: Handlers<unknown, UserState> = {
  async POST(req, ctx) {
    const blocked = forbidGuestWrites(
      req,
      (ctx.state.user as { id: string } | null) ?? null,
    );
    if (blocked) return blocked;

    const tenantId = ctx.state.user?.tenant_id;
    if (!tenantId) {
      return new Response(
        JSON.stringify({
          error: "Tenant context is required to generate reports",
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    try {
      const url = new URL(req.url);
      const requestedFormat = (url.searchParams.get("format") || "json") as
        | "json"
        | "csv"
        | "md"
        | "txt"
        | "html"
        | "pdf";

      if (!REPORT_FORMATS.includes(requestedFormat)) {
        return new Response(
          JSON.stringify({
            error: `Unsupported report format: ${requestedFormat}`,
            supportedFormats: REPORT_FORMATS,
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      // Parse optional filters
      const filters: ReportFilters = {};
      const status = url.searchParams.get("status");
      const startDate = url.searchParams.get("startDate");
      const endDate = url.searchParams.get("endDate");
      const department = url.searchParams.get("department");

      if (status) filters.status = status;
      if (startDate) filters.startDate = startDate;
      if (endDate) filters.endDate = endDate;
      if (department) filters.department = department;

      const hasFilters = Object.keys(filters).length > 0;

      const { filename } = await saveMOUReport({
        format: requestedFormat,
        tenantId,
        filters: hasFilters ? filters : undefined,
      });

      const downloadUrl = reportDownloadPath(tenantId, filename);
      return new Response(
        JSON.stringify({
          path: downloadUrl,
          filename,
          format: requestedFormat,
          filtered: hasFilters,
        }),
        {
          status: 201,
          headers: { "Content-Type": "application/json" },
        },
      );
    } catch (e) {
      console.error("report generation failed", e);
      return new Response(JSON.stringify({ error: String(e) }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  },
};
