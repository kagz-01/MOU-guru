import { Handlers } from "$fresh/server.ts";
import {
  addPartyToMOU,
  getPartiesByMOU,
} from "../../../../../database/models/mou_parties.ts";
import { createParty } from "../../../../../database/models/party.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";

export const handler: Handlers = {
  async GET(_, ctx) {
    try {
      const parties = await getPartiesByMOU(ctx.params.id);
      return new Response(JSON.stringify(parties), { status: 200 });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      return new Response(JSON.stringify({ error: msg }), { status: 500 });
    }
  },

  async POST(req, ctx) {
    try {
      const cookies = req.headers.get("cookie");
      const tokenMatch = cookies?.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;
      if (!token) return new Response("Unauthorized", { status: 401 });

      const user = await verifyJWT(token) as unknown as {
        user_id: number;
        tenant_id?: string;
      };
      if (!user?.user_id) return new Response("Forbidden", { status: 403 });

      const body = await req.json();
      const { name, role, approval_role } = body;
      if (!name || !role) {
        return new Response("Missing name or role", { status: 400 });
      }

      const partyId = await createParty({
        name,
        address: null,
        type: "organization",
        tenant_id: user.tenant_id,
      });
      await addPartyToMOU(
        Number(ctx.params.id),
        Number(partyId),
        String(role),
        String(approval_role || "Participant"),
      );

      return new Response(JSON.stringify({ party_id: partyId, role }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      return new Response(JSON.stringify({ error: msg }), { status: 500 });
    }
  },
};
