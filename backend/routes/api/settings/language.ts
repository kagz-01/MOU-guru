import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../utils/auth.ts";
import { updateTenant } from "../../../../database/models/tenant.ts";

export const handler: Handlers = {
  async POST(req, _ctx) {
    try {
      const cookies = req.headers.get("cookie") || "";
      const tokenMatch = cookies.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;
      if (!token) {
        return new Response(
          JSON.stringify({ success: false, error: "Unauthorized" }),
          { status: 401 },
        );
      }

      const user = await verifyJWT(token) as unknown as { tenant_id?: string };
      if (!user?.tenant_id) {
        return new Response(
          JSON.stringify({ success: false, error: "Tenant context required" }),
          { status: 403 },
        );
      }

      const body = await req.json();
      const { preferred_language } = body;
      const allowed = ["en", "es", "fr", "sw"];
      if (!allowed.includes(preferred_language)) {
        return new Response(
          JSON.stringify({ success: false, error: "Invalid language" }),
          { status: 400 },
        );
      }

      await updateTenant(user.tenant_id, { preferred_language });

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("/api/settings/language error", err);
      return new Response(
        JSON.stringify({ success: false, error: "Server error" }),
        { status: 500 },
      );
    }
  },
};
