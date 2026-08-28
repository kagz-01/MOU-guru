// routes/api/mou/[id]/add-party-amendment.ts
// Adds a party to an Active MOU via formal amendment
import { type Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { createAmendment } from "../../../../../database/models/amendment.ts";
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

      const user = await verifyJWT(token) as unknown as { user_id: string; name: string; tenant_id: string };
      if (!user) {
        return new Response(JSON.stringify({ message: "Invalid session" }), { status: 401 });
      }

      const { id: mouId } = ctx.params;
      const data = await req.json();
      const { party_name, role, reason } = data;

      if (!party_name || !party_name.trim()) {
        return new Response(JSON.stringify({ message: "Party name is required" }), { status: 400 });
      }

      if (!reason || !reason.trim()) {
        return new Response(JSON.stringify({ message: "Reason for adding party is required" }), { status: 400 });
      }

      // Create amendment to add the party
      const amendment = await createAmendment({
        mou_id: mouId,
        amendment_no: 1, // Will be auto-incremented by the model
        title: `Add Party: ${party_name.trim()}`,
        description: `Proposed amendment to add ${party_name.trim()} as ${role || "Participant"} to this agreement. Reason: ${reason.trim()}`,
        status: "Proposed",
        effective_date: new Date(),
        proposed_by: user.name || user.user_id,
        changes_json: {
          type: "add_party",
          party_name: party_name.trim(),
          role: role || "Participant",
          reason: reason.trim(),
        },
      });

      // Audit log
      await createAuditLog({
        mou_id: mouId,
        user_id: user.user_id,
        action: "propose_amendment_add_party",
        entity_type: "mou",
        entity_id: mouId,
        old_values: null,
        new_values: { party_name: party_name.trim(), role: role || "Participant", reason: reason.trim() },
        ip_address: req.headers.get("x-forwarded-for"),
        user_agent: req.headers.get("user-agent"),
        payload_hash: null,
        previous_hash: null,
      });

      return new Response(JSON.stringify({ success: true, amendment_id: amendment?.amendment_id }), { status: 200 });
    } catch (err) {
      console.error("Failed to propose party addition:", err);
      return new Response(JSON.stringify({ message: "Failed to propose party addition" }), { status: 500 });
    }
  },
};
