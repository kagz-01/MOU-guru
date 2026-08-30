// routes/api/mou/[id]/parties.ts
import { Handlers } from "$fresh/server.ts";
import {
  addPartyToMOU,
  getPartiesByMOU,
  removePartyFromMOU,
} from "../../../../../database/models/mou_parties.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { requireMOUAccess } from "../../../../../utils/mou_guard.ts";
import { getMOUById } from "../../../../../database/models/mou.ts";
import { queryObject } from "../../../../../database/connection.ts";
import { createAuditLog } from "../../../../../database/models/audit_log.ts";

// Statuses where party removal is allowed (only Draft)
const REMOVAL_ALLOWED_STATUSES = ["Draft"];

// Statuses where party must be removed via amendment
const AMENDMENT_REQUIRED_STATUSES = ["Active", "Pending Approval", "Completed"];

export const handler: Handlers = {
  async GET(req, ctx) {
    const { id } = ctx.params;
    try {
      // Authenticate
      const cookies = req.headers.get("cookie") || "";
      const tokenMatch = cookies.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      if (!token) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      const decoded = await verifyJWT(token) as { tenant_id: string } | null;
      if (!decoded?.tenant_id) {
        return new Response(JSON.stringify({ error: "Invalid session" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      // Verify tenant ownership
      const access = await requireMOUAccess(id, decoded.tenant_id);
      if ("error" in access) return access.error;

      const parties = await getPartiesByMOU(id);
      return new Response(JSON.stringify(parties), { status: 200 });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return new Response(JSON.stringify({ error: msg }), {
        status: 500,
      });
    }
  },

  async POST(req, ctx) {
    const { id } = ctx.params;
    try {
      const cookies = req.headers.get("cookie");
      const tokenMatch = cookies?.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      if (!token) return new Response("Unauthorized", { status: 401 });
      const user = await verifyJWT(token) as unknown as {
        user_id: number;
        role: string;
      };
      if (!user || user.user_id === 0) {
        return new Response("Forbidden", { status: 403 });
      }

      const { party_id, role, approval_role } = await req.json();
      if (!party_id || !role) {
        return new Response("Missing party_id or role", { status: 400 });
      }

      await addPartyToMOU(
        id,
        party_id,
        role,
        String(approval_role || "Participant"),
      );
      return new Response(
        JSON.stringify({ message: "Party added successfully" }),
        { status: 201 },
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return new Response(JSON.stringify({ error: msg }), {
        status: 500,
      });
    }
  },

  async DELETE(req, ctx) {
    const { id } = ctx.params;
    try {
      const cookies = req.headers.get("cookie");
      const tokenMatch = cookies?.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      if (!token) return new Response("Unauthorized", { status: 401 });
      const user = await verifyJWT(token) as unknown as {
        user_id: string;
        role: string;
        name: string;
      };
      if (!user || !user.user_id) {
        return new Response("Forbidden", { status: 403 });
      }

      const url = new URL(req.url);
      const party_id = url.searchParams.get("party_id");

      if (!party_id) {
        return new Response("Missing party_id", { status: 400 });
      }

      // Check MOU status
      const mou = await getMOUById(id);
      if (!mou) {
        return new Response("MOU not found", { status: 404 });
      }

      // Block removal from Active/Pending Approval/Completed MOUs
      if (AMENDMENT_REQUIRED_STATUSES.includes(mou.status)) {
        return new Response(
          JSON.stringify({
            error: "Cannot remove party from a non-draft MOU",
            message: `This MOU is ${mou.status}. To remove a party, propose an amendment instead.`,
            suggestion: "use_amendment",
          }),
          { status: 403, headers: { "Content-Type": "application/json" } },
        );
      }

      // Only admins can remove parties from Draft
      if (!["admin", "superadmin"].includes(user.role)) {
        return new Response(
          JSON.stringify({ error: "Only admins can remove parties" }),
          { status: 403, headers: { "Content-Type": "application/json" } },
        );
      }

      // Cleanup: Reassign or delete obligations for this party
      try {
        await queryObject(
          `UPDATE obligations SET responsible_party_id = NULL WHERE mou_id = $1 AND responsible_party_id = $2`,
          [id, party_id],
        );
      } catch (_) {
        // Obligations table may not have this column, continue
      }

      // Cleanup: Remove party signatures from signed_state
      if (mou.signed_state && typeof mou.signed_state === "object") {
        const signedState = mou.signed_state as { parties?: Array<{ party_id: string | number }> };
        if (signedState.parties && Array.isArray(signedState.parties)) {
          const updatedParties = signedState.parties.filter(
            (p) => String(p.party_id) !== String(party_id),
          );
          await queryObject(
            `UPDATE mous SET signed_state = $1, updated_at = CURRENT_TIMESTAMP WHERE mou_id = $2`,
            [JSON.stringify({ ...signedState, parties: updatedParties }), id],
          );
        }
      }

      // Remove the party
      await removePartyFromMOU(id, party_id);

      // Audit log
      await createAuditLog({
        mou_id: id,
        user_id: user.user_id,
        action: "remove_party",
        entity_type: "mou",
        entity_id: id,
        old_values: { party_id },
        new_values: null,
        ip_address: req.headers.get("x-forwarded-for"),
        user_agent: req.headers.get("user-agent"),
        payload_hash: null,
        previous_hash: null,
      });

      return new Response(
        JSON.stringify({ message: "Party removed successfully" }),
        { status: 200 },
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return new Response(JSON.stringify({ error: msg }), {
        status: 500,
      });
    }
  },
};
