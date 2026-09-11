// db/models/mou.ts
import { queryObject } from "../connection.ts";

function parseMOURow(row: MOU): MOU {
  if (row.party_names && typeof row.party_names === "string") {
    try {
      row.party_names = JSON.parse(row.party_names);
    } catch { /* keep as-is */ }
  }
  if (row.binding_metadata && typeof row.binding_metadata === "string") {
    try {
      row.binding_metadata = JSON.parse(row.binding_metadata);
    } catch { /* keep as-is */ }
  }
  if (row.signed_state && typeof row.signed_state === "string") {
    try {
      row.signed_state = JSON.parse(row.signed_state);
    } catch { /* keep as-is */ }
  }
  return row;
}

function parseMOU(rows: MOU[]): MOU[] {
  return rows.map(parseMOURow);
}

export type MOUPartySignature = {
  party_id: number | string;
  name: string;
  role: string;
  signer_name: string;
  signed_at: string;
  status: "Signed" | "Rejected" | "Pending";
  clause?: string;
  signature_metadata?: Record<string, unknown>;
};

export type MOUSignedState = {
  parties: MOUPartySignature[];
  finalized_by?: string;
  finalized_at?: string;
  binding_metadata?: Record<string, unknown>;
};

export type MOU = {
  mou_id: string;
  reference_no: string;
  title: string;
  description: string;
  start_date: Date;
  end_date: Date;
  status:
    | "Draft"
    | "Pending Approval"
    | "Active"
    | "Expired"
    | "Terminated"
    | "Renewed";
  governing_law: string;
  agreement_type?: string;
  business_objective?: string;
  party_names?: string[];
  confidentiality_level: "public" | "internal" | "confidential" | "secret";
  ip_terms: string;
  renewal_terms: string;
  termination_clause: string;
  tenant_id: string;
  owning_department_id: string;
  created_by: string;
  created_at: Date;
  updated_at: Date;
  binding_metadata?: Record<string, unknown>;
  pqc_hash?: string;
  blockchain_tx_hash?: string;
  is_finalized: boolean;
  finalized_at?: Date;
  signed_state?: MOUSignedState;
  version_no?: number;
  stamp_status?: string;
  stamp_reference?: string;
  stamp_requirements?: string;
  jurisdiction?: string;
  compliance_notes?: string;
  content_html?: string;
  source_template_id?: string;
  signing_deadline?: Date;
};

export async function getAllMOUs(tenantId: string): Promise<MOU[]> {
  return parseMOU(
    await queryObject<MOU>(
      `SELECT * FROM mous WHERE tenant_id = $1 ORDER BY created_at DESC`,
      [tenantId],
    ),
  );
}

export async function getAccessibleMOUsForTenant(
  tenantId: string,
): Promise<MOU[]> {
  return parseMOU(
    await queryObject<MOU>(
      `SELECT DISTINCT m.*
     FROM mous m
     LEFT JOIN mou_parties mp ON mp.mou_id = m.mou_id
     LEFT JOIN parties p ON p.party_id = mp.party_id
     WHERE m.tenant_id = $1
        OR (p.tenant_id = $1 AND p.party_id IS NOT NULL)
     ORDER BY m.created_at DESC`,
      [tenantId],
    ),
  );
}

export async function getMOUById(
  id: string,
  tenantId?: string,
): Promise<MOU | null> {
  // Always require tenantId for security — fallback to no-tenant only for
  // internal system operations (scheduler, blockchain) that are already trusted.
  let sql = `SELECT * FROM mous WHERE mou_id = $1`;
  const params: unknown[] = [id];

  if (tenantId) {
    sql += ` AND tenant_id = $2`;
    params.push(tenantId);
  }

  const rows = await queryObject<MOU>(sql, params);
  return parseMOURow(rows[0]) ?? null;
}

/**
 * Get MOU without tenant filter — ONLY for trusted internal operations
 * (scheduler, blockchain verification). Never call from user-facing routes.
 */
export async function getMOUByIdInternal(
  id: string,
): Promise<MOU | null> {
  const rows = await queryObject<MOU>(
    `SELECT * FROM mous WHERE mou_id = $1`,
    [id],
  );
  return parseMOURow(rows[0]) ?? null;
}

export async function getAccessibleMOUById(
  id: string,
  tenantId: string,
): Promise<MOU | null> {
  const rows = await queryObject<MOU>(
    `SELECT DISTINCT m.*
     FROM mous m
     LEFT JOIN mou_parties mp ON mp.mou_id = m.mou_id
     LEFT JOIN parties p ON p.party_id = mp.party_id
     WHERE m.mou_id = $1
       AND (
         m.tenant_id = $2
         OR (p.tenant_id = $2 AND p.party_id IS NOT NULL)
       )
     LIMIT 1`,
    [id, tenantId],
  );
  return parseMOURow(rows[0]) ?? null;
}

export async function getMOUByReferenceNo(refNo: string): Promise<MOU | null> {
  const rows = await queryObject<MOU>(
    `SELECT * FROM mous WHERE reference_no = $1`,
    [refNo],
  );
  return parseMOURow(rows[0]) ?? null;
}

export async function getMOUsByDepartment(
  departmentId: string,
): Promise<MOU[]> {
  return parseMOU(
    await queryObject<MOU>(
      `SELECT * FROM mous WHERE owning_department_id = $1 ORDER BY created_at DESC`,
      [departmentId],
    ),
  );
}

