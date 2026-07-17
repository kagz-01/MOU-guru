// routes/api/mou/[id]/verify-chain.ts
// Public-ish endpoint — verifies MOU existence directly from the smart contract.
import { Handlers } from "$fresh/server.ts";
import { getMOUById } from "../../../../../database/models/mou.ts";
import { verifyMouOnChain } from "../../../../services/blockchain.ts";

export const handler: Handlers = {
  async GET(_req, ctx) {
    const { id } = ctx.params;

    const mou = await getMOUById(id);
    if (!mou) {
      return new Response(JSON.stringify({ error: "MOU not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    const chainHash = await verifyMouOnChain(id);
    const isAnchored = !!chainHash && chainHash.length > 0;
    const isHashMatched = isAnchored && !!mou.pqc_hash &&
      chainHash === mou.pqc_hash;

    return new Response(
      JSON.stringify({
        mou_id: id,
        title: mou.title,
        stored_pqc_hash: mou.pqc_hash || null,
        blockchain_tx_hash: mou.blockchain_tx_hash || null,
        chain_hash: chainHash || null,
        is_anchored: isAnchored,
        is_hash_matched: isHashMatched,
        explorer_url: mou.blockchain_tx_hash
          ? `https://amoy.polygonscan.com/tx/${mou.blockchain_tx_hash}`
          : null,
        message: isHashMatched
          ? "✅ This MOU's integrity is cryptographically proven on the Polygon blockchain and matches the platform's local audit seal."
          : isAnchored
          ? "⚠️ The MOU is anchored on-chain, but the stored chain hash does not match the local PQC seal."
          : "⏳ This MOU has not been finalized and anchored on-chain yet.",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  },
};
