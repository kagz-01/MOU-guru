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
import { createLogger } from "../../utils/logger.ts";

const log = createLogger("Blockchain");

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
 * @param mouId     The UUID of the MOU in the database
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
    privateKey.includes("your_server_wallet_private_key") ||
    privateKey ===
      "0x0000000000000000000000000000000000000000000000000000000000000001";
  const isPlaceholderAddr = !contractAddress ||
    contractAddress.includes("deployed_contract_address") ||
    contractAddress === "0x0000000000000000000000000000000000000000";

  if (isPlaceholderKey || isPlaceholderAddr) {
    log.info(`SIMULATION MODE`);
    log.info(`  MOU ID  : ${mouId}`);
    log.info(`  Hash    : ${sha256Hash.slice(0, 16)}...`);
    log.info(`  Reason  : RELAYER_PRIVATE_KEY or MOU_REGISTRY_ADDRESS not set`);
    log.info(`  Action  : Run 'deno run -A contracts/deploy.ts' to activate.`);

    await new Promise((r) => setTimeout(r, 1500));
    const mockTx = "0x" +
      Array.from(
        { length: 64 },
        () => Math.floor(Math.random() * 16).toString(16),
      ).join("");
    log.info(`Simulated TX: ${mockTx}`);
    return mockTx;
  }

  // ── Live Mode ────────────────────────────────────────────────────
  log.info(`Submitting to Polygon Amoy Testnet...`);
  log.info(`  MOU ID  : ${mouId}`);
  log.info(`  Hash    : ${sha256Hash.slice(0, 16)}...`);
  log.info(`  Contract: ${contractAddress}`);

  try {
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = new ethers.Wallet(privateKey, provider);
    const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, wallet);

    const tx = await contract.anchorMOU(mouId, sha256Hash);
    log.info(`  TX Submitted: ${tx.hash}`);
    log.info(`  Waiting for confirmation...`);

    await tx.wait(1); // Wait for 1 block confirmation

    log.info(`Confirmed on-chain: ${tx.hash}`);
    log.info(`  View: https://amoy.polygonscan.com/tx/${tx.hash}`);

    return tx.hash;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);

    // Graceful degrade — if the MOU was already anchored, return the revert message as info
    if (msg.includes("MOU already anchored")) {
      log.warn(
        `MOU ${mouId} already anchored on-chain. Returning existing hash.`,
      );
      return `ALREADY_ANCHORED:${mouId}`;
    }

    log.error("Transaction failed:", msg);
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
