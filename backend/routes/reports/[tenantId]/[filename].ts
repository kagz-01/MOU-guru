import { Handlers } from "$fresh/server.ts";
import { tenantReportsDir } from "../../../../utils/reports.ts";
import { validatePath, validateTenantId } from "../../../../utils/guards.ts";

export const handler: Handlers = {
  async GET(_, ctx) {
    const { tenantId, filename } = ctx.params;
    if (
      !tenantId ||
      !filename ||
      !validateTenantId(tenantId) ||
      !validatePath(filename)
    ) {
      return new Response(
        JSON.stringify({ error: "Invalid tenant or filename" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const reportPath = `${tenantReportsDir(tenantId)}/${filename}`;
    try {
      const file = await Deno.readFile(reportPath);
      const extension = filename.split(".").pop()?.toLowerCase();
      const contentType = extension === "json"
        ? "application/json"
        : extension === "csv"
        ? "text/csv"
        : extension === "html"
        ? "text/html"
        : extension === "md"
        ? "text/markdown"
        : extension === "txt"
        ? "text/plain"
        : "application/octet-stream";

      return new Response(file, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    } catch (error) {
      console.error("Report download failed:", error);
      return new Response(JSON.stringify({ error: "Report not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }
  },
};
