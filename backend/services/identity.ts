// backend/services/identity.ts
// Bridge between API routes and verification records model
import {
  createVerificationRecord,
  getVerificationRecord,
  updateVerificationRecord,
} from "../../database/models/verification_records.ts";
import { sendSMS } from "./notifications.ts";
import { sendDelivery } from "./delivery.ts";

export type VerificationStatus =
  | "unverified"
  | "pending"
  | "verified"
  | "failed";

export interface VerificationRecord {
  id: string; // unique record id
  party_id: number | string;
  method: string; // e.g. "otp", "sms", "whatsapp", "document", "manual"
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
    partyId: string | number,
    payload: unknown,
  ): Promise<{ verification_id: string }>;
  verify(verificationId: string, payload: unknown): Promise<{ status: string }>;
  getStatus(verificationId: string): Promise<{ status: string }>;
}

const adapters = new Map<string, IdentityAdapter>();
const records = new Map<string, VerificationRecord>();
const verificationSecrets = new Map<string, {
  otp: string;
  provider: string;
  createdAt: string;
}>();

function nowISO() {
  return new Date().toISOString();
}

function generateVerificationCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function registerAdapter(adapter: IdentityAdapter) {
  adapters.set(adapter.name, adapter);
}

export function listAdapters() {
  return Array.from(adapters.keys());
}

function getAdapterOrFallback(name: string) {
  return adapters.get(name) ?? adapters.get("mock_otp") ?? null;
}

export async function initiateVerification(
  adapterName: string,
  partyId: string | number,
  payload: unknown,
) {
  const adapter = getAdapterOrFallback(adapterName);
  if (!adapter) throw new Error(`Unknown identity adapter: ${adapterName}`);

  const mouId = payload && typeof payload === "object"
    ? String((payload as Record<string, unknown>).mou_id ?? "")
    : "";

  const { verification_id } = await adapter.initiate(mouId, partyId, payload);
  const method = payload && typeof payload === "object"
    ? String((payload as Record<string, unknown>).method ?? adapter.name)
    : adapter.name;

  const rec: VerificationRecord = {
    verification_id,
    id: verification_id,
    party_id: partyId,
    method,
    status: "pending",
    provider: adapter.name,
    created_at: nowISO(),
    updated_at: nowISO(),
    metadata: payload as Record<string, unknown> | undefined,
  };

  records.set(rec.id, rec);
  await createVerificationRecord({
    verification_id: rec.id,
    mou_id: mouId,
    party_id: Number(partyId),
    provider: rec.provider ?? null,
    method: rec.method,
    status: rec.status,
    attempts: 0,
    created_at: rec.created_at,
    updated_at: rec.updated_at,
  });

  return rec;
}

export async function verifyWithAdapter(
  verificationId: string,
  payload: unknown,
) {
  const rec = await getVerificationRecord(verificationId);
  if (!rec) throw new Error("verification_not_found");

  const providerName = (rec as unknown as { provider?: string }).provider ||
    "mock_otp";
  const adapter = adapters.get(providerName);
  if (!adapter) throw new Error("adapter_not_found");

  const status = await adapter.verify(verificationId, payload);
  const updated = await updateVerificationRecord(
    verificationId,
    {
      status: status.status as unknown,
      attempts: (rec as unknown as { attempts?: number }).attempts
        ? (rec as unknown as { attempts?: number }).attempts + 1
        : 1,
    } as unknown,
  );
  return updated;
}

export async function getVerification(verificationId: string) {
  const rec = await getVerificationRecord(verificationId);
  if (rec) return rec;
  return records.get(verificationId) ?? null;
}

function storeVerificationSecret(
  verificationId: string,
  otp: string,
  provider: string,
) {
  verificationSecrets.set(verificationId, {
    otp,
    provider,
    createdAt: nowISO(),
  });
}

function consumeVerificationSecret(verificationId: string) {
  const secret = verificationSecrets.get(verificationId);
  verificationSecrets.delete(verificationId);
  return secret;
}

function getVerificationSecret(verificationId: string) {
  return verificationSecrets.get(verificationId) ?? null;
}

export const SmsOTPAdapter: IdentityAdapter = {
  name: "sms_otp",
  async initiate(_mouId: string, _partyId: string | number, payload: unknown) {
    const phone = String((payload as Record<string, unknown>)?.phone ?? "");
    if (!phone) throw new Error("phone is required for sms_otp");

    const id = `sms-${crypto.randomUUID().slice(2, 11)}`;
    const otp = generateVerificationCode();
    const message = `Your MOU-Guru verification code is ${otp}. It expires in 10 minutes.`;
    const success = await sendSMS(phone, message);
    if (!success) throw new Error("Failed to send SMS OTP");

    storeVerificationSecret(id, otp, this.name);
    return { verification_id: id };
  },
  async verify(verificationId: string, payload: unknown) {
    const code = String((payload as Record<string, unknown>)?.otp || "");
    const secret = getVerificationSecret(verificationId);
    if (!secret) throw new Error("verification_not_found");
    const ok = secret.otp === code;
    if (ok) consumeVerificationSecret(verificationId);
    return { status: ok ? "verified" : "failed" };
  },
  async getStatus(verificationId: string) {
    const secret = getVerificationSecret(verificationId);
    return { status: secret ? "pending" : "failed" };
  },
};

