// routes/api/parties/create.ts
// Quick-add a partner entity directly from the Partners directory page.
import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../utils/auth.ts";
import { createParty } from "../../../../database/models/party.ts";

export const handler: Handlers = {
  async POST(req) {
    const cookies = req.headers.get("cookie") || "";
    const tokenMatch = cookies.match(/auth_token=([^;]+)/);
    if (!tokenMatch) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
      });
    }

    const user = await verifyJWT(tokenMatch[1]) as {
      tenant_id?: string;
      user_id?: string;
    } | null;
    if (!user?.tenant_id) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
      });
    }

    const body = await req.json();
    const name = (body.name || "").trim();
    const type = body.type || "organization";
    const email = (body.email || "").trim() || null;
    const address = (body.address || "").trim() || null;

    if (!name) {
      return new Response(JSON.stringify({ error: "Name is required" }), {
        status: 400,
      });
    }

    try {
      const partyId = await createParty({
        name,
        type,
        address,
        tenant_id: user.tenant_id,
      });

      return new Response(
        JSON.stringify({ party_id: partyId, name, type, email, address }),
        { status: 201, headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      const msg = err instanceof Error
        ? err.message
        : "Failed to create partner";
      return new Response(JSON.stringify({ error: msg }), { status: 500 });
    }
  },
};
