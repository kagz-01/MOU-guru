// backend/engine/orchestrator.ts

import { runRiskAssessor } from "./agents/risk_assessor.ts";
import { runDrafter } from "./agents/drafter.ts";

/**
 * The MOU-Guru Autonomous Engine (MOU-GAE) Orchestrator.
 *
 * This is the central brain that decides when and how the agents operate.
 * In a production environment, this would be hooked up to a cron job
 * (e.g., Deno.cron) or a webhook queue.
 */
export async function runEngineCycle() {
  console.log("=====================================================");
  console.log("🚀 [MOU-GAE] Waking up autonomous operatives...");
  console.log("=====================================================");

  const startTime = performance.now();

  try {
    // 1. Run the Risk Assessor to check for missed obligations
    await runRiskAssessor();

    // 2. Run the Drafter to prepare renewals for expiring MOUs
    await runDrafter();

    console.log("✅ [MOU-GAE] All agent tasks completed successfully.");
  } catch (error) {
    console.error("❌ [MOU-GAE] Engine encountered an error:", error);
  } finally {
    const endTime = performance.now();
    console.log(
      `⏱️  [MOU-GAE] Cycle finished in ${Math.round(endTime - startTime)}ms.`,
    );
    console.log("=====================================================\n");
  }
}

// If run directly from the command line, execute one cycle immediately.
if (import.meta.main) {
  runEngineCycle()
    .then(() => Deno.exit(0))
    .catch(() => Deno.exit(1));
}
