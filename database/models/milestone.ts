// db/models/milestone.ts
import { getConnection } from "../connection.ts";

export type Milestone = {
  milestone_id: number;
  mou_id: number;
  title: string;
  due_date: Date;
  responsible_party_id: number | null;
  status: "Pending" | "In Progress" | "Done" | "Missed";
  notes: string | null;
};

export async function getMilestonesByMOU(mouId: number) {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT * FROM milestones 
      WHERE mou_id = $1
      ORDER BY due_date ASC
      `,
      [mouId],
    );
    return result.rows as Milestone[];
  } finally {
    conn.release();
  }
}

export async function getMilestoneById(id: number) {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      "SELECT * FROM milestones WHERE milestone_id = $1",
      [id],
    );
    return (result.rows[0] as Milestone) || null;
  } finally {
    conn.release();
  }
}

export async function createMilestone(
  milestone: Omit<Milestone, "milestone_id">,
) {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      INSERT INTO milestones (
        mou_id, title, due_date, responsible_party_id, status, notes
      ) VALUES (
        $1, $2, $3, 
        $4, $5, $6
      ) RETURNING milestone_id
      `,
      [
        milestone.mou_id,
        milestone.title,
        milestone.due_date,
        milestone.responsible_party_id,
        milestone.status,
        milestone.notes,
      ],
    );
    return (result.rows[0] as { milestone_id: number }).milestone_id;
  } finally {
    conn.release();
  }
}

export async function updateMilestoneStatus(
  id: number,
  status: Milestone["status"],
) {
  const conn = await getConnection();
  try {
    await conn.queryObject(
      "UPDATE milestones SET status = $1 WHERE milestone_id = $2",
      [status, id],
    );
    return true;
  } finally {
    conn.release();
  }
}

export async function deleteMilestone(id: number) {
  const conn = await getConnection();
  try {
    await conn.queryObject("DELETE FROM milestones WHERE milestone_id = $1", [
      id,
    ]);
    return true;
  } finally {
    conn.release();
  }
}
