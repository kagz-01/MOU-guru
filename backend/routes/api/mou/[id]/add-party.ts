// routes/api/mou/[id]/add-party.ts
import { type Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { addPartyToMOU } from "../../../../../database/models/mou_parties.ts";
import { createParty } from "../../../../../database/models/party.ts";
import { createAuditLog } from "../../../../../database/models/audit_log.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    try {
      const cookies = req.headers.get("cookie");
      const tokenMatch = cookies?.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;
      if (!token) {
        return new Response(JSON.stringify({ message: "Unauthorized" }), { status: 401 });
      }

      const user = await verifyJWT(token) as unknown as { user_id: string; tenant_id: string };
      if (!user) {
        return new Response(JSON.stringify({ message: "Invalid session" }), { status: 401 });
      }

      const { id: mouId } = ctx.params;
      const data = await req.json();
      const { party_name, role, approval_role } = data;

      if (!party_name || !party_name.trim()) {
        return new Response(JSON.stringify({ message: "Party name is required" }), { status: 400 });
      }

      // Create or find party
      const partyId = await createParty({
        name: party_name.trim(),
        address: null,
        type: "organization",
        tenant_id: user.tenant_id,
      });

      // Add party to MOU
      await addPartyToMOU(mouId, partyId, role || "Participant", approval_role || "Participant");

      // Audit log
      await createAuditLog({
        mou_id: mouId,
        user_id: user.user_id,
        action: "add_party",
        entity_type: "mou",
        entity_id: mouId,
        old_values: null,
        new_values: { party_name: party_name.trim(), party_id: partyId, role: role || "Participant" },
        ip_address: req.headers.get("x-forwarded-for"),
        user_agent: req.headers.get("user-agent"),
        payload_hash: null,
        previous_hash: null,
      });

      return new Response(JSON.stringify({ success: true, party_id: partyId }), { status: 200 });
    } catch (err) {
      console.error("Failed to add party:", err);
      return new Response(JSON.stringify({ message: "Failed to add party" }), { status: 500 });
    }
  },
};
