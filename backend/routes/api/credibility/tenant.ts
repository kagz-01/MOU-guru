import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../utils/auth.ts";
import { getTenantById } from "../../../../database/models/tenant.ts";
import { buildTenantCredibilitySummary } from "../../../services/credibility.ts";

export const handler: Handlers = {
  async GET(req, _ctx) {
    const cookies = req.headers.get("cookie") || "";
    const tokenMatch = cookies.match(/auth_token=([^;]+)/);
    const token = tokenMatch ? tokenMatch[1] : null;

    if (!token) {
      return new Response(
        JSON.stringify({ error: true, message: "Unauthorized" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const user = await verifyJWT(token) as unknown as
      | { tenant_id?: string }
      | null;
    if (!user?.tenant_id) {
      return new Response(
        JSON.stringify({ error: true, message: "Invalid token" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const tenant = await getTenantById(user.tenant_id);
    if (!tenant) {
      return new Response(
        JSON.stringify({ error: true, message: "Tenant not found" }),
        {
          status: 404,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    try {
      const summary = await buildTenantCredibilitySummary(tenant);
      return new Response(JSON.stringify({ success: true, summary }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("[Credibility API]", err);
      return new Response(
        JSON.stringify({
          error: true,
          message: "Failed to build credibility summary",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        },
      );
    }
  },
};
