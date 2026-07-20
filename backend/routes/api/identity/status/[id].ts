import { Handlers } from "$fresh/server.ts";
import identity from "../../../../services/identity.ts";

export const handler: Handlers = {
  async GET(_req, ctx) {
    try {
      const id = ctx.params?.id;
      if (!id) {
        return new Response(JSON.stringify({ error: "id required" }), {
          status: 400,
        });
      }
      const rec = await identity.getVerification(id);
      if (!rec) {
        return new Response(JSON.stringify({ error: "not found" }), {
          status: 404,
        });
      }
      return new Response(
        JSON.stringify({ status: rec.status, verification: rec }),
        { status: 200 },
      );
    } catch (err) {
      console.error("identity status error", err);
      const msg = err instanceof Error ? err.message : String(err);
      return new Response(JSON.stringify({ error: msg }), { status: 500 });
    }
  },
};