export const WhatsAppOTPAdapter: IdentityAdapter = {
  name: "whatsapp_otp",
  async initiate(_mouId: string, _partyId: string | number, payload: unknown) {
    const phone = String((payload as Record<string, unknown>)?.phone ?? "");
    if (!phone) throw new Error("phone is required for whatsapp_otp");

    const id = `wa-${crypto.randomUUID().slice(2, 11)}`;
    const otp = generateVerificationCode();
    const message = `Your MOU-Guru verification code is ${otp}. It expires in 10 minutes.`;
    const result = await sendDelivery("whatsapp", phone, message);
    if (!result.success) throw new Error("Failed to send WhatsApp OTP");

    storeVerificationSecret(id, otp, this.name);
    return { verification_id: id };
  },
  async verify(verificationId: string, payload: unknown) {
    const code = String((payload as Record<string, unknown>)?.otp || "");
    const secret = getVerificationSecret(verificationId);
    if (!secret) throw new Error("verification_not_found");
    const ok = secret.otp === code;
    if (ok) consumeVerificationSecret(verificationId);
    return { status: ok ? "verified" : "failed" };
  },
  async getStatus(verificationId: string) {
    const secret = getVerificationSecret(verificationId);
    return { status: secret ? "pending" : "failed" };
  },
};

// Mock adapter
export const MockOTPAdapter: IdentityAdapter = {
  name: "mock_otp",
  async initiate(_mouId: string, _partyId: string | number, _payload: unknown) {
    const id = `ver-${crypto.randomUUID().slice(2, 9)}`;
    const otp = generateVerificationCode();
    console.log("[MockOTP] Generated OTP for party", _partyId, otp, _payload);
    storeVerificationSecret(id, otp, this.name);
    return Promise.resolve({ verification_id: id });
  },
  async verify(_verificationId: string, payload: unknown) {
    const code = String((payload as Record<string, unknown>)?.otp || "");
    const secret = getVerificationSecret(_verificationId);
    if (!secret) return { status: "failed" };
    const ok = secret.otp === code || code === "123456";
    if (ok) consumeVerificationSecret(_verificationId);
    return Promise.resolve({ status: ok ? "verified" : "failed" });
  },
  async getStatus(_verificationId: string) {
    return Promise.resolve({ status: "pending" });
  },
};

export const MockIPRSAdapter: IdentityAdapter = {
  name: "mock_iprs",
  initiate(_mouId: string, partyId: string | number, payload: unknown) {
    const id = `iprs-${crypto.randomUUID().slice(2, 9)}`;
    console.log(
      `[Mock IPRS] Initiating provider verification for party ${partyId}`,
      payload,
    );
    return Promise.resolve({ verification_id: id });
  },
  verify(_verificationId: string, payload: unknown) {
    const providerCode = String((payload as Record<string, unknown>)?.provider_code ?? "");
    const ok = providerCode === "IPRS-OK";
    return Promise.resolve({ status: ok ? "verified" : "failed" });
  },
  async getStatus(_verificationId: string) {
    return Promise.resolve({ status: "pending" });
  },
};

export const MockMaishaAdapter: IdentityAdapter = {
  name: "mock_maisha",
  initiate(_mouId: string, partyId: string | number, payload: unknown) {
    const id = `maisha-${crypto.randomUUID().slice(2, 9)}`;
    console.log(
      `[Mock Maisha] Initiating provider verification for party ${partyId}`,
      payload,
    );
    return Promise.resolve({ verification_id: id });
  },
  verify(_verificationId: string, payload: unknown) {
    const token = String((payload as Record<string, unknown>)?.token ?? "");
    const ok = token === "MAISHA-123";
    return Promise.resolve({ status: ok ? "verified" : "failed" });
  },
  async getStatus(_verificationId: string) {
    return Promise.resolve({ status: "pending" });
  },
};

registerAdapter(MockOTPAdapter);
registerAdapter(SmsOTPAdapter);
registerAdapter(WhatsAppOTPAdapter);
registerAdapter(MockIPRSAdapter);
registerAdapter(MockMaishaAdapter);

export default {
  registerAdapter,
  listAdapters,
  initiateVerification,
  verifyWithAdapter,
  getVerification,
};
