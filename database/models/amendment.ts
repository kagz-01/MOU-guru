// db/models/amendment.ts
import { getConnection } from "../connection.ts";

export type Amendment = {
  amendment_id: string;
  mou_id: string;
  amendment_no: number;
  title: string | null;
  description: string | null;
  effective_date: Date | null;
  proposed_by: string;
  status: string;
  changes_json: Record<string, unknown> | null;
  reviewed_by?: string | null;
  reviewed_at?: Date | null;
  review_comments?: string | null;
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

export async function getAmendmentById(
  amendmentId: string,
): Promise<Amendment | null> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `SELECT * FROM amendments WHERE amendment_id = $1`,
      [amendmentId],
    );
    return (result.rows[0] as Amendment) || null;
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

export async function updateAmendmentStatus(
  amendmentId: string,
  status: "Accepted" | "Rejected",
  reviewedBy: string,
  reviewComments?: string,
): Promise<Amendment> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `UPDATE amendments
       SET status = $1, reviewed_by = $2, review_comments = $3, reviewed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE amendment_id = $4
       RETURNING *`,
      [status, reviewedBy, reviewComments || null, amendmentId],
    );
    return result.rows[0] as Amendment;
  } finally {
    conn.release();
  }
}
