import { ethers } from "npm:ethers@6.11.1";
import "jsr:@std/dotenv/load";

// Standard compiled ABI and Bytecode for MouRegistry
// In a full hardhat setup, this would be imported from artifacts/contracts/MouRegistry.json
// For this standalone script, we define the ABI and mock bytecode so the user can see the flow.
const ABI = [
  "constructor()",
  "function anchorMOU(string calldata mouId, string calldata sha256Hash) external",
  "function mouHashes(string) view returns (string)",
  "function owner() view returns (address)",
  "event MOUAnchored(string mouId, string sha256Hash, uint256 timestamp)"
];

// Note: To actually deploy this, you would compile MouRegistry.sol using solc or hardhat
// to get the real bytecode. For demonstration in this project, we are assuming
// you have the bytecode or are using this script to showcase the process.
const BYTECODE = "0x"; // Requires actual compilation to populate

async function main() {
  console.log("Starting MouRegistry Deployment to Polygon Amoy Testnet...");

  const privateKey = Deno.env.get("RELAYER_PRIVATE_KEY");
  const rpcUrl = Deno.env.get("POLYGON_RPC_URL") || "https://rpc-amoy.polygon.technology";

  if (!privateKey) {
    console.error("❌ RELAYER_PRIVATE_KEY is missing from .env");
    Deno.exit(1);
  }

  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const wallet = new ethers.Wallet(privateKey, provider);

  console.log(`Deploying from account: ${wallet.address}`);

  try {
    const balance = await provider.getBalance(wallet.address);
    console.log(`Account balance: ${ethers.formatEther(balance)} POL`);

    if (BYTECODE === "0x") {
        console.log("\n⚠️ NOTE: This script is a template.");
        console.log("To fully deploy, compile MouRegistry.sol via hardhat or solc and paste the BYTECODE here.");
        console.log("For MOU-Guru's Phase 7 integration, the backend service uses a pre-deployed mock or an active testnet contract address.");
        return;
    }

    const factory = new ethers.ContractFactory(ABI, BYTECODE, wallet);
    const contract = await factory.deploy();
    
    console.log("Waiting for deployment confirmation...");
    await contract.waitForDeployment();
    
    const targetAddress = await contract.getAddress();
    console.log(`✅ MouRegistry deployed to: ${targetAddress}`);

  } catch (error) {
    console.error("Deployment failed:", error);
  }
}

if (import.meta.main) {
  main();
}
