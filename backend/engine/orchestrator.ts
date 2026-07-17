// backend/engine/orchestrator.ts

import { Agent } from "./agents/base.ts";
import { RiskAssessorAgent } from "./agents/risk_assessor.ts";
import { DrafterAgent } from "./agents/drafter.ts";
import { ObligationMinerAgent } from "./agents/obligation_miner.ts";
import { StrategicAdvisorAgent } from "./agents/strategic_advisor.ts";
import { CredibilityAssessorAgent } from "./agents/credibility_assessor.ts";
import { publishPersistedExperienceStates } from "./experience.ts";
import { createLogger } from "../../utils/logger.ts";

const log = createLogger("Orchestrator");

/**
 * The MOU-Guru Autonomous Engine (MOU-GAE) Orchestrator.
 *
 * This is the central brain that decides when and how the agents operate.
 */
export async function runEngineCycle() {
  log.info("Waking up autonomous operatives...");

  const startTime = performance.now();

  // Register all active agents
  const agents: Agent[] = [
    new RiskAssessorAgent(),
    new DrafterAgent(),
    new ObligationMinerAgent(),
    new StrategicAdvisorAgent(),
    new CredibilityAssessorAgent(),
  ];

  try {
    // Execute all agents sequentially (or could be Promise.all for parallel)
    for (const agent of agents) {
      try {
        await agent.execute();
      } catch (agentError) {
        log.error(`Agent ${agent.name} encountered an error:`, agentError);
        // Continue with other agents even if one fails
      }
    }

    await publishPersistedExperienceStates();
    log.info("All agent tasks completed successfully.");
  } catch (error) {
    log.error("Engine encountered a fatal error:", error);
  } finally {
    const endTime = performance.now();
    log.info(`Cycle finished in ${Math.round(endTime - startTime)}ms.`);
  }
}

// If run directly from the command line, execute one cycle immediately.
if (import.meta.main) {
  runEngineCycle()
    .then(() => Deno.exit(0))
    .catch(() => Deno.exit(1));
}
