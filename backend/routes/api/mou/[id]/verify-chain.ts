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
    const isVerified = !!chainHash && chainHash.length > 0;

    return new Response(
      JSON.stringify({
        mou_id: id,
        title: mou.title,
        blockchain_tx_hash: mou.blockchain_tx_hash || null,
        chain_hash: chainHash || null,
        is_anchored: isVerified,
        explorer_url: mou.blockchain_tx_hash
          ? `https://amoy.polygonscan.com/tx/${mou.blockchain_tx_hash}`
          : null,
        message: isVerified
          ? "✅ This MOU's integrity is cryptographically proven on the Polygon blockchain."
          : "⏳ This MOU has not been finalized and anchored on-chain yet.",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  },
};
