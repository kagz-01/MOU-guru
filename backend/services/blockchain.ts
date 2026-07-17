/**
 * Blockchain Service — Polygon Amoy Testnet
 *
 * Submits the SHA-256 hash of a finalized MOU to the MouRegistry
 * smart contract, creating an immutable Proof of Existence on-chain.
 *
 * When MOU_REGISTRY_ADDRESS and RELAYER_PRIVATE_KEY are set, uses the
 * live testnet contract. Otherwise falls back to simulation mode so
 * development can proceed without a wallet.
 */

import { ethers } from "npm:ethers@6.11.1";

// Load the compiled contract ABI from the build artifact
const _artifact = JSON.parse(
  await Deno.readTextFile(
    new URL("../../contracts/MouRegistry.json", import.meta.url),
  ),
);
const CONTRACT_ABI = _artifact.abi;

/**
 * Submits the MOU's cryptographic hash to the Polygon Amoy testnet.
 * Provides an immutable Proof of Existence.
 *
 * @param mouId     The UUID of the MOU in CockroachDB
 * @param sha256Hash The hex hash of the finalized MOU payload
 * @returns The blockchain transaction hash (real or simulated)
 */
export async function submitMouHashToBlockchain(
  mouId: string,
  sha256Hash: string,
): Promise<string> {
  const rpcUrl = Deno.env.get("POLYGON_RPC_URL") ||
    "https://rpc-amoy.polygon.technology";
  const privateKey = Deno.env.get("RELAYER_PRIVATE_KEY");
  const contractAddress = Deno.env.get("MOU_REGISTRY_ADDRESS");

  // ── Simulation Mode ──────────────────────────────────────────────
  // Activates when no real wallet/contract is configured.
  // The system continues to work fully in development.
  const isPlaceholderKey = !privateKey ||
    privateKey ===
      "0x0000000000000000000000000000000000000000000000000000000000000001";
  const isPlaceholderAddr = !contractAddress ||
    contractAddress === "0x0000000000000000000000000000000000000000";

  if (isPlaceholderKey || isPlaceholderAddr) {
    console.log(`\n[Blockchain] ⚡ SIMULATION MODE`);
    console.log(`[Blockchain]   MOU ID  : ${mouId}`);
    console.log(`[Blockchain]   Hash    : ${sha256Hash.slice(0, 16)}...`);
    console.log(
      `[Blockchain]   Reason  : RELAYER_PRIVATE_KEY or MOU_REGISTRY_ADDRESS not set`,
    );
    console.log(
      `[Blockchain]   Action  : Run 'deno run -A contracts/deploy.ts' to activate.\n`,
    );

    await new Promise((r) => setTimeout(r, 1500));
    const mockTx = "0x" +
      Array.from(
        { length: 64 },
        () => Math.floor(Math.random() * 16).toString(16),
      ).join("");
    console.log(`[Blockchain] ✅ Simulated TX: ${mockTx}`);
    return mockTx;
  }

  // ── Live Mode ────────────────────────────────────────────────────
  console.log(`\n[Blockchain] 🔗 Submitting to Polygon Amoy Testnet...`);
  console.log(`[Blockchain]   MOU ID  : ${mouId}`);
  console.log(`[Blockchain]   Hash    : ${sha256Hash.slice(0, 16)}...`);
  console.log(`[Blockchain]   Contract: ${contractAddress}`);

  try {
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = new ethers.Wallet(privateKey, provider);
    const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, wallet);

    const tx = await contract.anchorMOU(mouId, sha256Hash);
    console.log(`[Blockchain]   TX Submitted: ${tx.hash}`);
    console.log(`[Blockchain]   ⏳ Waiting for confirmation...`);

    await tx.wait(1); // Wait for 1 block confirmation

    console.log(`[Blockchain] ✅ Confirmed on-chain: ${tx.hash}`);
    console.log(
      `[Blockchain]   View: https://amoy.polygonscan.com/tx/${tx.hash}\n`,
    );

    return tx.hash;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);

    // Graceful degrade — if the MOU was already anchored, return the revert message as info
    if (msg.includes("MOU already anchored")) {
      console.warn(
        `[Blockchain] ⚠️  MOU ${mouId} already anchored on-chain. Returning existing hash.`,
      );
      return `ALREADY_ANCHORED:${mouId}`;
    }

    console.error("[Blockchain] ❌ Transaction failed:", msg);
    throw new Error(`Blockchain anchoring failed: ${msg}`);
  }
}

/**
 * Reads an anchored MOU hash directly from the smart contract.
 * Useful for external verification without trusting our database.
 *
 * @param mouId The UUID of the MOU to look up
 * @returns The stored sha256 hash, or empty string if not anchored
 */
export async function verifyMouOnChain(mouId: string): Promise<string> {
  const rpcUrl = Deno.env.get("POLYGON_RPC_URL") ||
    "https://rpc-amoy.polygon.technology";
  const contractAddress = Deno.env.get("MOU_REGISTRY_ADDRESS");

  if (
    !contractAddress ||
    contractAddress === "0x0000000000000000000000000000000000000000"
  ) {
    return "";
  }

  try {
    // Read-only provider — no wallet needed for view functions
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const contract = new ethers.Contract(
      contractAddress,
      CONTRACT_ABI,
      provider,
    );
    const hash = await contract.mouHashes(mouId);
    return hash as string;
  } catch {
    return "";
  }
}
