/**
 * MouRegistry Deployment Script
 *
 * Run with:
 *   deno run -A contracts/deploy.ts
 *
 * Prerequisites:
 *   - RELAYER_PRIVATE_KEY set in .env (your Metamask wallet private key)
 *   - POLYGON_RPC_URL set in .env (defaults to Polygon Amoy Testnet)
 *   - Wallet must have test POL (get from https://faucet.polygon.technology)
 *
 * After deployment:
 *   - Copy the printed contract address
 *   - Set MOU_REGISTRY_ADDRESS=<that address> in your .env
 */

import { ethers } from "npm:ethers@6.11.1";
import "jsr:@std/dotenv@^0.208.0/load";

// Load the compiled contract artifact
const artifact = JSON.parse(
  await Deno.readTextFile(new URL("./MouRegistry.json", import.meta.url)),
);

const { abi: ABI, bytecode: BYTECODE } = artifact;

async function main() {
  const privateKey = Deno.env.get("RELAYER_PRIVATE_KEY");
  const rpcUrl = Deno.env.get("POLYGON_RPC_URL") ||
    "https://rpc-amoy.polygon.technology";

  if (
    !privateKey ||
    privateKey ===
      "0x0000000000000000000000000000000000000000000000000000000000000001"
  ) {
    console.error("❌ Missing or placeholder RELAYER_PRIVATE_KEY in .env");
    console.error(
      "   Set it to your Metamask wallet private key (testnet only).",
    );
    Deno.exit(1);
  }

  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const wallet = new ethers.Wallet(privateKey, provider);

  console.log("\n🚀 MouRegistry Deployment — Polygon Amoy Testnet");
  console.log("══════════════════════════════════════════════");
  console.log(`   RPC:      ${rpcUrl}`);
  console.log(`   Account:  ${wallet.address}`);

  // Check balance
  const balance = await provider.getBalance(wallet.address);
  const balanceInPol = ethers.formatEther(balance);
  console.log(`   Balance:  ${balanceInPol} POL`);

  if (parseFloat(balanceInPol) < 0.01) {
    console.error("\n❌ Insufficient balance. Get free test POL at:");
    console.error("   https://faucet.polygon.technology");
    Deno.exit(1);
  }

  console.log("\n📦 Deploying MouRegistry contract...");

  try {
    const factory = new ethers.ContractFactory(ABI, BYTECODE, wallet);
    const contract = await factory.deploy();

    console.log(`   Deployment TX: ${contract.deploymentTransaction()?.hash}`);
    console.log("   ⏳ Waiting for block confirmation...");

    await contract.waitForDeployment();

    const contractAddress = await contract.getAddress();

    console.log("\n✅ CONTRACT DEPLOYED SUCCESSFULLY!");
    console.log("══════════════════════════════════════════════");
    console.log(`   Contract Address: ${contractAddress}`);
    console.log(`   Deployer (Owner): ${wallet.address}`);
    console.log("\n📋 NEXT STEP — Add this to your .env file:");
    console.log(`   MOU_REGISTRY_ADDRESS=${contractAddress}`);
    console.log(`   RELAYER_PRIVATE_KEY=${privateKey}`);
    console.log("\n🔍 Verify on Polygonscan:");
    console.log(`   https://amoy.polygonscan.com/address/${contractAddress}`);
  } catch (error) {
    console.error("\n❌ Deployment failed:", error);
    Deno.exit(1);
  }
}

if (import.meta.main) {
  main();
}
