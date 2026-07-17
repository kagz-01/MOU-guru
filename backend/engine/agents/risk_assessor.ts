// backend/engine/agents/risk_assessor.ts

import {
  createNotification,
  getMissedObligations,
  logDisputeSimulation,
} from "../tools/db_tools.ts";
import { askGeminiJSON } from "../llm.ts";
import { queryObject } from "../../../database/connection.ts";

import { Agent } from "./base.ts";

import { getLegalContextForJurisdiction } from "../tools/legal_context.ts";

const SYSTEM_USER_ID = "00000000-0000-0000-0000-000000000000"; // Represents the Autonomous Engine

type SimulationResult = {
  scenario_title: string;
  scenario_description: string;
  ai_analysis: string;
  legal_risk_level: "low" | "medium" | "high" | "critical";
  recommended_remedies: string;
  estimated_impact_financial: number;
  cited_law?: string;
};

export class RiskAssessorAgent implements Agent {
  name = "RiskAssessor";

  async execute(): Promise<void> {
    console.log(`🤖 [${this.name}] Starting scan for missed obligations...`);

    const missedObligations = await getMissedObligations();
    if (missedObligations.length === 0) {
      console.log(`🤖 [${this.name}] No unsimulated missed obligations found.`);
      return;
    }

    console.log(
      `🤖 [${this.name}] Found ${missedObligations.length} obligations to simulate.`,
    );

    for (const obs of missedObligations) {
      const legalContext = await getLegalContextForJurisdiction(
        obs.governing_law,
        `${obs.title} ${obs.description}`,
      );

      const prompt = `
You are the autonomous Legal Risk Assessor for MOU-Guru.
An obligation has been marked as "${obs.status}". 

Obligation Title: ${obs.title}
Description: ${obs.description}
Due Date: ${obs.due_date}

Run a dispute simulation based on the specific legal context provided below.
${legalContext}

Provide a risk assessment using this JSON structure:
{
  "scenario_title": "Short title (e.g. Breach of Confidentiality - [Obligation ID: ${obs.obligation_id}])",
  "scenario_description": "What is the worst-case scenario if this is ignored?",
  "ai_analysis": "Detailed legal reasoning. You MUST cite the specific laws/articles provided in the context.",
  "legal_risk_level": "low" | "medium" | "high" | "critical",
  "recommended_remedies": "What should the department lead do today? (e.g. Issue a cure notice)",
  "estimated_impact_financial": 10000,
  "cited_law": "Name of the specific Article or Section cited"
}
    `;

      const fallback: SimulationResult = {
        scenario_title:
          `Missed Obligation - [Obligation ID: ${obs.obligation_id}]`,
        scenario_description: "The party failed to meet the deadline.",
        ai_analysis: "Potential breach of contract terms.",
        legal_risk_level: "medium",
        recommended_remedies: "Review contract and contact party.",
        estimated_impact_financial: 0,
      };

      const result = await askGeminiJSON<SimulationResult>(prompt, fallback);

      // Ensure the ID is in the title so we don't simulate it again (per our SQL query)
      if (!result.scenario_title.includes(obs.obligation_id)) {
        result.scenario_title += ` - [Obligation ID: ${obs.obligation_id}]`;
      }

      await logDisputeSimulation(
        obs.mou_id,
        SYSTEM_USER_ID,
        result.scenario_title,
        result.scenario_description,
        result.ai_analysis,
        result.legal_risk_level,
        result.recommended_remedies,
        result.estimated_impact_financial,
      );

      console.log(
        `🤖 [RiskAssessor] Logged simulation for Obligation ${obs.obligation_id}`,
      );

      // Find the admins of this tenant to notify them
      const admins = await queryObject<{ user_id: string }>(
        `SELECT user_id FROM app_users WHERE tenant_id = $1 AND role IN ('admin', 'superadmin')`,
        [obs.tenant_id],
      );

      for (const admin of admins) {
        await createNotification(
          admin.user_id,
          "⚠️ AI Risk Simulation Complete",
          `A missed obligation ("${obs.title}") generated a ${result.legal_risk_level.toUpperCase()} risk simulation. Financial impact est: Ksh ${result.estimated_impact_financial.toLocaleString()}.`,
          result.legal_risk_level === "critical" ||
            result.legal_risk_level === "high"
            ? "critical"
            : "warning",
          "mou",
          obs.mou_id,
        );
      }
    }
  }
}
