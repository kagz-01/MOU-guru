import { ethers } from "npm:ethers@6.11.1";

const ABI = [
  "function anchorMOU(string calldata mouId, string calldata sha256Hash) external",
  "event MOUAnchored(string mouId, string sha256Hash, uint256 timestamp)"
];

/**
 * Submits the MOU's cryptographic hash to the Polygon public network
 * to provide an immutable Proof of Existence.
 * 
 * @param mouId The unique ID of the MOU
 * @param sha256Hash The hash of the final JSON payload
 * @returns The blockchain transaction hash
 */
export async function submitMouHashToBlockchain(mouId: string, sha256Hash: string): Promise<string> {
  const rpcUrl = Deno.env.get("POLYGON_RPC_URL") || "https://rpc-amoy.polygon.technology";
  const privateKey = Deno.env.get("RELAYER_PRIVATE_KEY");
  const contractAddress = Deno.env.get("MOU_REGISTRY_ADDRESS");

  // In development/demonstration mode without a real wallet/contract,
  // we simulate the blockchain transaction delay and return a mock TX hash.
  if (!privateKey || !contractAddress) {
    console.log(`[Blockchain Service] ⚠️ Missing configuration (RELAYER_PRIVATE_KEY or MOU_REGISTRY_ADDRESS).`);
    console.log(`[Blockchain Service] Simulating Polygon transaction for MOU ${mouId}...`);
    
    // Simulate network delay (2.5 seconds)
    await new Promise(resolve => setTimeout(resolve, 2500));
    
    // Generate a mock Ethereum-style tx hash
    const mockTxHash = "0x" + Array.from({length: 64}, () => Math.floor(Math.random()*16).toString(16)).join('');
    console.log(`[Blockchain Service] ✅ Simulated tx successful: ${mockTxHash}`);
    
    return mockTxHash;
  }

  try {
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = new ethers.Wallet(privateKey, provider);
    const contract = new ethers.Contract(contractAddress, ABI, wallet);

    console.log(`[Blockchain Service] Submitting transaction to Polygon Amoy...`);
    const tx = await contract.anchorMOU(mouId.toString(), sha256Hash);
    
    console.log(`[Blockchain Service] Waiting for confirmation on TX: ${tx.hash}`);
    await tx.wait(); // Wait for 1 confirmation
    
    console.log(`[Blockchain Service] ✅ Transaction confirmed: ${tx.hash}`);
    return tx.hash;

  } catch (error) {
    console.error("[Blockchain Service] Failed to anchor MOU:", error);
    throw new Error("Blockchain anchoring failed");
  }
}
