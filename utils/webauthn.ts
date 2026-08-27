// utils/webauthn.ts
// WebAuthn / FIDO2 server-side implementation for MOU-Guru.
// Handles registration and authentication ceremonies.

import { decodeCBOR } from "./cbor.ts";

// ─── Configuration ───────────────────────────────────────────────────────────

const RP_NAME = "Mou-Guru";
// RP_ID is the eTLD+1 of the deployment domain
const RP_ID = Deno.env.get("WEBAUTHN_RP_ID") || "kagz-01.deno.net";
const ORIGIN = Deno.env.get("WEBAUTHN_ORIGIN") || "https://mou-guru.kagz-01.deno.net";

// ─── Challenge Store (in-memory, 60s TTL) ────────────────────────────────────

interface ChallengeEntry {
  challenge: Uint8Array;
  userId: string;
  email: string;
  expiresAt: number;
  type: "registration" | "authentication";
}

const challengeStore = new Map<string, ChallengeEntry>();

function cleanupChallenges(): void {
  const now = Date.now();
  for (const [key, entry] of challengeStore) {
    if (entry.expiresAt < now) challengeStore.delete(key);
  }
}
setInterval(cleanupChallenges, 30_000);

export function storeChallenge(
  challengeId: string,
  challenge: Uint8Array,
  userId: string,
  email: string,
  type: "registration" | "authentication",
): void {
  cleanupChallenges();
  challengeStore.set(challengeId, {
    challenge,
    userId,
    email,
    expiresAt: Date.now() + 60_000,
    type,
  });
}

