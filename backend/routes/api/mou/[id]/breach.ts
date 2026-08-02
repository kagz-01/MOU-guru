import { Handlers } from "$fresh/server.ts";
import { queryObject } from "../../../../../database/connection.ts";
import { authenticateRequest } from "../../../../../utils/auth_helpers.ts";
import { requireMOUAccess } from "../../../../../utils/mou_guard.ts";
import { dispatchMouNotification } from "../../../../../database/models/notification.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    const { id: mouId } = ctx.params;
    try {
      const decoded = await authenticateRequest(req);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const tenantId = (decoded as { tenant_id: string }).tenant_id;
      const access = await requireMOUAccess(mouId, tenantId);
      if ("error" in access) return access.error;

      const {
        scenario_title,
        scenario_description,
        breach_party_id,
        breach_scenario,
      } = await req.json();

      if (!scenario_title || !scenario_description) {
        return new Response("Missing required fields", { status: 400 });
      }

      const insertRes = await queryObject(
        `INSERT INTO dispute_simulations (
          mou_id, created_by, scenario_title, scenario_description, breach_party_id, breach_scenario, legal_risk_level
        ) VALUES ($1, $2, $3, $4, $5, $6, 'pending')
        RETURNING simulation_id`,
        [
          mouId,
          decoded.user_id,
          scenario_title,
          scenario_description,
          breach_party_id || null,
          breach_scenario || null,
        ],
      );

      const newSimulation = insertRes[0] as { simulation_id: string };

      // Dispatch critical notification to all counterparties
      if (decoded.user_id) {
        await dispatchMouNotification(
          mouId,
          String(decoded.user_id),
          `⚠️ Breach Reported: ${scenario_title}`,
          `A party has flagged a potential breach on this MOU: "${
            scenario_description.substring(0, 120)
          }..." — An AI Dispute Simulation has been triggered.`,
          "critical",
          "mou",
          mouId,
        );
      }

      return new Response(
        JSON.stringify({
          success: true,
          simulation_id: newSimulation.simulation_id,
        }),
        {
          headers: { "Content-Type": "application/json" },
        },
      );
    } catch (err) {
      console.error("Failed to log breach", err);
      return new Response("Internal Error", { status: 500 });
    }
  },
};