export async function getMOUsByStatus(
  status: MOU["status"],
  tenantId?: string,
): Promise<MOU[]> {
  let sql = `SELECT * FROM mous WHERE status = $1`;
  const params: unknown[] = [status];
  if (tenantId) {
    sql += ` AND tenant_id = $2`;
    params.push(tenantId);
  }
  sql += ` ORDER BY created_at DESC`;
  return parseMOU(await queryObject<MOU>(sql, params));
}

export async function createMOU(
  mou: Omit<MOU, "mou_id" | "created_at" | "updated_at" | "is_finalized">,
): Promise<MOU> {
  const rows = await queryObject<MOU>(
    `INSERT INTO mous (
      reference_no, title, description, start_date, end_date, status,
      governing_law, agreement_type, business_objective, party_names,
      confidentiality_level, ip_terms, renewal_terms,
      termination_clause, tenant_id, owning_department_id, created_by,
      content_html, source_template_id, binding_metadata
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
    RETURNING *`,
    [
      mou.reference_no,
      mou.title,
      mou.description,
      mou.start_date,
      mou.end_date,
      mou.status,
      mou.governing_law,
      mou.agreement_type || null,
      mou.business_objective || null,
      mou.party_names ? JSON.stringify(mou.party_names) : null,
      mou.confidentiality_level,
      mou.ip_terms,
      mou.renewal_terms,
      mou.termination_clause,
      mou.tenant_id,
      mou.owning_department_id,
      mou.created_by,
      mou.content_html || null,
      mou.source_template_id || null,
      mou.binding_metadata ? JSON.stringify(mou.binding_metadata) : null,
    ],
  );
  return parseMOURow(rows[0]!);
}

export async function updateMOU(
  mouId: string,
  updates: Partial<Omit<MOU, "mou_id" | "created_at" | "created_by">>,
): Promise<MOU> {
  const updateFields: string[] = [];
  const params: unknown[] = [];
  let paramIndex = 1;

  const updateableFields:
    (keyof Omit<MOU, "mou_id" | "created_at" | "created_by">)[] = [
      "title",
      "description",
      "status",
      "governing_law",
      "agreement_type",
      "business_objective",
      "party_names",
      "confidentiality_level",
      "ip_terms",
      "renewal_terms",
      "termination_clause",
      "binding_metadata",
      "pqc_hash",
      "blockchain_tx_hash",
      "is_finalized",
      "finalized_at",
      "signed_state",
      "version_no",
    ];

  for (const field of updateableFields) {
    if (field in updates) {
      updateFields.push(`${field} = $${paramIndex++}`);
      const val = updates[field];
      if (
        (field === "party_names" || field === "binding_metadata") && val != null
      ) {
        params.push(JSON.stringify(val));
      } else {
        params.push(val);
      }
    }
  }

  params.push(mouId);
  const sql = `
    UPDATE mous
    SET ${updateFields.join(", ")}, updated_at = CURRENT_TIMESTAMP
    WHERE mou_id = $${paramIndex}
    RETURNING *
  `;

  const rows = await queryObject<MOU>(sql, params);
  return parseMOURow(rows[0]!);
}

export async function finalizeMOU(
  mouId: string,
  pqcHash: string,
  signedState?: Record<string, unknown>,
): Promise<MOU> {
  const rows = await queryObject<MOU>(
    `UPDATE mous
     SET is_finalized = true, finalized_at = CURRENT_TIMESTAMP,
         pqc_hash = $2, signed_state = $3, version_no = COALESCE(version_no, 0) + 1,
         updated_at = CURRENT_TIMESTAMP
     WHERE mou_id = $1
     RETURNING *`,
    [mouId, pqcHash, signedState ? JSON.stringify(signedState) : null],
  );
  return parseMOURow(rows[0]!);
}

export async function getActiveMOUs(tenantId?: string): Promise<MOU[]> {
  let sql = `SELECT * FROM mous
             WHERE status = 'Active'
             AND start_date <= CURRENT_DATE
             AND end_date >= CURRENT_DATE`;
  const params: unknown[] = [];
  if (tenantId) {
    sql += ` AND tenant_id = $1`;
    params.push(tenantId);
  }
  sql += ` ORDER BY end_date ASC`;
  return await queryObject<MOU>(sql, params);
}

export async function getMOUsExpiringIn(
  days: number,
  tenantId?: string,
): Promise<MOU[]> {
  let sql = `SELECT * FROM mous
             WHERE status = 'Active'
             AND end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + ($1 || ' days')::interval`;
  const params: unknown[] = [days];
  if (tenantId) {
    sql += ` AND tenant_id = $2`;
    params.push(tenantId);
  }
  sql += ` ORDER BY end_date ASC`;
  return await queryObject<MOU>(sql, params);
}

/**
 * Delete a MOU by ID. Only allows deletion of Draft status MOUs.
 * Returns the deleted MOU row, or null if not found or not deletable.
 */
export async function deleteMOU(
  mouId: string,
  tenantId?: string,
): Promise<MOU | null> {
  let sql = `DELETE FROM mous WHERE mou_id = $1 AND status = 'Draft'`;
  const params: unknown[] = [mouId];
  if (tenantId) {
    sql += ` AND tenant_id = $2`;
    params.push(tenantId);
  }
  sql += ` RETURNING *`;
  const rows = await queryObject<MOU>(sql, params);
  return parseMOURow(rows[0]) ?? null;
}
