import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { getPartiesByMOU } from "../../../../../database/models/mou_parties.ts";
import { getContactsByParty } from "../../../../../database/models/contact.ts";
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
      const method = String(body?.method || "otp").toLowerCase();

      const parties = await getPartiesByMOU(id);
      const party = parties.find((p) => String(p.party_id) === String(partyId));
      if (!party) {
        return new Response(
          JSON.stringify({ message: "Party not assigned to this MOU" }),
          { status: 404 },
        );
      }

      let phone = String(body?.phone || "");
      if (!phone && ["sms", "whatsapp"].includes(method)) {
        const contacts = await getContactsByParty(String(party.party_id));
        phone = String(contacts?.[0]?.phone ?? "");
      }

      if (["sms", "whatsapp"].includes(method) && !phone) {
        return new Response(
          JSON.stringify({ message: "Phone number required for OTP delivery" }),
          { status: 400 },
        );
      }

      const adapterName = method === "whatsapp"
        ? "whatsapp_otp"
        : method === "sms"
        ? "sms_otp"
        : "mock_otp";

      const rec = await identity.initiateVerification(
        adapterName,
        party.party_id,
        {
          phone,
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
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return new Response(JSON.stringify({ message }), { status: 500 });
    }
  },
};
