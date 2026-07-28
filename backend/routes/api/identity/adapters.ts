import { Handlers } from "$fresh/server.ts";
import identity from "../../../services/identity.ts";

export const handler: Handlers = {
  async GET(_req, _ctx) {
    try {
      return new Response(
        JSON.stringify({ adapters: identity.listAdapters() }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      );
    } catch (err) {
      console.error("identity adapters error", err);
      const msg = err instanceof Error ? err.message : String(err);
      return new Response(JSON.stringify({ error: msg }), { status: 500 });
    }
  },
};
