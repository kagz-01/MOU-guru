// utils/webauthn_helpers.ts
// Helper functions for WebAuthn routes
import { queryObject } from "../database/connection.ts";

interface PasskeyWithEmail {
  user_id: string;
  email: string;
  credential_id: string;
}

export async function getPasskeysByEmail(
  email: string,
): Promise<PasskeyWithEmail[]> {
  const rows = await queryObject<PasskeyWithEmail>(
    `SELECT p.user_id, u.email, p.credential_id
     FROM user_passkeys p
     JOIN app_users u ON u.user_id = p.user_id
     WHERE u.email = $1`,
    [email],
  );
  return rows;
}
