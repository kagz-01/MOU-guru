import { Handlers } from "$fresh/server.ts";
import { getTeamUsageStats } from "../../../../database/models/team_usage.ts";

export const handler: Handlers = {
  async GET(_req) {
    try {
      const tenantId = process.env.DEFAULT_TENANT_ID;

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
