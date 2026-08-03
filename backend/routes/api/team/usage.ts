import { Handlers } from "$fresh/server.ts";
import { getTeamUsageStats } from "../../../../database/models/team_usage.ts";
import { authenticateRequest } from "../../../../utils/auth_helpers.ts";

export const handler: Handlers = {
  async GET(req) {
    try {
      const user = await authenticateRequest(req);
      if (!user) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      const tenantId = user.tenant_id;
      if (!tenantId) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      const stats = await getTeamUsageStats(tenantId);

      return new Response(JSON.stringify(stats), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("[Team Usage API] Failed to fetch stats:", err);
      return new Response(
        JSON.stringify({ error: "Internal Server Error" }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        },
      );
    }
  },
};
