// backend/services/identity.ts
// Bridge between API routes and verification records model
import { createVerificationRecord, getVerificationRecord, updateVerificationRecord } from "../../database/models/verification_records.ts";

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
  initiate(mouId: string, partyId: number | string, payload: any): Promise<{ verification_id: string }>;
  verify(verificationId: string, payload: any): Promise<{ status: string }>;
  getStatus(verificationId: string): Promise<{ status: string }>;
}

const adapters = new Map<string, IdentityAdapter>();

const records = new Map<string, VerificationRecord>();

function nowISO() { return new Date().toISOString(); }

export function registerAdapter(adapter: IdentityAdapter) {
  adapters.set(adapter.name, adapter);
}

export function listAdapters() { return Array.from(adapters.keys()); }

export async function initiateVerification(adapterName: string, partyId: string | number, payload: any) {
  const adapter = adapters.get(adapterName);
  if (!adapter) throw new Error(`Unknown identity adapter: ${adapterName}`);
  const { verification_id } = await adapter.initiate("", partyId, payload);
  const rec: any = {
    verification_id,
    id: verification_id,
    party_id: partyId,
    method: payload?.method || "otp",
    status: "pending",
    provider: adapter.name,
    created_at: nowISO(),
    updated_at: nowISO(),
    metadata: payload,
  };
  records.set(rec.id, rec);
  await createVerificationRecord({ verification_id: rec.id, mou_id: payload?.mou_id || "", party_id: Number(partyId), provider: rec.provider, method: rec.method, status: rec.status, attempts: 0, created_at: rec.created_at, updated_at: rec.updated_at } as any);
  return rec;
}

export async function verifyWithAdapter(verificationId: string, payload: any) {
  const rec = await getVerificationRecord(verificationId);
  if (!rec) throw new Error("verification_not_found");
  const adapter = adapters.get((rec as any)?.provider || "mock_otp");
  if (!adapter) throw new Error("adapter_not_found");
  const status = await adapter.verify(verificationId, payload);
  const updated = await updateVerificationRecord(verificationId, { status: status.status as any, attempts: (rec as any).attempts ? (rec as any).attempts + 1 : 1 } as any);
  return updated;
}

export async function getVerification(verificationId: string) {
  const rec = await getVerificationRecord(verificationId);
  if (rec) return rec;
  return records.get(verificationId) ?? null;
}

// Mock adapter
export const MockOTPAdapter: IdentityAdapter = {
  name: "mock_otp",
  async initiate(_mouId: string, partyId: string | number, payload: any) {
    const id = `ver-${Math.random().toString(36).slice(2,9)}`;
    // in real adapter: send SMS/WhatsApp
    return { verification_id: id };
  },
  async verify(verificationId: string, payload: any) {
    // deterministic: accept otp 123456
    const ok = payload?.otp === "123456";
    return { status: ok ? "verified" : "failed" };
  },
  async getStatus(_verificationId: string) {
    return { status: "pending" };
  }
};

registerAdapter(MockOTPAdapter);

export default { registerAdapter, listAdapters, initiateVerification, verifyWithAdapter, getVerification };
