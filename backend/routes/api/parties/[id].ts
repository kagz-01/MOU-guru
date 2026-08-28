import { type Handlers } from "$fresh/server.ts";
import { getPartyById } from "../../../../database/models/party.ts";

export const handler: Handlers = {
  async GET(_req, ctx) {
    const { id } = ctx.params;
    const party = await getPartyById(id);
    if (!party) {
      return new Response(JSON.stringify({ error: "Not found" }), {
        status: 404,
      });
    }
    return new Response(JSON.stringify({ party }), { status: 200 });
  },
};
