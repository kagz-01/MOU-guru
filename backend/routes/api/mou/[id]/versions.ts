import { Handlers } from "$fresh/server.ts";
import { getAmendmentsByMOU } from "../../../../../database/models/amendment.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { requireMOUAccess } from "../../../../../utils/mou_guard.ts";

export const handler: Handlers = {
  async GET(req, ctx) {
    try {
      const { id } = ctx.params;

      // Authenticate
      const cookies = req.headers.get("cookie") || "";
      const tokenMatch = cookies.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      if (!token) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      const decoded = await verifyJWT(token) as { tenant_id: string } | null;
      if (!decoded?.tenant_id) {
        return new Response(JSON.stringify({ error: "Invalid session" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      // Verify tenant ownership
      const access = await requireMOUAccess(id, decoded.tenant_id);
      if ("error" in access) return access.error;

      const amendments = await getAmendmentsByMOU(id);
      return new Response(JSON.stringify(amendments), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      return new Response(JSON.stringify({ error: msg }), { status: 500 });
    }
  },
};
