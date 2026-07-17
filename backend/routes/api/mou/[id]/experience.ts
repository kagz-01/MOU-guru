import { Handlers } from "$fresh/server.ts";
import { getMOUById } from "../../../../../database/models/mou.ts";
import {
  getCompletionStats,
  getObligationsByMOU,
} from "../../../../../database/models/obligation.ts";
import { getPartiesByMOU } from "../../../../../database/models/mou_parties.ts";
import { queryObject } from "../../../../../database/connection.ts";
import { DisputeSimulation } from "../../../../../database/models/engine_views.ts";
import { generateExperienceProfile } from "../../../../engine/experience.ts";

export const handler: Handlers = {
  async GET(_, ctx) {
    const { id } = ctx.params;
    const mou = await getMOUById(id);
    if (!mou) {
      return new Response(JSON.stringify({ error: "MOU not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    const obligations = await getObligationsByMOU(id);
    const parties = await getPartiesByMOU(Number(id));
    const simulations = await queryObject<DisputeSimulation>(
      `SELECT * FROM dispute_simulations WHERE mou_id = $1 ORDER BY created_at DESC`,
      [id],
    );

    const experience = await generateExperienceProfile({
      mou,
      obligations,
      parties,
      simulations,
      currentUserRole: (ctx.state.user as { role: string } | undefined)?.role,
      recentActivity: [],
    });

    return new Response(JSON.stringify(experience), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    });
  },
};
