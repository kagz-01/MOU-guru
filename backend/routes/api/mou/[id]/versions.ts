import { Handlers } from "$fresh/server.ts";
import { getAmendmentsByMOU } from "../../../../../database/models/amendment.ts";

export const handler: Handlers = {
  async GET(_, ctx) {
    try {
      const { id } = ctx.params;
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
