// routes/api/amendments/[id]/party-approve.ts
// Allows parties to approve/reject amendments (not just admins)
import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { getAmendmentById, updateAmendmentStatus } from "../../../../../database/models/amendment.ts";
import { getPartiesByMOU, addPartyToMOU } from "../../../../../database/models/mou_parties.ts";
import { createParty } from "../../../../../database/models/party.ts";
import { createAuditLog } from "../../../../../database/models/audit_log.ts";
import { dispatchMouNotification } from "../../../../../database/models/notification.ts";
import { queryObject } from "../../../../../database/connection.ts";

export const handler: Handlers = {
  async PATCH(req, ctx) {
    const { id: amendmentId } = ctx.params;
    try {
      const cookies = req.headers.get("cookie") || "";
      const tokenMatch = cookies.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      if (!token) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      const decoded = await verifyJWT(token) as {
        user_id: string;
        name: string;
        tenant_id: string;
      } | null;
      if (!decoded) {
        return new Response(JSON.stringify({ error: "Invalid session" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      const { action, party_id } = await req.json();
      if (!["Accepted", "Rejected"].includes(action)) {
        return new Response(
          JSON.stringify({ error: "Invalid action. Use 'Accepted' or 'Rejected'." }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      if (!party_id) {
        return new Response(
          JSON.stringify({ error: "party_id is required" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      const amendment = await getAmendmentById(amendmentId);
      if (!amendment) {
        return new Response(JSON.stringify({ error: "Amendment not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" },
        });
      }

      if (amendment.status !== "Proposed") {
        return new Response(
          JSON.stringify({ error: `Amendment is already ${amendment.status}` }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      // Verify the party is part of this MOU
      const parties = await getPartiesByMOU(amendment.mou_id);
      const party = parties.find((p) => String(p.party_id) === String(party_id));
      if (!party) {
        return new Response(
          JSON.stringify({ error: "Party not assigned to this MOU" }),
          { status: 403, headers: { "Content-Type": "application/json" } },
        );
      }

      // Use SELECT FOR UPDATE to prevent race condition on concurrent approvals
      const lockedRows = await queryObject<{ changes_json: Record<string, unknown> | null }>(
        `SELECT changes_json FROM amendments WHERE amendment_id = $1 FOR UPDATE`,
        [amendmentId],
      );

      if (!lockedRows[0]) {
        return new Response(JSON.stringify({ error: "Amendment not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" },
        });
      }

      const lockedAmendment = lockedRows[0];
      const changes = (lockedAmendment.changes_json || {}) as Record<string, unknown>;
      const requiredApprovals = (changes.required_approvals as string[]) || [];
      const approvedBy = (changes.approved_by as string[]) || [];

      // Check if this party already approved (re-check after lock)
      if (approvedBy.includes(String(party_id))) {
        return new Response(
          JSON.stringify({ error: "Party has already voted on this amendment" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      if (action === "Rejected") {
        // If any party rejects, the amendment is rejected
        await updateAmendmentStatus(amendmentId, "Rejected", decoded.user_id, `Party ${party.name} rejected`);

        // Notify proposer
        await dispatchMouNotification(
          amendment.mou_id,
          amendment.proposed_by,
          `❌ Amendment Rejected`,
          `${party.name} rejected the amendment to add ${changes.party_name || "a new party"}.`,
          "info",
          "amendment",
          amendment.mou_id,
        );

        return new Response(
          JSON.stringify({ success: true, status: "Rejected", message: "Amendment rejected" }),
          { headers: { "Content-Type": "application/json" } },
        );
      }

      // Party accepted - add to approved_by (within locked transaction)
      approvedBy.push(String(party_id));
      const updatedChanges = { ...changes, approved_by: approvedBy };

      // Update the amendment's changes_json (still within lock)
      await queryObject(
        `UPDATE amendments SET changes_json = $1, updated_at = CURRENT_TIMESTAMP WHERE amendment_id = $2`,
        [JSON.stringify(updatedChanges), amendmentId],
      );

      // Check if all required approvals are received (re-evaluate after our update)
      const allApproved = requiredApprovals.every((id) => approvedBy.includes(id));

      if (allApproved) {
        // All parties approved - add the new party!
        const partyName = changes.party_name as string;
        const partyRole = (changes.role as string) || "Participant";

        // Create or find the new party
        const newPartyId = await createParty({
          name: partyName,
          address: null,
          type: "organization",
          tenant_id: decoded.tenant_id,
        });

        // Add party to MOU
        await addPartyToMOU(amendment.mou_id, newPartyId, partyRole, "Participant");

        // Mark amendment as Accepted
        await updateAmendmentStatus(amendmentId, "Accepted", decoded.user_id, "All parties approved");

        // Notify proposer
        await dispatchMouNotification(
          amendment.mou_id,
          amendment.proposed_by,
          `✅ Amendment Accepted - Party Added!`,
          `All parties approved. ${partyName} has been added to the agreement.`,
          "info",
          "amendment",
          amendment.mou_id,
        );

        // Audit log
        await createAuditLog({
          mou_id: amendment.mou_id,
          user_id: decoded.user_id,
          action: "amendment_approved_party_added",
          entity_type: "mou",
          entity_id: amendment.mou_id,
          old_values: null,
          new_values: { party_name: partyName, party_id: newPartyId, approved_by: approvedBy },
          ip_address: req.headers.get("x-forwarded-for"),
          user_agent: req.headers.get("user-agent"),
          payload_hash: null,
          previous_hash: null,
        });

        return new Response(
          JSON.stringify({
            success: true,
            status: "Accepted",
            message: `All parties approved. ${partyName} has been added.`,
            party_id: newPartyId,
          }),
          { headers: { "Content-Type": "application/json" } },
        );
      }

      // Not all approvals yet - notify proposer of progress
      await dispatchMouNotification(
        amendment.mou_id,
        amendment.proposed_by,
        `📝 Amendment: ${approvedBy.length}/${requiredApprovals.length} approvals`,
        `${party.name} approved. Waiting for ${requiredApprovals.length - approvedBy.length} more approval(s).`,
        "info",
        "amendment",
        amendment.mou_id,
      );

      return new Response(
        JSON.stringify({
          success: true,
          status: "Pending",
          message: `Approval recorded. ${approvedBy.length}/${requiredApprovals.length} approvals received.`,
          approvals_received: approvedBy.length,
          approvals_required: requiredApprovals.length,
        }),
        { headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("Amendment party approval failed:", err);
      return new Response(JSON.stringify({ error: "Internal error" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  },
};
