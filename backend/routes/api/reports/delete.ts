// routes/api/reports/delete.ts
// DELETE a specific report file for the authenticated tenant.
import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../utils/auth.ts";
import { tenantReportsDir } from "../../../../utils/reports.ts";

export const handler: Handlers = {
  async DELETE(req) {
    const cookies = req.headers.get("cookie") || "";
    const tokenMatch = cookies.match(/auth_token=([^;]+)/);
    if (!tokenMatch) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
      });
    }

    const user = await verifyJWT(tokenMatch[1]) as
      | { tenant_id?: string }
      | null;
    if (!user?.tenant_id) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
      });
    }

    const url = new URL(req.url);
    const filename = url.searchParams.get("filename");
    if (!filename || filename.includes("/") || filename.includes("..")) {
      return new Response(JSON.stringify({ error: "Invalid filename" }), {
        status: 400,
      });
    }

    const filePath = `${tenantReportsDir(user.tenant_id)}/${filename}`;

    try {
      await Deno.remove(filePath);
      return new Response(JSON.stringify({ deleted: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      if (err instanceof Deno.errors.NotFound) {
        return new Response(JSON.stringify({ error: "File not found" }), {
          status: 404,
        });
      }
      return new Response(
        JSON.stringify({ error: "Failed to delete report" }),
        { status: 500 },
      );
    }
  },
};
