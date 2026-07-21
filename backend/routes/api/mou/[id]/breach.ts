import { Handlers } from "$fresh/server.ts";
import { queryObject } from "../../../../../database/connection.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    const { id: mouId } = ctx.params;
    try {
      const authHeader = req.headers.get("Authorization");
      let token: string | null = null;
      if (authHeader?.startsWith("Bearer ")) {
        token = authHeader.substring(7);
      } else {
        const cookies = req.headers.get("cookie") || "";
        const tokenMatch = cookies.match(/auth_token=([^;]+)/);
        token = tokenMatch ? tokenMatch[1] : null;
      }

      if (!token) return new Response("Unauthorized", { status: 401 });
      const decoded = await verifyJWT(token);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const { scenario_title, scenario_description, breach_party_id, breach_scenario } = await req.json();

      if (!scenario_title || !scenario_description) {
        return new Response("Missing required fields", { status: 400 });
      }

      const res = await queryObject(
        `
        INSERT INTO dispute_simulations (
          mou_id, created_by, scenario_title, scenario_description, breach_party_id, breach_scenario, legal_risk_level
        ) VALUES ($1, $2, $3, $4, $5, $6, 'pending')
        RETURNING simulation_id
      `,
        [mouId, decoded.user_id, scenario_title, scenario_description, breach_party_id || null, breach_scenario || null]
      );

      const newSimulation = res[0] as { simulation_id: string };

      // In a real application, you would trigger the AI simulator job asynchronously here.

      return new Response(JSON.stringify({ success: true, simulation_id: newSimulation.simulation_id }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("Failed to log breach", err);
      return new Response("Internal Error", { status: 500 });
    }
  },
};
