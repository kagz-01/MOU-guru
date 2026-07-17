// backend/engine/orchestrator.ts

import { Agent } from "./agents/base.ts";
import { RiskAssessorAgent } from "./agents/risk_assessor.ts";
import { DrafterAgent } from "./agents/drafter.ts";
import { ObligationMinerAgent } from "./agents/obligation_miner.ts";
import { StrategicAdvisorAgent } from "./agents/strategic_advisor.ts";

/**
 * The MOU-Guru Autonomous Engine (MOU-GAE) Orchestrator.
 *
 * This is the central brain that decides when and how the agents operate.
 */
export async function runEngineCycle() {
  console.log("=====================================================");
  console.log("🚀 [MOU-GAE] Waking up autonomous operatives...");
  console.log("=====================================================");

  const startTime = performance.now();

  // Register all active agents
  const agents: Agent[] = [
    new RiskAssessorAgent(),
    new DrafterAgent(),
    new ObligationMinerAgent(),
    new StrategicAdvisorAgent(),
  ];

  try {
    // Execute all agents sequentially (or could be Promise.all for parallel)
    for (const agent of agents) {
      try {
        await agent.execute();
      } catch (agentError) {
        console.error(
          `❌ [MOU-GAE] Agent ${agent.name} encountered an error:`,
          agentError,
        );
        // Continue with other agents even if one fails
      }
    }

    console.log("✅ [MOU-GAE] All agent tasks completed successfully.");
  } catch (error) {
    console.error("❌ [MOU-GAE] Engine encountered a fatal error:", error);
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
