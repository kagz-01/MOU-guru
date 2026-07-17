// backend/engine/agents/base.ts

export interface Agent {
  /**
   * The unique identifier for the agent (e.g., "RiskAssessor")
   */
  name: string;

  /**
   * The core execution logic of the agent.
   * Runs exactly once per orchestrator cycle.
   */
  execute(): Promise<void>;
}