export function getAndRemoveChallenge(
  challengeId: string,
): ChallengeEntry | null {
  const entry = challengeStore.get(challengeId);
  if (!entry || entry.expiresAt < Date.now()) {
    challengeStore.delete(challengeId);
    return null;
  }
  challengeStore.delete(challengeId);
  return entry;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function base64UrlEncode(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = "";
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(str: string): Uint8Array {
  let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) base64 += "=";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function sha256(data: Uint8Array): Promise<Uint8Array> {
  return crypto.subtle.digest("SHA-256", data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer).then(
    (buf) => new Uint8Array(buf),
  );
}

function generateChallenge(): Uint8Array {
  const challenge = new Uint8Array(32);
  crypto.getRandomValues(challenge);
  return challenge;
}

// ─── Registration ────────────────────────────────────────────────────────────

export interface RegistrationOptions {
  rp: { name: string; id: string };
  user: {
    id: string;
    name: string;
    displayName: string;
  };
  challenge: string; // base64url
  pubKeyCredParams: { alg: number; type: string }[];
  timeout: number;
  attestation: string;
  excludeCredentials: { id: string; type: string }[];
  authenticatorSelection: {
    residentKey: string;
    userVerification: string;
  };
}

export interface RegistrationVerification {
  id: string;
  rawId: string; // base64url
  type: string;
  response: {
    clientDataJSON: string; // base64url
    attestationObject: string; // base64url
    getAuthenticatorData?: () => ArrayBuffer;
    getPublicKey?: () => ArrayBuffer | null;
    getPublicKeyAlgorithm?: () => number;
    getTransports?: () => string[];
  };
}

export interface VerifiedRegistration {
  credentialId: string;
  publicKey: Uint8Array;
  counter: number;
  userId: string;
  email: string;
}

export async function generateRegistrationOptions(
  userId: string,
  email: string,
  fullName: string,
  existingCredentialIds: string[],
): Promise<RegistrationOptions> {
  const challenge = generateChallenge();
  const challengeId = base64UrlEncode(challenge);

  storeChallenge(challengeId, challenge, userId, email, "registration");

  return {
    rp: {
      name: RP_NAME,
      id: RP_ID,
    },
    user: {
      id: userId,
      name: email,
      displayName: fullName,
    },
    challenge: base64UrlEncode(challenge),
    pubKeyCredParams: [
      { alg: -7, type: "public-key" }, // ES256
      { alg: -257, type: "public-key" }, // RS256
    ],
    timeout: 60_000,
    attestation: "none",
    excludeCredentials: existingCredentialIds.map((id) => ({
      id,
      type: "public-key",
    })),
    authenticatorSelection: {
      residentKey: "preferred",
      userVerification: "preferred",
    },
  };
}

export async function verifyRegistration(
  credential: RegistrationVerification,
  challengeId: string,
): Promise<VerifiedRegistration | null> {
  try {
    const entry = getAndRemoveChallenge(challengeId);
    if (!entry || entry.type !== "registration") {
      console.error("[WebAuthn] Registration challenge not found or expired");
      return null;
    }

    // 1. Decode clientDataJSON
    const clientDataJSON = base64UrlDecode(credential.response.clientDataJSON);
    const clientData = JSON.parse(new TextDecoder().decode(clientDataJSON));

    // 2. Verify challenge
    if (clientData.challenge !== challengeId) {
      console.error("[WebAuthn] Challenge mismatch");
      return null;
    }

    // 3. Verify origin
    if (clientData.origin !== ORIGIN) {
      console.error("[WebAuthn] Origin mismatch:", clientData.origin, "expected:", ORIGIN);
      return null;
    }

    // 4. Verify type
    if (clientData.type !== "webauthn.create") {
      console.error("[WebAuthn] Invalid type:", clientData.type);
      return null;
    }

    // 5. Decode attestation object
    const attObjBytes = base64UrlDecode(credential.response.attestationObject);
    const attObj = decodeCBOR(attObjBytes) as Map<string, unknown>;

    const authDataBytes = attObj.get("authData") as Uint8Array;
    const fmt = attObj.get("fmt") as string;

    // 6. Parse authenticator data
    const authData = parseAuthData(authDataBytes);
    if (!authData) {
      console.error("[WebAuthn] Failed to parse authenticator data");
      return null;
    }

    // 7. Verify RP ID hash
    const rpIdHash = await sha256(new TextEncoder().encode(RP_ID));
    if (!uint8ArrayEqual(authData.rpIdHash, rpIdHash)) {
      console.error("[WebAuthn] RP ID hash mismatch");
      return null;
    }

    // 8. Verify user present
    if (!authData.userPresent) {
      console.error("[WebAuthn] User not present");
      return null;
    }

    // 9. For "none" format, skip attestation signature verification
    if (fmt !== "none") {
      // Other formats would need attestation verification here
      // For now we only support "none" attestation
      console.warn(`[WebAuthn] Unsupported attestation format: ${fmt}`);
    }

    // 10. Extract public key from credential public key in authData
    const publicKey = extractPublicKey(authData.credentialPublicKey);
    if (!publicKey) {
      console.error("[WebAuthn] Failed to extract public key");
      return null;
    }

    // 11. Generate credential ID (use the rawId from the browser)
    const credentialId = credential.rawId || credential.id;

    return {
      credentialId,
      publicKey: authData.credentialPublicKey,
      counter: authData.signCount,
      userId: entry.userId,
      email: entry.email,
    };
  } catch (err) {
    console.error("[WebAuthn] verifyRegistration error:", err);
    return null;
  }
}

// ─── Authentication ──────────────────────────────────────────────────────────

export interface AuthenticationOptions {
  challenge: string; // base64url
  timeout: number;
  rpId: string;
  allowCredentials: { id: string; type: string; transports?: string[] }[];
  userVerification: string;
}

export interface AuthenticationVerification {
  id: string;
  rawId: string;
  type: string;
  response: {
    clientDataJSON: string;
    authenticatorData: string;
    signature: string;
    userHandle?: string | null;
  };
}

export interface VerifiedAuthentication {
  userId: string;
  email: string;
  newCounter: number;
}

export function generateAuthenticationOptions(
  allowCredentialIds: string[],
  userId?: string,
  email?: string,
): { options: AuthenticationOptions; challengeId: string } {
  const challenge = generateChallenge();
  const challengeId = base64UrlEncode(challenge);

  storeChallenge(
    challengeId,
    challenge,
    userId || "",
    email || "",
    "authentication",
  );

  return {
    options: {
      challenge: base64UrlEncode(challenge),
      timeout: 60_000,
      rpId: RP_ID,
      allowCredentials: allowCredentialIds.map((id) => ({
        id,
        type: "public-key",
        transports: ["internal"],
      })),
      userVerification: "preferred",
    },
    challengeId,
  };
}

export async function verifyAuthentication(
  credential: AuthenticationVerification,
  challengeId: string,
  storedPublicKey: Uint8Array,
  storedCounter: number,
): Promise<VerifiedAuthentication | null> {
  try {
    const entry = getAndRemoveChallenge(challengeId);
    if (!entry || entry.type !== "authentication") {
      console.error("[WebAuthn] Authentication challenge not found or expired");
      return null;
    }

    // 1. Decode clientDataJSON
    const clientDataJSON = base64UrlDecode(credential.response.clientDataJSON);
    const clientData = JSON.parse(new TextDecoder().decode(clientDataJSON));

    // 2. Verify challenge
    if (clientData.challenge !== challengeId) {
      console.error("[WebAuthn] Challenge mismatch");
      return null;
    }

    // 3. Verify origin
    if (clientData.origin !== ORIGIN) {
      console.error("[WebAuthn] Origin mismatch");
      return null;
    }

    // 4. Verify type
    if (clientData.type !== "webauthn.get") {
      console.error("[WebAuthn] Invalid type:", clientData.type);
      return null;
    }

    // 5. Decode authenticator data
    const authDataBytes = base64UrlDecode(credential.response.authenticatorData);
    const authData = parseAuthData(authDataBytes);
    if (!authData) {
      console.error("[WebAuthn] Failed to parse authenticator data");
      return null;
    }

    // 6. Verify RP ID hash
    const rpIdHash = await sha256(new TextEncoder().encode(RP_ID));
    if (!uint8ArrayEqual(authData.rpIdHash, rpIdHash)) {
      console.error("[WebAuthn] RP ID hash mismatch");
      return null;
    }

    // 7. Verify user present
    if (!authData.userPresent) {
      console.error("[WebAuthn] User not present");
      return null;
    }

    // 8. Verify signature
    const clientDataHash = await sha256(clientDataJSON);
    const signData = concatBytes(authDataBytes, clientDataHash);
    const signature = base64UrlDecode(credential.response.signature);

    const valid = await verifySignature(storedPublicKey, signData, signature);
    if (!valid) {
      console.error("[WebAuthn] Signature verification failed");
      return null;
    }

    // 9. Verify counter (cloning detection)
    if (authData.signCount > 0 && authData.signCount <= storedCounter) {
      console.warn(
        `[WebAuthn] Counter not incremented: ${authData.signCount} <= ${storedCounter}`,
      );
      // Don't reject — some authenticators don't update counters properly
    }

    return {
      userId: entry.userId,
      email: entry.email,
      newCounter: authData.signCount,
    };
  } catch (err) {
    console.error("[WebAuthn] verifyAuthentication error:", err);
    return null;
  }
}

// ─── Authenticator Data Parsing ──────────────────────────────────────────────

interface ParsedAuthData {
  rpIdHash: Uint8Array;
  userPresent: boolean;
  userVerified: boolean;
  signCount: number;
  credentialPublicKey: Uint8Array<ArrayBuffer>;
}

function parseAuthData(data: Uint8Array): ParsedAuthData | null {
  if (data.length < 37) return null;

  const rpIdHash = data.slice(0, 32);
  const flags = data[32];
  const signCount =
    (data[33] << 24) |
    (data[34] << 16) |
    (data[35] << 8) |
    data[36];

  const userPresent = !!(flags & 0x01);
  const userVerified = !!(flags & 0x04);
  const hasAttestedCredentialData = !!(flags & 0x40);

  let credentialPublicKey = new Uint8Array(0) as Uint8Array<ArrayBuffer>;
  if (hasAttestedCredentialData && data.length > 55) {
    // Skip AAGUID (16 bytes) + credential ID length (2 bytes) + credential ID
    const credIdLen = (data[53] << 8) | data[54];
    const pubKeyOffset = 55 + credIdLen;
    if (pubKeyOffset < data.length) {
      // The public key is CBOR-encoded. Decode it to get the raw bytes.
      const pubKeyCBOR = data.slice(pubKeyOffset);
      const pubKeyMap = decodeCBOR(pubKeyCBOR) as Map<number, unknown>;
      // COSE key: extract the raw key material
      credentialPublicKey = encodeCOSEKeyForStorage(pubKeyMap);
    }
  }

  return {
    rpIdHash,
    userPresent,
    userVerified,
    signCount,
    credentialPublicKey,
  };
}

// ─── COSE Key Handling ───────────────────────────────────────────────────────

function encodeCOSEKeyForStorage(keyMap: Map<number, unknown>): Uint8Array<ArrayBuffer> {
  // Store the COSE key as CBOR bytes for later verification
  const entries: [number, unknown][] = [];
  for (const [k, v] of keyMap) {
    entries.push([k, v]);
  }
  // Re-encode as CBOR
  const map = new Map(entries);
  return encodeCOSEKeyCBOR(map);
}

function encodeCOSEKeyCBOR(map: Map<number, unknown>): Uint8Array<ArrayBuffer> {
  // Use a proper CBOR encoder for COSE keys
  const parts: Uint8Array[] = [];

  // Map header: major type 5 (map), items = map.size
  parts.push(encodeMapHeader(map.size));

  for (const [key, value] of map) {
    // Key (always integer)
    parts.push(encodeInteger(key));
    // Value
    if (typeof value === "number") {
      parts.push(encodeInteger(value));
    } else if (value instanceof Uint8Array) {
      parts.push(encodeByteString(value));
    } else {
      // For other types, encode as CBOR
      parts.push(encodeInteger(0)); // fallback
    }
  }

  return concatUint8Arrays(parts);
}

function encodeMapHeader(size: number): Uint8Array {
  if (size < 24) return new Uint8Array([0xa0 + size]);
  if (size < 0x100) return new Uint8Array([0xb8, size]);
  throw new Error("Map too large");
}

function encodeInteger(n: number): Uint8Array {
  if (n >= 0 && n < 24) return new Uint8Array([n]);
  if (n >= 24 && n < 0x100) return new Uint8Array([0x18, n]);
  if (n >= 0x100 && n < 0x10000) {
    const buf = new Uint8Array(3);
    buf[0] = 0x19;
    new DataView(buf.buffer).setUint16(1, n);
    return buf;
  }
  if (n >= 0 && n < 0x100000000) {
    const buf = new Uint8Array(5);
    buf[0] = 0x1a;
    new DataView(buf.buffer).setUint32(1, n);
    return buf;
  }
  // Negative integers
  if (n < 0 && n >= -24) return new Uint8Array([0x20 + (-1 - n)]);
  if (n < -24 && n >= -0x100) return new Uint8Array([0x38, -1 - n]);
  throw new Error("Integer too large for CBOR encoding");
}

function encodeByteString(bytes: Uint8Array): Uint8Array {
  const header = encodeBytesHeader(bytes.length);
  const result = new Uint8Array(header.length + bytes.length);
  result.set(header, 0);
  result.set(bytes, header.length);
  return result;
}

function encodeBytesHeader(length: number): Uint8Array {
  if (length < 24) return new Uint8Array([0x40 + length]);
  if (length < 0x100) return new Uint8Array([0x58, length]);
  throw new Error("Byte string too large");
}

function extractPublicKey(
  _coseKeyBytes: Uint8Array,
): { algorithm: string; raw: Uint8Array } | null {
  // We store the full COSE key; verification uses it directly
  return { algorithm: "ECDSA", raw: _coseKeyBytes };
}

// ─── Signature Verification ──────────────────────────────────────────────────

async function verifySignature(
  coseKeyBytes: Uint8Array,
  signedData: Uint8Array,
  signature: Uint8Array,
): Promise<boolean> {
  try {
    // Decode the COSE key to determine algorithm and extract key material
    const keyMap = decodeCBOR(coseKeyBytes) as Map<number, unknown>;
    const kty = keyMap.get(1) as number; // Key type
    const alg = keyMap.get(3) as number; // Algorithm
    const crv = keyMap.get(-1) as number; // Curve

    if (kty === 2 && crv === -7) {
      // EC2 key with P-256 curve (ES256)
      const x = keyMap.get(-2) as Uint8Array;
      const y = keyMap.get(-3) as Uint8Array;

      // Build raw ECDSA public key for Web Crypto
      const rawKey = new Uint8Array(1 + x.length + y.length);
      rawKey[0] = 0x04; // uncompressed point
      rawKey.set(x, 1);
      rawKey.set(y, 1 + x.length);

      const publicKey = await crypto.subtle.importKey(
        "raw",
        rawKey.buffer.slice(rawKey.byteOffset, rawKey.byteOffset + rawKey.byteLength) as ArrayBuffer,
        { name: "ECDSA", namedCurve: "P-256" },
        false,
        ["verify"],
      );

      return await crypto.subtle.verify(
        { name: "ECDSA", hash: "SHA-256" },
        publicKey,
        signature.buffer.slice(signature.byteOffset, signature.byteOffset + signature.byteLength) as ArrayBuffer,
        signedData.buffer.slice(signedData.byteOffset, signedData.byteOffset + signedData.byteLength) as ArrayBuffer,
      );
    } else if (kty === 3 && alg === -257) {
      // RSA key with RS256
      const n = keyMap.get(-1) as Uint8Array;
      const e = keyMap.get(-2) as Uint8Array;

      // Build raw RSA public key (PKCS#1 format)
      const keyData = buildRSAPublicKey(n, e);

      const publicKey = await crypto.subtle.importKey(
        "spki",
        keyData.buffer.slice(keyData.byteOffset, keyData.byteOffset + keyData.byteLength) as ArrayBuffer,
        { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
        false,
        ["verify"],
      );

      return await crypto.subtle.verify(
        "RSASSA-PKCS1-v1_5",
        publicKey,
        signature.buffer.slice(signature.byteOffset, signature.byteOffset + signature.byteLength) as ArrayBuffer,
        signedData.buffer.slice(signedData.byteOffset, signedData.byteOffset + signedData.byteLength) as ArrayBuffer,
      );
    }

    console.error(`[WebAuthn] Unsupported key type: kty=${kty}, alg=${alg}, crv=${crv}`);
    return false;
  } catch (err) {
    console.error("[WebAuthn] Signature verification error:", err);
    return false;
  }
}

function buildRSAPublicKey(n: Uint8Array, e: Uint8Array): Uint8Array {
  // Build SubjectPublicKeyInfo (SPKI) for RSA
  // This is a simplified DER encoder for RSA keys
  const nOctets = wrapInteger(n);
  const eOctets = wrapInteger(e);
  const sequence = wrapSequence(concatUint8Arrays([nOctets, eOctets]));
  const algorithm = wrapSequence(concatUint8Arrays([
    new Uint8Array([
      0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x0b,
    ]), // RSA with SHA-256
    new Uint8Array([0x05, 0x00]),
  ]));
  const bitString = wrapBitString(sequence);
  return wrapSequence(concatUint8Arrays([algorithm, bitString]));
}

function wrapInteger(value: Uint8Array): Uint8Array {
  // Ensure positive (add 0x00 prefix if high bit is set)
  const needsPad = value[0] & 0x80;
  const data = needsPad
    ? new Uint8Array([0x00, ...value])
    : value;
  return wrapTLV(0x02, data);
}

function wrapSequence(data: Uint8Array): Uint8Array {
  return wrapTLV(0x30, data);
}

function wrapBitString(data: Uint8Array): Uint8Array {
  const withPadding = new Uint8Array([0x00, ...data]);
  return wrapTLV(0x03, withPadding);
}

function wrapTLV(tag: number, value: Uint8Array): Uint8Array {
  const lengthBytes = encodeDERLength(value.length);
  const result = new Uint8Array(1 + lengthBytes.length + value.length);
  result[0] = tag;
  result.set(lengthBytes, 1);
  result.set(value, 1 + lengthBytes.length);
  return result;
}

function encodeDERLength(length: number): Uint8Array {
  if (length < 0x80) return new Uint8Array([length]);
  if (length < 0x100) return new Uint8Array([0x81, length]);
  if (length < 0x10000) {
    return new Uint8Array([0x82, length >> 8, length & 0xff]);
  }
  throw new Error("DER length too large");
}

function concatUint8Arrays(arrays: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const total = arrays.reduce((s, a) => s + a.length, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const arr of arrays) {
    result.set(arr, offset);
    offset += arr.length;
  }
  return result;
}

// ─── Utility ─────────────────────────────────────────────────────────────────

function uint8ArrayEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function concatBytes(a: Uint8Array, b: Uint8Array): Uint8Array {
  const result = new Uint8Array(a.length + b.length);
  result.set(a, 0);
  result.set(b, a.length);
  return result;
}

// ─── Exports ─────────────────────────────────────────────────────────────────

export { base64UrlEncode, base64UrlDecode, RP_ID, ORIGIN };
