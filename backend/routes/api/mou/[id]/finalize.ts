// routes/api/mou/[id]/finalize.ts
import { Handlers } from "$fresh/server.ts";
import {
  finalizeMOU,
  getAccessibleMOUById,
  type MOUSignedState,
  updateMOU,
} from "../../../../../database/models/mou.ts";
import {
  createImmutableAuditHash,
  getAuditTrailForRecord,
} from "../../../../../database/models/audit_log.ts";
import { getPartiesByMOU } from "../../../../../database/models/mou_parties.ts";
import { getContactByEmail } from "../../../../../database/models/contact.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { submitMouHashToBlockchain } from "../../../../services/blockchain.ts";
import { checkMouPaymentStatus } from "../../../../../database/models/mpesa_payment.ts";
import { getStampByMou } from "../../../../../database/models/stamp.ts";

type PartyRow = {
  party_id?: number | string;
  name?: string;
  verification_status?: string;
  approval_role?: string;
  approval_status?: string;
  role?: string;
};

export const handler: Handlers = {
  async POST(req, ctx) {
    try {
      const { id } = ctx.params;
      const mouId = id;

      // 1. Authenticate user
      const cookies = req.headers.get("cookie");
      const tokenMatch = cookies?.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      if (!token) {
        return new Response(JSON.stringify({ message: "Unauthorized" }), {
          status: 401,
        });
      }

      const user = await verifyJWT(token) as unknown as {
        user_id: number;
        role: string;
        tenant_id?: string;
      };
      if (!user) {
        return new Response(JSON.stringify({ message: "Invalid session" }), {
          status: 401,
        });
      }

      if (!user.user_id) {
        return new Response(
          JSON.stringify({ message: "Guests cannot finalize agreements" }),
          { status: 403 },
        );
      }

      // 2. Fetch current MOU with participant-aware access
      if (!user.tenant_id) {
        return new Response(
          JSON.stringify({ message: "Tenant context required" }),
          {
            status: 403,
          },
        );
      }

      const mou = await getAccessibleMOUById(mouId, user.tenant_id);
      if (!mou) {
        return new Response(
          JSON.stringify({ message: "MOU not found or access denied" }),
          {
            status: 404,
          },
        );
      }

      // Prevent double-finalization and return existing sealed state (idempotent)
      if (mou.is_finalized) {
        return new Response(
          JSON.stringify({
            message: "MOU already finalized",
            status: "Active",
            signed_state: mou.signed_state ?? null,
            pqc_hash: mou.pqc_hash ?? null,
            blockchain_tx_hash: mou.blockchain_tx_hash ?? null,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      // Only allow finalization from "Pending Approval" status
      if (mou.status !== "Pending Approval") {
        return new Response(
          JSON.stringify({
            message: `Cannot finalize MOU with status "${mou.status}". MOU must be in "Pending Approval" status.`,
          }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      // Validate status transition is allowed (Pending Approval → Active)
      const VALID_TRANSITIONS: Record<string, string[]> = {
        "Draft": ["Pending Approval"],
        "Pending Approval": ["Active", "Draft"],
        "Active": ["Terminated", "Expired", "Renewed"],
        "Expired": ["Renewed", "Terminated"],
        "Terminated": [],
        "Renewed": [],
      };
      const allowedTransitions = VALID_TRANSITIONS[mou.status] ?? [];
      if (!allowedTransitions.includes("Active")) {
        return new Response(
          JSON.stringify({
            message: `Status transition from "${mou.status}" to "Active" is not allowed`,
          }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      // Authorization: require the user to be part of the tenant or an assigned party
      const contact = user?.user_id
        ? await getContactByEmail(
          (user as unknown as { email?: string }).email ?? "",
        )
        : null;
      const userPartyId = contact?.party_id ?? null;
      const isTenantAdmin = Boolean(
        user.tenant_id && user.tenant_id === mou.tenant_id,
      );
      const parties = await getPartiesByMOU(mouId);
      const normalizedParties = parties.map((party) => ({
        ...party,
        verification_status: String(party.verification_status || "unverified"),
      }));
      const isAssignedParty = normalizedParties.some((p) =>
        String(p.party_id) === String(userPartyId)
      );

      if (!isTenantAdmin && !isAssignedParty) {
        return new Response(
          JSON.stringify({
            message: "User not authorized to finalize this MOU",
          }),
          { status: 403 },
        );
      }

      const body = await req.json().catch(() => ({}));

      const payload = {
        mou_id: mou.mou_id,
        reference_no: mou.reference_no,
        title: mou.title,
        description: mou.description,
        start_date: mou.start_date.toISOString(),
        end_date: mou.end_date.toISOString(),
        governing_law: mou.governing_law,
        confidentiality_level: mou.confidentiality_level,
        termination_clause: mou.termination_clause,
        binding_metadata: mou.binding_metadata || {},
      };

      const currentState = mou.signed_state as MOUSignedState | undefined;
      type SignatureEntry = {
        party_id?: string;
        party?: { party_id?: string; name?: string; role?: string };
        name?: string;
        role?: string;
        signer?: string;
        signer_name?: string;
        clause?: string;
        field?: string;
      };

      const incomingSignatures =
        (body?.signed_state?.signatories ?? []) as SignatureEntry[];
      const signatureMap = new Map<string, MOUSignedState["parties"][number]>();

      const makeSignatureKey = (partyId: string, clause?: string) =>
        `${partyId}:${clause ?? ""}`;

      for (const partySignature of currentState?.parties ?? []) {
        signatureMap.set(
          makeSignatureKey(
            String(partySignature.party_id),
            partySignature.clause,
          ),
          partySignature,
        );
      }

      for (const entry of incomingSignatures) {
        const partyId = String(entry.party_id || entry.party?.party_id || "");
        if (!partyId) continue;
        const clause = String(entry.clause || entry.field || "");

        const existingMeta = signatureMap.get(makeSignatureKey(partyId, clause))
          ?.signature_metadata;
        const incomingMeta =
          (entry as Record<string, unknown>).signature_metadata;

        signatureMap.set(
          makeSignatureKey(partyId, clause),
          {
            party_id: partyId,
            name: String(entry.party?.name || entry.name || "Unknown"),
            role: String(entry.party?.role || entry.role || "Participant"),
            signer_name: String(entry.signer || entry.signer_name || "Unknown"),
            signed_at: new Date().toISOString(),
            status: "Signed",
            clause,
            signature_metadata: (incomingMeta || existingMeta ||
              { source: "finalize" }) as Record<string, unknown>,
          },
        );
      }

      const signedPartyList = Array.from(signatureMap.values());

      const requiredBindingClauses = Object.entries(mou.binding_metadata || {})
        .filter(([, required]) => required === true)
        .map(([clause]) => clause);

      const signaturesByParty = new Map<string, Set<string>>();
      for (const signature of signedPartyList) {
        const partyKey = String(signature.party_id);
        const clauseName = String(signature.clause || "");
        const clauses = signaturesByParty.get(partyKey) ?? new Set<string>();
        if (clauseName) clauses.add(clauseName);
        signaturesByParty.set(partyKey, clauses);
      }

      const missingSignatures = Array.from(signaturesByParty.entries()).map(
        ([partyId, clauseSet]) => {
          const missingClauses = requiredBindingClauses.filter((clause) =>
            !clauseSet.has(clause)
          );
          const party = normalizedParties.find((p) =>
            String(p.party_id) === String(partyId)
          );
          return {
            party_id: party?.party_id ?? partyId,
            name: party?.name ?? String(partyId),
            role: party?.role ?? "Participant",
            missing_clauses: missingClauses,
          };
        },
      ).filter((entry) => entry.missing_clauses.length > 0);

      // Enforce pay-per-document payment if tenant billing requires it.
      try {
        const paymentStatus = await checkMouPaymentStatus(
          mouId,
          user.tenant_id,
        );
        if (paymentStatus.requiresPayment && !paymentStatus.isPaid) {
          return new Response(
            JSON.stringify({
              message: "Payment is required before finalizing this MOU.",
              payment_required: true,
              requires_payment: paymentStatus.requiresPayment,
            }),
            {
              status: 402,
              headers: { "Content-Type": "application/json" },
            },
          );
        }
      } catch (payError) {
        console.warn("Payment gate check failed:", payError);
      }

      // Enforce stamp requirement if configured on MOU
      try {
        const stampStatus = mou.stamp_status as string | undefined;
        if (stampStatus === "required") {
          const stamp = await getStampByMou(mouId);
          if (!stamp || stamp.stamp_status !== "verified") {
            return new Response(
              JSON.stringify({
                message:
                  "E-stamp verification is required before finalizing this MOU.",
                stamp_required: true,
                stamp_status: stamp?.stamp_status || "pending",
              }),
              {
                status: 402,
                headers: { "Content-Type": "application/json" },
              },
            );
          }
        }
      } catch (stampError) {
        console.warn("Stamp gate check failed:", stampError);
      }

      // Optional enforcement: ensure the parties participating in this finalized
      // signature set are verified before the MOU can be sealed.
      try {
        const signingPartyIds = new Set(
          signedPartyList.map((signature) => String(signature.party_id)),
        );
        const unverified = normalizedParties.filter((p) => {
          const partyKey = String(p.party_id);
          if (!signingPartyIds.has(partyKey)) return false;
          const status = (p as PartyRow)?.verification_status;
          return status && status !== "verified";
        }).map((p) => ({
          party_id: p.party_id,
          name: p.name,
          verification_status: (p as PartyRow).verification_status,
        }));
        if (unverified.length > 0) {
          return new Response(
            JSON.stringify({
              message:
                "Cannot finalize while signatory parties remain unverified",
              unverified,
            }),
            { status: 400 },
          );
        }
      } catch (_e) {
        // ignore if verification_status not present on rows
      }

      // Institutional approval gating: require Approver/Reviewer parties to approve before finalize.
      try {
        const pendingApprovals = normalizedParties.filter((p) => {
          const approvalRole = (p as PartyRow)?.approval_role;
          const approvalStatus = (p as PartyRow)?.approval_status;
          return approvalRole &&
            ["Approver", "Reviewer"].includes(approvalRole) &&
            approvalStatus !== "Approved";
        }).map((p) => ({
          party_id: p.party_id,
          name: p.name,
          approval_role: (p as PartyRow)?.approval_role,
          approval_status: (p as PartyRow)?.approval_status || "Pending",
        }));

        if (pendingApprovals.length > 0) {
          return new Response(
            JSON.stringify({
              message:
                "Cannot finalize until all institutional approvers and reviewers have approved.",
              pending_approvals: pendingApprovals,
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json" },
            },
          );
        }
      } catch (_e) {
        // ignore if approval fields not available on rows
      }

      if (missingSignatures.length > 0) {
        return new Response(
          JSON.stringify({
            message:
              "Cannot finalize before all designated parties sign every binding clause.",
            pending_parties: missingSignatures,
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      const signedState: MOUSignedState = {
        ...currentState,
        parties: signedPartyList,
        finalized_by: String(user.user_id),
        finalized_at: new Date().toISOString(),
        binding_metadata: mou.binding_metadata || {},
      };

      const partySignatureAudit = signedPartyList.map((signature) => ({
        party_id: signature.party_id,
        party_name: signature.name,
        party_role: signature.role,
        signer_name: signature.signer_name,
        clause: signature.clause ?? null,
        signed_at: signature.signed_at,
        status: signature.status,
        signature_metadata: signature.signature_metadata ?? null,
      }));

      // 4. Generate the post-quantum cryptographic audit hash and log it
      const payloadHash = await createImmutableAuditHash(
        "mous",
        String(user.user_id),
        { ...payload, signatures: signedPartyList },
        "mou",
        mou.mou_id,
      );

      // Phase 7: Blockchain Proof of Existence
      let blockchainTxHash: string | undefined;
      try {
        blockchainTxHash = await submitMouHashToBlockchain(
          mou.mou_id,
          payloadHash,
        );
      } catch (err) {
        console.warn("[Finalize] Blockchain submission skipped/failed:", err);
      }

      // 5. Persist the finalized MOU state and blockchain proof
      await finalizeMOU(mouId, payloadHash, signedState);
      const updatePayload: Parameters<typeof updateMOU>[1] = {
        status: "Active",
      };
      if (
        blockchainTxHash && !blockchainTxHash.startsWith("ALREADY_ANCHORED:")
      ) {
        updatePayload.blockchain_tx_hash = blockchainTxHash;
      }
      await updateMOU(mouId, updatePayload);

      // 6. Fetch the newly created audit log entry
      const trail = await getAuditTrailForRecord(mou.mou_id, "mou");
      const finalEntry = trail.find((
        t: { action: string; payload_hash?: string | null },
      ) => t.action === "FINALIZE" && t.payload_hash === payloadHash);

      return new Response(
        JSON.stringify({
          message: "Protocol Cryptographically Sealed & Finalized",
          status: "Active",
          pqc_hash: payloadHash,
          blockchain_tx_hash: blockchainTxHash,
          signed_state: signedState,
          audit_entry: finalEntry,
          party_signature_audit: partySignatureAudit,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    } catch (error) {
      console.error("Error sealing MOU:", error);
      return new Response(
        JSON.stringify({
          message: error instanceof Error
            ? error.message
            : "Internal server error",
        }),
        { status: 500 },
      );
    }
  },
};
