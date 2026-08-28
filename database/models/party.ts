// db/models/party.ts
import { getConnection } from "../connection.ts";

export type Party = {
  party_id: number;
  name: string;
  address: string | null;
  type: string | null;
};

export async function getAllParties(tenantId?: string) {
  const conn = await getConnection();
  try {
    let sql = `SELECT p.* FROM parties p`;
    const params: unknown[] = [];

    if (tenantId) {
      // Join through mou_parties → mous to scope by tenant
      sql = `
        SELECT DISTINCT p.*
        FROM parties p
        JOIN mou_parties mp ON mp.party_id = p.party_id
        JOIN mous m ON m.mou_id = mp.mou_id
        WHERE m.tenant_id = $1
        ORDER BY p.name
      `;
      params.push(tenantId);
    } else {
      sql += ` ORDER BY p.name`;
    }

    const result = await conn.queryObject(sql, params);
    return result.rows;
  } finally {
    conn.release();
  }
}

export async function getPartyById(id: number | string) {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT * FROM parties WHERE party_id = $1
    `,
      [id],
    );
    return result.rows[0] || null;
  } finally {
    conn.release();
  }
}

export async function getPartyByIdForTenant(
  id: number | string,
  tenantId: string,
) {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT * FROM parties WHERE party_id = $1 AND tenant_id = $2
    `,
      [id, tenantId],
    );
    return result.rows[0] || null;
  } finally {
    conn.release();
  }
}

export async function getPartiesByTenant(tenantId: string) {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT * FROM parties WHERE tenant_id = $1 ORDER BY name
    `,
      [tenantId],
    );
    return result.rows;
  } finally {
    conn.release();
  }
}

export async function createParty(
  party: Omit<Party, "party_id"> & { tenant_id?: string },
) {
  const conn = await getConnection();
  try {
    const existing = await conn.queryObject(
      `SELECT party_id FROM parties WHERE LOWER(name) = LOWER($1) AND (tenant_id IS NULL OR tenant_id = $2) LIMIT 1`,
      [party.name, party.tenant_id ?? null],
    );

    if (existing.rows[0]) {
      return String((existing.rows[0] as { party_id: string }).party_id);
    }

    const result = await conn.queryObject(
      `
      INSERT INTO parties (name, address, type, tenant_id) 
      VALUES ($1, $2, $3, $4)
      RETURNING party_id
    `,
      [party.name, party.address, party.type, party.tenant_id ?? null],
    );
    return String((result.rows[0] as { party_id: string }).party_id);
  } finally {
    conn.release();
  }
}

export async function updateParty(
  id: number | string,
  party: Partial<Omit<Party, "party_id">>,
) {
  const conn = await getConnection();
  try {
    const entries = Object.entries(party).filter(([_, v]) => v !== undefined);
    if (entries.length === 0) return false;

    const setClause = entries.map(([k], i) => `${k} = $${i + 2}`).join(", ");
    const values = entries.map(([_, v]) => v);

    const query = `UPDATE parties SET ${setClause} WHERE party_id = $1`;
    await conn.queryObject(query, [id, ...values]);
    return true;
  } finally {
    conn.release();
  }
}
