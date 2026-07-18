// db/models/dispute.ts
// Phase 3: Dispute Simulation & What-If Analysis
import { getConnection } from "../connection.ts";

export type DisputeSimulation = {
  simulation_id: string; // UUID
  mou_id: string; // UUID
  created_by: string; // UUID
  scenario_title: string;
  scenario_description: string;
  breach_party_id?: string; // UUID
  breach_scenario?: string;
  ai_analysis?: string;
  legal_risk_level?: "low" | "medium" | "high" | "critical";
  recommended_remedies?: string;
  estimated_impact_text?: string;
  estimated_impact_financial?: number;
  created_at: Date;
  updated_at: Date;
};

export async function createDisputeSimulation(
  simulation: Omit<
    DisputeSimulation,
    "simulation_id" | "created_at" | "updated_at"
  >,
): Promise<DisputeSimulation> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject({
      text: `
      INSERT INTO dispute_simulations (
        mou_id, created_by, scenario_title, scenario_description,
        breach_party_id, breach_scenario, ai_analysis, legal_risk_level,
        recommended_remedies, estimated_impact_text, estimated_impact_financial
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
    `,
      args: [
        simulation.mou_id,
        simulation.created_by,
        simulation.scenario_title,
        simulation.scenario_description,
        simulation.breach_party_id ?? null,
        simulation.breach_scenario ?? null,
        simulation.ai_analysis ?? null,
        simulation.legal_risk_level ?? null,
        simulation.recommended_remedies ?? null,
        simulation.estimated_impact_text ?? null,
        simulation.estimated_impact_financial ?? null,
      ],
    }) as { rows: DisputeSimulation[] };
    return result.rows[0]!;
  } finally {
    conn.release();
  }
}

export async function getDisputeSimulationsByMOU(
  mouId: string,
): Promise<DisputeSimulation[]> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject({
      text: `
      SELECT * FROM dispute_simulations
      WHERE mou_id = $1
      ORDER BY created_at DESC
    `,
      args: [mouId],
    }) as { rows: DisputeSimulation[] };
    return result.rows;
  } finally {
    conn.release();
  }
}

export async function getDisputeSimulationById(
  simulationId: string,
): Promise<DisputeSimulation | null> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject({
      text: `
      SELECT * FROM dispute_simulations
      WHERE simulation_id = $1
    `,
      args: [simulationId],
    }) as { rows: DisputeSimulation[] };
    return result.rows[0] || null;
  } finally {
    conn.release();
  }
}

export async function updateDisputeSimulation(
  simulationId: string,
  updates: Partial<
    Omit<
      DisputeSimulation,
      "simulation_id" | "created_at" | "mou_id" | "created_by"
    >
  >,
): Promise<DisputeSimulation> {
  const conn = await getConnection();
  try {
    const updateFields: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    const updateableFields = [
      "scenario_title",
      "scenario_description",
      "breach_party_id",
      "breach_scenario",
      "ai_analysis",
      "legal_risk_level",
      "recommended_remedies",
      "estimated_impact_text",
      "estimated_impact_financial",
    ];

    for (const field of updateableFields) {
      if (field in updates) {
        updateFields.push(`${field} = $${paramIndex++}`);
        params.push(updates[field as keyof typeof updates]);
      }
    }

    params.push(simulationId);
    const sql = `
      UPDATE dispute_simulations
      SET ${updateFields.join(", ")}, updated_at = CURRENT_TIMESTAMP
      WHERE simulation_id = $${paramIndex}
      RETURNING *
    `;

    const result = await conn.queryObject({ text: sql, args: params }) as { rows: DisputeSimulation[] };
    return result.rows[0]!;
  } finally {
    conn.release();
  }
}

export async function getHighRiskSimulations(): Promise<DisputeSimulation[]> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject({
      text: `
      SELECT * FROM dispute_simulations
      WHERE legal_risk_level IN ('high', 'critical')
      ORDER BY created_at DESC
    `,
      args: [],
    }) as { rows: DisputeSimulation[] };
    return result.rows;
  } finally {
    conn.release();
  }
}

export async function deleteDisputeSimulation(
  simulationId: string,
): Promise<void> {
  const conn = await getConnection();
  try {
    await conn.query(
      `
      DELETE FROM dispute_simulations
      WHERE simulation_id = $1
    `,
    );
  } finally {
    conn.release();
  }
}
