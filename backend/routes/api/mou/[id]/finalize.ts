// routes/api/mou/[id]/finalize.ts
import { Handlers } from "$fresh/server.ts";
import {
  finalizeMOU,
  getMOUById,
  updateMOU,
} from "../../../../../database/models/mou.ts";
import {
  createImmutableAuditHash,
  getAuditTrailForRecord,
} from "../../../../../database/models/audit_log.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { submitMouHashToBlockchain } from "../../../../services/blockchain.ts";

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

      // 2. Fetch current MOU
      const mou = await getMOUById(mouId);
      if (!mou) {
        return new Response(JSON.stringify({ message: "MOU not found" }), {
          status: 404,
        });
      }

      // 3. Compile the exact payload for the cryptographic hash
      const payload = {
        mou_id: mou.mou_id,
        reference_no: mou.reference_no,
        title: mou.title,
        description: mou.description,
        start_date: mou.start_date.toISOString(),
        end_date: mou.end_date.toISOString(),
        governing_law: mou.governing_law,
        confidentiality_level: mou.confidentiality_level,
        ip_terms: mou.ip_terms,
        renewal_terms: mou.renewal_terms,
        termination_clause: mou.termination_clause,
        binding_metadata: mou.binding_metadata || {},
      };

      const signedState = {
        finalized_by: String(user.user_id),
        finalized_at: new Date().toISOString(),
        signatories: (mou.signed_state as Record<string, unknown> | undefined)?.signatories ?? [],
        binding_metadata: mou.binding_metadata || {},
      };

      // 4. Generate the post-quantum cryptographic audit hash and log it
      const payloadHash = await createImmutableAuditHash(
        "mous",
        String(user.user_id),
        payload,
        "mou",
        mou.mou_id,
      );

      // Phase 7: Blockchain Proof of Existence
      const blockchainTxHash = await submitMouHashToBlockchain(
        mou.mou_id,
        payloadHash,
      );

      // 5. Persist the finalized MOU state and blockchain proof
      await finalizeMOU(mouId, payloadHash, signedState);
      const updatePayload: Parameters<typeof updateMOU>[1] = {
        status: "Active",
      };
      if (!blockchainTxHash.startsWith("ALREADY_ANCHORED:")) {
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
