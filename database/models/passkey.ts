// database/models/passkey.ts
// WebAuthn / FIDO2 passkey credential storage
import { execute, queryObject } from "../connection.ts";

export type Passkey = {
  id: string;
  user_id: string;
  credential_id: string;
  public_key: Uint8Array;
  counter: number;
  device_name: string;
  transports: string;
  created_at: Date;
  last_used_at: Date | null;
};

export async function getPasskeysByUserId(
  userId: string,
): Promise<Passkey[]> {
  const rows = await queryObject<Passkey>(
    `SELECT id, user_id, credential_id, public_key, counter, device_name, transports, created_at, last_used_at
     FROM user_passkeys WHERE user_id = $1 ORDER BY created_at DESC`,
    [userId],
  );
  return rows;
}

export async function getPasskeyByCredentialId(
  credentialId: string,
): Promise<Passkey | null> {
  const rows = await queryObject<Passkey>(
    `SELECT id, user_id, credential_id, public_key, counter, device_name, transports, created_at, last_used_at
     FROM user_passkeys WHERE credential_id = $1`,
    [credentialId],
  );
  return rows[0] || null;
}

export async function createPasskey(
  userId: string,
  credentialId: string,
  publicKey: Uint8Array,
  counter: number,
  deviceName: string,
  transports: string = "internal",
): Promise<Passkey> {
  const rows = await queryObject<Passkey>(
    `INSERT INTO user_passkeys (user_id, credential_id, public_key, counter, device_name, transports)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, user_id, credential_id, public_key, counter, device_name, transports, created_at, last_used_at`,
    [userId, credentialId, publicKey, counter, deviceName, transports],
  );
  return rows[0]!;
}

export async function updatePasskeyCounter(
  credentialId: string,
  newCounter: number,
): Promise<void> {
  await execute(
    `UPDATE user_passkeys SET counter = $1, last_used_at = CURRENT_TIMESTAMP WHERE credential_id = $2`,
    [newCounter, credentialId],
  );
}

export async function deletePasskey(
  passkeyId: string,
  userId: string,
): Promise<boolean> {
  const result = await execute(
    `DELETE FROM user_passkeys WHERE id = $1 AND user_id = $2`,
    [passkeyId, userId],
  );
  return (result as unknown as { rowCount: number }).rowCount > 0;
}

export async function getPasskeyCount(userId: string): Promise<number> {
  const rows = await queryObject<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM user_passkeys WHERE user_id = $1`,
    [userId],
  );
  return parseInt(rows[0]?.count || "0", 10);
}
