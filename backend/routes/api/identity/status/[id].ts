import identity from "../../../../services/identity.ts";

export const handler = {
  async GET(req: Request, ctx: any) {
    try {
      const id = ctx.params?.id;
      if (!id) return new Response(JSON.stringify({ error: "id required" }), { status: 400 });
      const rec = await identity.getVerification(id);
      if (!rec) return new Response(JSON.stringify({ error: "not found" }), { status: 404 });
      return new Response(JSON.stringify(rec), { status: 200 });
    } catch (err) {
      console.error("identity status error", err);
      const msg = (err as any)?.message ?? String(err);
      return new Response(JSON.stringify({ error: msg }), { status: 500 });
    }
  }
};
