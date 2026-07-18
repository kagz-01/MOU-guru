import identity from "../../../../services/identity.ts";

export const handler = {
  async POST(req: Request, ctx: any) {
    try {
      const body = await req.json();
      const { party_id, method = "otp", adapter, payload } = body;
      if (!party_id) return new Response(JSON.stringify({ error: "party_id required" }), { status: 400 });

      const provider = adapter || (method === "otp" ? "mock_otp" : "mock_otp");
      const rec = await identity.initiateVerification(provider, party_id, payload || {});
      return new Response(JSON.stringify({ verification_id: rec.id, status: rec.status, provider: rec.provider }), { status: 201 });
    } catch (err) {
      console.error("verify-party error", err);
      const msg = (err as any)?.message ?? String(err);
      return new Response(JSON.stringify({ error: msg }), { status: 500 });
    }
  }
};
