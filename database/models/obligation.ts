// db/models/obligation.ts
// Phase 3: Autonomous Obligation & Milestone Tracking
import { getConnection } from "../connection.ts";

export type Obligation = {
  obligation_id: string; // UUID
  mou_id: string; // UUID
  responsible_party_id: string; // UUID
  title: string;
  description: string;
  obligation_type?: string; // "payment", "delivery", "reporting", "compliance", etc.
  due_date: Date;
  due_date_type?: "fixed" | "relative" | "recurring";
  recurring_pattern?: "monthly" | "quarterly" | "annually";
  status: "Pending" | "In Progress" | "Completed" | "Overdue" | "Waived";
  completion_date?: Date;
  completion_notes?: string;
  extracted_by_ai: boolean;
  ai_confidence_score?: number; // 0.00 - 1.00
  reminder_days_before: number;
  created_at: Date;
  updated_at: Date;
};

export async function getObligationsByMOU(
  mouId: string,
): Promise<Obligation[]> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject({
      text: `
      SELECT * FROM obligations
      WHERE mou_id = $1
      ORDER BY due_date ASC
    `,
      args: [mouId],
    }) as { rows: Obligation[] };
    return result.rows;
  } finally {
    conn.release();
  }
}

export async function getObligationById(
  id: string,
): Promise<Obligation | null> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<Obligation>(
      `
      SELECT * FROM obligations
      WHERE obligation_id = $1
    `,
      [id],
    );
    return result.rows[0] || null;
  } finally {
    conn.release();
  }
}

export async function getObligationsByParty(
  _partyId: string,
): Promise<Obligation[]> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<Obligation>(
      `
      SELECT * FROM obligations
      WHERE responsible_party_id = $1
      ORDER BY due_date ASC
    `,
      [_partyId],
    );
    return result.rows;
  } finally {
    conn.release();
  }
}

export async function getOverdueObligations(): Promise<Obligation[]> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<Obligation>(
      `
      SELECT * FROM obligations
      WHERE status IN ('Pending', 'In Progress')
      AND due_date < CURRENT_DATE
      ORDER BY due_date ASC
    `,
    );
    return result.rows;
  } finally {
    conn.release();
  }
}

export async function getUpcomingObligations(
  daysAhead: number,
): Promise<Obligation[]> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<Obligation>(
      `
      SELECT * FROM obligations
      WHERE status IN ('Pending', 'In Progress')
      AND due_date BETWEEN CURRENT_DATE AND CURRENT_DATE + (INTERVAL '1 day' * $1::integer)
      ORDER BY due_date ASC
    `,
      [daysAhead],
    );
    return result.rows;
  } finally {
    conn.release();
  }
}

function normalizeDueDate(dueDate: Date | string): string {
  const parsed = dueDate instanceof Date ? dueDate : new Date(dueDate);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error("Invalid due_date provided for obligation");
  }
  return parsed.toISOString().split("T")[0];
}

function validateObligation(
  obligation: Omit<Obligation, "obligation_id" | "created_at" | "updated_at">,
  index?: number,
) {
  const label = index === undefined ? "obligation" : `obligation[${index}]`;
  if (!obligation.mou_id || !obligation.responsible_party_id) {
    throw new Error(`${label} must include mou_id and responsible_party_id`);
  }
  if (!obligation.title || !obligation.description) {
    throw new Error(`${label} must include title and description`);
  }
  if (!obligation.status) {
    throw new Error(`${label} must include status`);
  }
  normalizeDueDate(obligation.due_date);
}

