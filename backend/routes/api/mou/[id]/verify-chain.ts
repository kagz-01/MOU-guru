// routes/api/mou/[id]/verify-chain.ts
// Verifies MOU existence directly from the smart contract.
import { Handlers } from "$fresh/server.ts";
import { getMOUById } from "../../../../../database/models/mou.ts";
import { verifyMouOnChain } from "../../../../services/blockchain.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";

function isSimulationMode(): boolean {
  const contractAddress = Deno.env.get("MOU_REGISTRY_ADDRESS");
  return !contractAddress ||
    contractAddress === "0x0000000000000000000000000000000000000000" ||
    contractAddress.includes("deployed_contract_address");
}

export const handler: Handlers = {
  async GET(req, ctx) {
    const { id } = ctx.params;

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

    const user = await verifyJWT(token) as { tenant_id: string } | null;
    if (!user?.tenant_id) {
      return new Response(JSON.stringify({ error: "Invalid session" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const mou = await getMOUById(id, user.tenant_id);
    if (!mou) {
      return new Response(JSON.stringify({ error: "MOU not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    const simulationMode = isSimulationMode();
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
        simulation_mode: simulationMode,
        explorer_url: mou.blockchain_tx_hash && !simulationMode
          ? `https://amoy.polygonscan.com/tx/${mou.blockchain_tx_hash}`
          : null,
        message: simulationMode
          ? "⚡ Running in simulation mode. Deploy the MouRegistry contract and set MOU_REGISTRY_ADDRESS to enable real on-chain verification."
          : isHashMatched
          ? "✅ This MOU's integrity is cryptographically proven on the Polygon blockchain and matches the platform's local audit seal."
          : isAnchored
          ? "⚠️ The MOU is anchored on-chain, but the stored chain hash does not match the local PQC seal."
          : "⏳ This MOU has not been finalized and anchored on-chain yet.",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  },
};
