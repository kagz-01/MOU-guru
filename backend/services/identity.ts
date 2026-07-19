// backend/services/identity.ts
// Bridge between API routes and verification records model
import {
  createVerificationRecord,
  getVerificationRecord,
  updateVerificationRecord,
} from "../../database/models/verification_records.ts";

export type VerificationStatus =
  | "unverified"
  | "pending"
  | "verified"
  | "failed";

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
  initiate(
    mouId: string,
    partyId: number | string,
    payload: unknown,
  ): Promise<{ verification_id: string }>;
  verify(verificationId: string, payload: unknown): Promise<{ status: string }>;
  getStatus(verificationId: string): Promise<{ status: string }>;
}

const adapters = new Map<string, IdentityAdapter>();

const records = new Map<string, VerificationRecord>();

function nowISO() {
  return new Date().toISOString();
}

export function registerAdapter(adapter: IdentityAdapter) {
  adapters.set(adapter.name, adapter);
}

export function listAdapters() {
  return Array.from(adapters.keys());
}

export async function initiateVerification(
  adapterName: string,
  partyId: string | number,
  payload: unknown,
) {
  const adapter = adapters.get(adapterName);
  if (!adapter) throw new Error(`Unknown identity adapter: ${adapterName}`);
  const { verification_id } = await adapter.initiate("", partyId, payload);
  const rec: Record<string, unknown> = {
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
  await createVerificationRecord({
    verification_id: rec.id,
    mou_id: payload?.mou_id || "",
    party_id: Number(partyId),
    provider: rec.provider,
    method: rec.method,
    status: rec.status,
    attempts: 0,
    created_at: rec.created_at,
    updated_at: rec.updated_at,
  } as unknown);
  return rec;
}

export async function verifyWithAdapter(
  verificationId: string,
  payload: unknown,
) {
  const rec = await getVerificationRecord(verificationId);
  if (!rec) throw new Error("verification_not_found");
  const adapter = adapters.get((rec as unknown)?.provider || "mock_otp");
  if (!adapter) throw new Error("adapter_not_found");
  const status = await adapter.verify(verificationId, payload);
  const updated = await updateVerificationRecord(
    verificationId,
    {
      status: status.status as unknown,
      attempts: (rec as unknown).attempts ? (rec as unknown).attempts + 1 : 1,
    } as unknown,
  );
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
  initiate(_mouId: string, _partyId: string | number, _payload: unknown) {
    const id = `ver-${Math.random().toString(36).slice(2, 9)}`;
    // in real adapter: send SMS/WhatsApp
    return Promise.resolve({ verification_id: id });
  },
  verify(_verificationId: string, _payload: unknown) {
    // deterministic: accept otp 123456
    const ok = (_payload as unknown as { otp?: string })?.otp === "123456";
    return Promise.resolve({ status: ok ? "verified" : "failed" });
  },
  getStatus(_verificationId: string) {
    return Promise.resolve({ status: "pending" });
  },
};

registerAdapter(MockOTPAdapter);

export default {
  registerAdapter,
  listAdapters,
  initiateVerification,
  verifyWithAdapter,
  getVerification,
};
