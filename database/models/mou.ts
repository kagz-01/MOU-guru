// db/models/mou.ts
// MOU Core Model with Phase 3 Support
import { getConnection } from "../connection.ts";

export type MOU = {
  mou_id: string;  // UUID
  reference_no: string;
  title: string;
  description: string;
  start_date: Date;
  end_date: Date;
  status: "Draft" | "Pending Approval" | "Active" | "Expired" | "Terminated" | "Renewed";
  governing_law: string;
  confidentiality_level: "public" | "internal" | "confidential" | "secret";
  ip_terms: string;
  renewal_terms: string;
  termination_clause: string;
  tenant_id: string; // UUID
  owning_department_id: string;  // UUID
  created_by: string;  // UUID
  created_at: Date;
  updated_at: Date;
  binding_metadata?: Record<string, unknown>;
  pqc_hash?: string;  // Post-Quantum Cryptography hash
  blockchain_tx_hash?: string;  // Phase 4: Blockchain
  is_finalized: boolean;
  finalized_at?: Date;
};

export async function getAllMOUs(tenantId: string): Promise<MOU[]> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT * FROM mous WHERE tenant_id = $1 ORDER BY created_at DESC
    `,
      [tenantId]
    );
    // @ts-ignore: mock
    return result.rows || [];
  } finally {
    conn.release();
  }
}

export async function getMOUById(id: string, tenantId?: string): Promise<MOU | null> {
  const conn = await getConnection();
  try {
    let sql = `SELECT * FROM mous WHERE mou_id = $1`;
    const params: unknown[] = [id];
    
    if (tenantId) {
      sql += ` AND tenant_id = $2`;
      params.push(tenantId);
    }
    
    // @ts-ignore: Mock DB
    const result = await conn.queryObject<MOU>(sql, ...params);
    return result.rows[0] || null;
  } finally {
    conn.release();
  }
}

export async function getMOUByReferenceNo(refNo: string): Promise<MOU | null> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT * FROM mous WHERE reference_no = $1
    `
    );
    return result.rows[0] || null;
  } finally {
    conn.release();
  }
}

export async function getMOUsByDepartment(
  departmentId: string,
): Promise<MOU[]> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT * FROM mous
      WHERE owning_department_id = $1
      ORDER BY created_at DESC
    `
    );
    return result.rows;
  } finally {
    conn.release();
  }
}

export async function getMOUsByStatus(status: MOU["status"]): Promise<MOU[]> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT * FROM mous
      WHERE status = $1
      ORDER BY created_at DESC
    `
    );
    return result.rows;
  } finally {
    conn.release();
  }
}

export async function createMOU(
  mou: Omit<MOU, "mou_id" | "created_at" | "updated_at" | "is_finalized" | "binding_metadata">,
): Promise<MOU> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      INSERT INTO mous (
        reference_no, title, description, start_date, end_date, status,
        governing_law, confidentiality_level, ip_terms, renewal_terms,
        termination_clause, tenant_id, owning_department_id, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING *
    `,
      [mou.reference_no, mou.title, mou.description, mou.start_date, mou.end_date, mou.status, mou.governing_law, mou.confidentiality_level, mou.ip_terms, mou.renewal_terms, mou.termination_clause, mou.tenant_id, mou.owning_department_id, mou.created_by]
    );
    // @ts-ignore: mock
    return result.rows[0]!;
  } finally {
    conn.release();
  }
}

export async function updateMOU(
  mouId: string,
  updates: Partial<Omit<MOU, "mou_id" | "created_at" | "created_by">>,
): Promise<MOU> {
  const conn = await getConnection();
  try {
    const updateFields: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    const updateableFields: (keyof Omit<MOU, "mou_id" | "created_at" | "created_by">)[] = [
      "title",
      "description",
      "status",
      "governing_law",
      "confidentiality_level",
      "ip_terms",
      "renewal_terms",
      "termination_clause",
      "binding_metadata",
      "pqc_hash",
      "blockchain_tx_hash",
      "is_finalized",
      "finalized_at",
    ];

    for (const field of updateableFields) {
      if (field in updates) {
        updateFields.push(`${field} = $${paramIndex++}`);
        params.push(updates[field]);
      }
    }

    params.push(mouId);
    const sql = `
      UPDATE mous
      SET ${updateFields.join(", ")}, updated_at = CURRENT_TIMESTAMP
      WHERE mou_id = $${paramIndex}
      RETURNING *
    `;

    // @ts-ignore: Mock DB
    const result = await conn.queryObject<MOU>(sql, ...params);
    return result.rows[0]!;
  } finally {
    conn.release();
  }
}

export async function finalizeMOU(mouId: string, pqcHash: string): Promise<MOU> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      UPDATE mous
      SET is_finalized = true, finalized_at = CURRENT_TIMESTAMP, pqc_hash = $2, updated_at = CURRENT_TIMESTAMP
      WHERE mou_id = $1
      RETURNING *
    `
    );
    return result.rows[0]!;
  } finally {
    conn.release();
  }
}

export async function getActiveMOUs(): Promise<MOU[]> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT * FROM mous
      WHERE status = 'Active'
      AND start_date <= CURRENT_DATE
      AND end_date >= CURRENT_DATE
      ORDER BY end_date ASC
    `
    );
    return result.rows;
  } finally {
    conn.release();
  }
}

export async function getMOUsExpiringIn(days: number): Promise<MOU[]> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT * FROM mous
      WHERE status = 'Active'
      AND end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '$1 day'
      ORDER BY end_date ASC
    `,
      [days]
    );
    return result.rows;
  } finally {
    conn.release();
  }
}
