import { Handlers } from "$fresh/server.ts";
import {
  getAccessibleMOUById,
  getMOUById,
} from "../../../../../database/models/mou.ts";
import { getObligationsByMOU } from "../../../../../database/models/obligation.ts";
import { getPartiesByMOU } from "../../../../../database/models/mou_parties.ts";
import { queryObject } from "../../../../../database/connection.ts";
import { DisputeSimulation } from "../../../../../database/models/engine_views.ts";
import { getExperienceStateByMOU } from "../../../../../database/models/experience.ts";
import { generateExperienceProfile } from "../../../../engine/experience.ts";

export const handler: Handlers = {
  async GET(req, ctx) {
    const { id } = ctx.params;
    const user = ctx.state.user as
      | { tenant_id?: string; is_demo?: boolean }
      | undefined;
    const mou = user?.tenant_id
      ? await getAccessibleMOUById(id, user.tenant_id)
      : await getMOUById(id);
    if (!mou) {
      return new Response(JSON.stringify({ error: "MOU not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    const forceRefresh = new URL(req.url).searchParams.get("force") === "true";
    if (user?.is_demo && forceRefresh) {
      return new Response(
        JSON.stringify({
          error: "demo_read_only",
          message: "The demo workspace does not allow profile refreshes.",
        }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      );
    }

    const persisted = await getExperienceStateByMOU(id);

    const obligations = await getObligationsByMOU(id);
    const parties = await getPartiesByMOU(id);
    const simulations = await queryObject<DisputeSimulation>(
      `SELECT * FROM dispute_simulations WHERE mou_id = $1 ORDER BY created_at DESC`,
      [id],
    );

    const experience = forceRefresh || !persisted
      ? await generateExperienceProfile({
        mou,
        obligations,
        parties,
        simulations,
        currentUserRole: (ctx.state.user as { role: string } | undefined)?.role,
        recentActivity: [],
      })
      : (persisted as unknown as typeof persisted);

    return new Response(JSON.stringify(experience), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    });
  },
};
