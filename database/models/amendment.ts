// db/models/amendment.ts
import { getConnection } from "../connection.ts";

export type Amendment = {
  amendment_id: number;
  mou_id: string;
  amendment_no: number;
  title: string | null;
  description: string | null;
  effective_date: Date | null;
  proposed_by: string;
  status: string;
  changes_json: Record<string, unknown> | null;
  created_at: Date;
  updated_at: Date;
};

export async function getAmendmentsByMOU(mouId: string | number) {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `SELECT * FROM amendments WHERE mou_id = $1 ORDER BY amendment_no`,
      [mouId],
    );
    return result.rows;
  } finally {
    conn.release();
  }
}

export async function createAmendment(
  a: Omit<Amendment, "amendment_id" | "created_at" | "updated_at">,
) {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `INSERT INTO amendments (mou_id, amendment_no, title, description, effective_date, proposed_by, status, changes_json) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING amendment_id`,
      [
        a.mou_id,
        a.amendment_no,
        a.title ?? null,
        a.description,
        a.effective_date,
        a.proposed_by,
        a.status,
        a.changes_json ?? null,
      ],
    );
    return (result.rows[0] as Record<string, unknown>).amendment_id;
  } finally {
    conn.release();
  }
}
