import identity from "../../../services/identity.ts";

export const handler = {
  async POST(req: Request) {
    try {
      const body = await req.json();
      const { verification_id, adapter, token, provider_response } = body;
      if (!verification_id) return new Response(JSON.stringify({ error: "verification_id required" }), { status: 400 });

      const updated = await identity.verifyWithAdapter(adapter || "mock_otp", verification_id, token ? { otp: token } : provider_response);
      return new Response(JSON.stringify(updated), { status: 200 });
    } catch (err) {
      console.error("identity verify error", err);
      const msg = (err as any)?.message ?? String(err);
      return new Response(JSON.stringify({ error: msg }), { status: 500 });
    }
  }
};
