import { Handlers } from "$fresh/server.ts";
import { getAccessibleMOUById } from "../../../../../database/models/mou.ts";
import { getPartiesByMOU } from "../../../../../database/models/mou_parties.ts";
import { getAuditTrailForRecord } from "../../../../../database/models/audit_log.ts";
import { getContactByEmail } from "../../../../../database/models/contact.ts";
import { findInvitesByMou } from "../../../../../database/models/invite_tokens.ts";
import { getLatestPaymentForMou } from "../../../../../database/models/mpesa_payment.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";

export const handler: Handlers = {
  async GET(req, ctx) {
    try {
      const { id } = ctx.params;
      const cookies = req.headers.get("cookie");
      const tokenMatch = cookies?.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      const user = token
        ? await verifyJWT(token) as unknown as {
          tenant_id?: string;
          email?: string;
          user_id?: string;
        }
        : undefined;

      const tenantId = user?.tenant_id;
      const mou = tenantId
        ? await getAccessibleMOUById(id, tenantId)
        : await getAccessibleMOUById(id, "");

      if (!mou) {
        return new Response(
          JSON.stringify({ message: "MOU not found or access denied" }),
          { status: 404 },
        );
      }

      const parties = await getPartiesByMOU(id);
      const auditLogs = await getAuditTrailForRecord(id, "mou");
      const normalizedParties = parties.map((party) => ({
        ...party,
        verification_status: String(party.verification_status || "unverified"),
      }));

      const contact = user?.email ? await getContactByEmail(user.email) : null;
      const currentUserPartyId = contact?.party_id ?? null;

      // Derive binding clause info and readiness state
      const bindingFields = Object.entries(mou.binding_metadata || {})
        .filter(([, required]) => required === true)
        .map(([field]) => field);

      const totalBindingClauses = bindingFields.length;

      const signedParties = (mou.signed_state?.parties ?? []) as Array<{
        party_id?: string | number;
        clause?: string;
      }>;

      const signaturesByParty = new Map<string, Set<string>>();
      for (const signature of signedParties) {
        const partyKey = String(signature.party_id ?? "");
        const clauseName = String(signature.clause ?? "");
        const set = signaturesByParty.get(partyKey) ?? new Set<string>();
        if (clauseName) set.add(clauseName);
        signaturesByParty.set(partyKey, set);
      }

      const pending_parties = normalizedParties.map((party) => {
        const clauseSet = signaturesByParty.get(String(party.party_id)) ??
          new Set<string>();
        const missing_clauses = bindingFields.filter((clause) =>
          !clauseSet.has(clause)
        );
        return {
          party_id: party.party_id,
          name: party.name,
          role: party.role,
          missing_clauses,
        };
      }).filter((p) => p.missing_clauses.length > 0);

      const ready_to_finalize = bindingFields.length === 0 ||
        pending_parties.length === 0;

      const invites = await findInvitesByMou(id);
      const latestPayment = await getLatestPaymentForMou(id);

      return new Response(
        JSON.stringify({
          mou,
          parties: normalizedParties,
          audit_logs: auditLogs,
          current_user_party_id: currentUserPartyId,
          binding_fields: bindingFields,
          total_binding_clauses: totalBindingClauses,
          pending_parties,
          ready_to_finalize,
          pending_invites: invites,
          latest_payment: latestPayment,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      return new Response(
        JSON.stringify({
          message: err instanceof Error ? err.message : "Failed to refresh mou",
        }),
        { status: 500 },
      );
    }
  },
};
