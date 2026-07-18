// backend/services/identity.ts
// Pluggable identity & verification service skeleton for Phase 2

export type VerificationStatus = "unverified" | "pending" | "verified" | "failed";

export interface VerificationRecord {
  id: string; // unique record id
  party_id: number | string;
  method: string; // e.g. "otp", "document", "manual"
  status: VerificationStatus;
  provider?: string; // adapter/provider name
  created_at: string;
  updated_at: string;
  metadata?: Record<string, unknown>;
}

export interface IdentityAdapter {
  name: string;
  // start a verification request (send OTP, upload doc, etc.)
  initiate(partyId: string | number, payload: any): Promise<VerificationRecord>;
  // verify a token or provider response
  verify(recordId: string, payload: any): Promise<VerificationRecord>;
  // query status
  status(recordId: string): Promise<VerificationRecord | null>;
}

const adapters = new Map<string, IdentityAdapter>();

// in-memory store for verification records (replaceable with DB layer)
const records = new Map<string, VerificationRecord>();

function nowISO() { return new Date().toISOString(); }

export function registerAdapter(adapter: IdentityAdapter) {
  adapters.set(adapter.name, adapter);
}

export function listAdapters() { return Array.from(adapters.keys()); }

export async function initiateVerification(adapterName: string, partyId: string | number, payload: any) {
  const adapter = adapters.get(adapterName);
  if (!adapter) throw new Error(`Unknown identity adapter: ${adapterName}`);
  const record = await adapter.initiate(partyId, payload);
  records.set(record.id, record);
  return record;
}

export async function verifyWithAdapter(adapterName: string, recordId: string, payload: any) {
  const adapter = adapters.get(adapterName);
  if (!adapter) throw new Error(`Unknown identity adapter: ${adapterName}`);
  const updated = await adapter.verify(recordId, payload);
  records.set(updated.id, updated);
  return updated;
}

export async function getVerification(recordId: string) {
  return records.get(recordId) ?? null;
}

// Small built-in OTP adapter (demo/mock)
export const MockOTPAdapter: IdentityAdapter = {
  name: "mock_otp",
  async initiate(partyId, payload) {
    const id = `vrec-${Math.random().toString(36).slice(2,9)}`;
    const rec: VerificationRecord = {
      id,
      party_id: partyId,
      method: "otp",
      status: "pending",
      provider: "mock_otp",
      created_at: nowISO(),
      updated_at: nowISO(),
      metadata: { phone: payload?.phone, otp: "123456", attempts: 0 },
    };
    records.set(id, rec);
    // in real adapter: send SMS/WhatsApp via Africa's Talking or Twilio
    return rec;
  },
  async verify(recordId, payload) {
    const rec = records.get(recordId);
    if (!rec) throw new Error("Not found");
    const expected = rec.metadata?.otp as string | undefined;
    const ok = payload?.otp === expected;
    const attempts = typeof (rec.metadata?.attempts) === "number" ? (rec.metadata!.attempts as number) + 1 : 1;
    rec.metadata = { ...(rec.metadata || {}), attempts };
    rec.status = ok ? "verified" : "failed";
    rec.updated_at = nowISO();
    records.set(recordId, rec);
    return rec;
  },
  async status(recordId) {
    return records.get(recordId) ?? null;
  }
};

// register default mock adapter
registerAdapter(MockOTPAdapter);

export default {
  registerAdapter,
  listAdapters,
  initiateVerification,
  verifyWithAdapter,
  getVerification,
};
