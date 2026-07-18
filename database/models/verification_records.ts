// database/models/verification_records.ts
export interface VerificationRecord {
  verification_id: string;
  mou_id: string;
  party_id: number;
  provider: string | null;
  method: string; // e.g., 'otp'
  status: 'pending' | 'verified' | 'failed' | 'expired';
  created_at: string;
  updated_at: string;
  attempts: number;
}

// In-memory store used until migration is applied
const records = new Map<string, VerificationRecord>();

export function createVerificationRecord(rec: VerificationRecord) {
  records.set(rec.verification_id, rec);
  return rec;
}

export function getVerificationRecord(id: string) {
  return records.get(id) ?? null;
}

export function updateVerificationRecord(id: string, patch: Partial<VerificationRecord>) {
  const existing = records.get(id);
  if (!existing) return null;
  const updated = { ...existing, ...patch, updated_at: new Date().toISOString() } as VerificationRecord;
  records.set(id, updated);
  return updated;
}

export function findRecordsByMouAndParty(mouId: string, partyId: number) {
  return Array.from(records.values()).filter(r => r.mou_id === mouId && r.party_id === partyId);
}

export default { createVerificationRecord, getVerificationRecord, updateVerificationRecord, findRecordsByMouAndParty };
