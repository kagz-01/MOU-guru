import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { getPartiesByMOU } from "../../../../../database/models/mou_parties.ts";
import identity from "../../../../services/identity.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    try {
      const { id } = ctx.params; // mou id
      const cookies = req.headers.get("cookie");
      const tokenMatch = cookies?.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;
      if (!token) {
        return new Response(JSON.stringify({ message: "Unauthorized" }), {
          status: 401,
        });
      }
      const user = await verifyJWT(token) as unknown as {
        tenant_id?: string;
        user_id?: string;
        email?: string;
      };
      if (!user?.tenant_id) {
        return new Response(
          JSON.stringify({ message: "Tenant context required" }),
          { status: 403 },
        );
      }

      const body = await req.json().catch(() => ({}));
      const partyId = body?.party_id;
      const method = body?.method || "otp";

      const parties = await getPartiesByMOU(id);
      const party = parties.find((p) => String(p.party_id) === String(partyId));
      if (!party) {
        return new Response(
          JSON.stringify({ message: "Party not assigned to this MOU" }),
          { status: 404 },
        );
      }

      const rec = await identity.initiateVerification(
        "mock_otp",
        party.party_id,
        {
          phone: body?.phone,
          mou_id: id,
          party_id: party.party_id,
          method,
        },
      );
      return new Response(
        JSON.stringify({
          message: "Verification started",
          verification_id: rec.id,
        }),
        { status: 201 },
      );
    } catch (_) {
      const message = err instanceof Error ? err.message : String(err);
      return new Response(JSON.stringify({ message }), { status: 500 });
    }
  },
};
