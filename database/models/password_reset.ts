// database/models/password_reset.ts
import { getConnection } from "../connection.ts";

export type PasswordResetToken = {
  id: string;
  token: string;
  user_id: string;
  expires_at: Date;
  used: boolean;
  created_at: Date;
};

export async function createResetToken(
  userId: string,
  token: string,
  expiresAt: Date,
): Promise<PasswordResetToken> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `INSERT INTO password_reset_tokens (token, user_id, expires_at)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [token, userId, expiresAt],
    );
    return result.rows[0] as PasswordResetToken;
  } finally {
    conn.release();
  }
}

export async function findValidToken(
  token: string,
): Promise<PasswordResetToken | null> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `SELECT * FROM password_reset_tokens WHERE token = $1 AND used = false AND expires_at > CURRENT_TIMESTAMP LIMIT 1`,
      [token],
    );
    return result.rows[0] as PasswordResetToken || null;
  } finally {
    conn.release();
  }
}

export async function markTokenUsed(id: string): Promise<void> {
  const conn = await getConnection();
  try {
    await conn.queryObject(
      `UPDATE password_reset_tokens SET used = true WHERE id = $1`,
      [id],
    );
  } finally {
    conn.release();
  }
}

export async function deleteExpiredTokens(): Promise<void> {
  const conn = await getConnection();
  try {
    await conn.queryObject(
      `DELETE FROM password_reset_tokens WHERE expires_at < CURRENT_TIMESTAMP`,
    );
  } finally {
    conn.release();
  }
}
