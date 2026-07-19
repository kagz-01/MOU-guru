// database/models/verification_records.ts
import { execute, queryObject } from "../connection.ts";

export interface VerificationRecord {
  verification_id: string;
  mou_id: string;
  party_id: number;
  provider: string | null;
  method: string; // e.g., 'otp'
  status: "pending" | "verified" | "failed" | "expired";
  created_at: string;
  updated_at: string;
  attempts: number;
}

// In-memory fallback store
const records = new Map<string, VerificationRecord>();

export async function createVerificationRecord(rec: VerificationRecord) {
  // try to persist to DB; if DB not available, fall back to in-memory
  try {
    await execute(
      `INSERT INTO verification_records (verification_id, mou_id, party_id, provider, method, status, attempts, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (verification_id) DO NOTHING`,
      [
        rec.verification_id,
        rec.mou_id,
        rec.party_id,
        rec.provider,
        rec.method,
        rec.status,
        rec.attempts,
        rec.created_at,
        rec.updated_at,
      ],
    );
  } catch (_) {
    // ignore DB errors and keep in-memory
  }
  records.set(rec.verification_id, rec);
  return rec;
}

export async function getVerificationRecord(id: string) {
  try {
    const rows = await queryObject<VerificationRecord>(
      `SELECT verification_id, mou_id, party_id, provider, method, status, attempts, created_at, updated_at FROM verification_records WHERE verification_id = $1`,
      [id],
    );
    if (rows && rows.length > 0) return rows[0];
  } catch (_) {
    // ignore DB errors
  }
  return records.get(id) ?? null;
}

export async function updateVerificationRecord(
  id: string,
  patch: Partial<VerificationRecord>,
) {
  const existing = await getVerificationRecord(id);
  if (!existing) return null;
  const updated: VerificationRecord = {
    ...existing,
    ...patch,
    updated_at: new Date().toISOString(),
  } as VerificationRecord;
  try {
    await execute(
      `UPDATE verification_records SET status = $1, attempts = $2, provider = $3, updated_at = $4 WHERE verification_id = $5`,
      [
        updated.status,
        updated.attempts,
        updated.provider,
        updated.updated_at,
        id,
      ],
    );
  } catch (_) {
    // ignore DB errors
  }
  records.set(id, updated);
  return updated;
}

export async function findRecordsByMouAndParty(mouId: string, partyId: number) {
  try {
    const rows = await queryObject<VerificationRecord>(
      `SELECT verification_id, mou_id, party_id, provider, method, status, attempts, created_at, updated_at FROM verification_records WHERE mou_id = $1 AND party_id = $2`,
      [mouId, partyId],
    );
    if (rows) return rows;
  } catch (_) {
    // ignore
  }
  return Array.from(records.values()).filter((r) =>
    r.mou_id === mouId && r.party_id === partyId
  );
}

export default {
  createVerificationRecord,
  getVerificationRecord,
  updateVerificationRecord,
  findRecordsByMouAndParty,
};
