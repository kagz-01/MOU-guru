import { Handlers } from "$fresh/server.ts";
import { updateTenant } from "../../../../database/models/tenant.ts";
import { verifyJWT } from "../../../../utils/auth.ts";

export const handler: Handlers = {
  async POST(req) {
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

      const user = await verifyJWT(token) as unknown as {
        tenant_id?: string;
      };
      if (!user?.tenant_id) {
        return new Response(
          JSON.stringify({ success: false, error: "Tenant context required" }),
          { status: 403 },
        );
      }

      const body = await req.json();
      const { billing_model } = body;
      const allowedModels = ["free", "pay_per_document", "subscription"];
      if (!allowedModels.includes(billing_model)) {
        return new Response(
          JSON.stringify({ success: false, error: "Invalid billing model" }),
          { status: 400 },
        );
      }

      await updateTenant(user.tenant_id, { billing_model });

      return new Response(
        JSON.stringify({ success: true, message: "Billing settings updated." }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      );
    } catch (error) {
      console.error("/api/settings/billing error", error);
      return new Response(
        JSON.stringify({
          success: false,
          error: "Failed to update billing settings",
        }),
        { status: 500 },
      );
    }
  },
};
