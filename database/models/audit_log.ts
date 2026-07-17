import { encodeHex } from "jsr:@std/encoding@^1.0.0/hex";
import { getConnection } from "../connection.ts";

export type AuditLog = {
  audit_id: string;
  mou_id: string | null;
  user_id: string;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: Date;
  payload_hash?: string | null;
  previous_hash?: string | null;
};

export type AuditLogEntry = Omit<AuditLog, "audit_id" | "created_at">;

export async function createAuditLog(entry: AuditLogEntry) {
  const conn = await getConnection();
  try {
    await conn.queryObject(
      `
      INSERT INTO audit_logs (
        mou_id, user_id, action, entity_type, entity_id,
        old_values, new_values, ip_address, user_agent,
        payload_hash, previous_hash
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9,
        $10, $11
      )
      `,
      [
        entry.mou_id,
        entry.user_id,
        entry.action,
        entry.entity_type,
        entry.entity_id,
        entry.old_values,
        entry.new_values,
        entry.ip_address,
        entry.user_agent,
        entry.payload_hash || null,
        entry.previous_hash || null,
      ],
    );
    return true;
  } finally {
    conn.release();
  }
}

export async function createImmutableAuditHash(
  mouId: string,
  userId: string,
  payload: Record<string, unknown>,
  entityType = "mou",
  entityId = mouId,
) {
  const conn = await getConnection();
  try {
    const previousResult = await conn.queryObject(
      `
      SELECT payload_hash
      FROM audit_logs
      WHERE mou_id = $1 AND payload_hash IS NOT NULL
      ORDER BY created_at DESC
      LIMIT 1
      `,
      [mouId],
    );

    const previousHash =
      (previousResult.rows[0] as { payload_hash: string })?.payload_hash ??
        null;
    const payloadString = JSON.stringify({
      mouId,
      entityId,
      entityType,
      payload,
      previousHash,
    });

    const payloadBuffer = new TextEncoder().encode(payloadString);
    const hashBuffer = await crypto.subtle.digest("SHA-256", payloadBuffer);
    const payloadHash = encodeHex(new Uint8Array(hashBuffer));

    await createAuditLog({
      mou_id: mouId,
      user_id: userId,
      action: "FINALIZE",
      entity_type: entityType,
      entity_id: entityId,
      old_values: null,
      new_values: {
        payload,
        seal: {
          algorithm: "SHA-256",
          payload_hash: payloadHash,
          previous_hash: previousHash,
          sealed_at: new Date().toISOString(),
        },
      },
      ip_address: null,
      user_agent: null,
      payload_hash: payloadHash,
      previous_hash: previousHash,
    });

    return payloadHash;
  } finally {
    conn.release();
  }
}

export async function getAuditTrailForRecord(
  mouId: string,
  entityType = "mou",
) {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT *
      FROM audit_logs
      WHERE mou_id = $1
        OR (entity_type = $2 AND entity_id = $1)
      ORDER BY created_at DESC
      `,
      [mouId, entityType],
    );
    return result.rows as AuditLog[];
  } finally {
    conn.release();
  }
}