export async function createObligation(
  obligation: Omit<
    Obligation,
    "obligation_id" | "created_at" | "updated_at"
  >,
): Promise<Obligation> {
  validateObligation(obligation);

  const conn = await getConnection();
  try {
    const params = [
      obligation.mou_id,
      obligation.responsible_party_id,
      obligation.title,
      obligation.description,
      obligation.obligation_type || null,
      normalizeDueDate(obligation.due_date),
      obligation.due_date_type || null,
      obligation.recurring_pattern || null,
      obligation.status,
      obligation.extracted_by_ai,
      obligation.ai_confidence_score ?? null,
      obligation.reminder_days_before ?? 7,
    ];

    const result = await conn.queryObject<Obligation>(
      {
        text: `
      INSERT INTO obligations (
        mou_id, responsible_party_id, title, description, obligation_type,
        due_date, due_date_type, recurring_pattern, status, extracted_by_ai,
        ai_confidence_score, reminder_days_before
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *
    `,
        args: params,
      },
    );
    if (!result.rows[0]) {
      throw new Error("Failed to create obligation: insert returned no row");
    }
    return result.rows[0]!;
  } finally {
    conn.release();
  }
}

import { beginTransaction, commit, rollback } from "../connection.ts";

export async function createObligationsBatch(
  obligations: Omit<
    Obligation,
    "obligation_id" | "created_at" | "updated_at"
  >[],
): Promise<Obligation[]> {
  if (!obligations.length) {
    throw new Error("createObligationsBatch requires at least one obligation");
  }

  // Use a transaction so the batch is atomic
  const conn = await beginTransaction();
  try {
    obligations.forEach((obligation, index) =>
      validateObligation(obligation, index)
    );

    const results: Obligation[] = [];
    for (const obligation of obligations) {
      const params = [
        obligation.mou_id,
        obligation.responsible_party_id,
        obligation.title,
        obligation.description,
        obligation.obligation_type || null,
        normalizeDueDate(obligation.due_date),
        obligation.due_date_type || null,
        obligation.recurring_pattern || null,
        obligation.status,
        obligation.extracted_by_ai,
        obligation.ai_confidence_score ?? null,
        obligation.reminder_days_before ?? 7,
      ];

      const result = await conn.queryObject<Obligation>({
        text: `
        INSERT INTO obligations (
          mou_id, responsible_party_id, title, description, obligation_type,
          due_date, due_date_type, recurring_pattern, status, extracted_by_ai,
          ai_confidence_score, reminder_days_before
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *
      `,
        args: params,
      });
      if (!result.rows[0]) {
        throw new Error(
          "Failed to create obligation batch: insert returned no row",
        );
      }
      results.push(result.rows[0]!);
    }

    await commit(conn);
    return results;
  } catch (e) {
    await rollback(conn);
    throw e;
  }
}

export async function updateObligationStatus(
  obligationId: string,
  status: Obligation["status"],
  completionNotes?: string,
): Promise<Obligation> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<Obligation>(
      `
      UPDATE obligations
      SET status = $2,
          completion_notes = $3,
          completion_date = CASE WHEN $2 = 'Completed' THEN CURRENT_TIMESTAMP ELSE completion_date END,
          updated_at = CURRENT_TIMESTAMP
      WHERE obligation_id = $1
      RETURNING *
    `,
      [obligationId, status, completionNotes ?? null],
    );
    return result.rows[0]!;
  } finally {
    conn.release();
  }
}

export async function getCompletionStats(_mouId: string): Promise<{
  total: number;
  completed: number;
  overdue: number;
  pending: number;
  completion_percentage: number;
}> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<{
      total: number;
      completed: number;
      overdue: number;
      pending: number;
      completion_percentage: number;
    }>(
      `
      SELECT
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'Completed' THEN 1 END) as completed,
        COUNT(CASE WHEN status IN ('Pending', 'In Progress') AND due_date < CURRENT_DATE THEN 1 END) as overdue,
        COUNT(CASE WHEN status IN ('Pending', 'In Progress') THEN 1 END) as pending,
        ROUND(100.0 * COUNT(CASE WHEN status = 'Completed' THEN 1 END) / NULLIF(COUNT(*), 0), 2) as completion_percentage
      FROM obligations
      WHERE mou_id = $1
    `,
      [_mouId],
    );
    return result.rows[0]!;
  } finally {
    conn.release();
  }
}
