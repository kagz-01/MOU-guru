// database/models/wallet.ts
import { getConnection } from "../connection.ts";

export interface WalletTransaction {
  transaction_id: string;
  tenant_id: string;
  type: "deposit" | "deduction";
  amount: number;
  description?: string;
  created_at: string;
}

export async function getWalletBalance(tenantId: string): Promise<number> {
  const conn = await getConnection();
  try {
    const res = await conn.queryObject<{ wallet_balance: number }>(
      `SELECT wallet_balance FROM tenants WHERE tenant_id = $1`,
      [tenantId],
    );
    if (res.rows.length === 0) throw new Error("Tenant not found");
    return res.rows[0].wallet_balance;
  } finally {
    conn.release();
  }
}

export async function addTokens(
  tenantId: string,
  amount: number,
  description: string,
): Promise<number> {
  if (amount <= 0) throw new Error("Amount must be positive");
  const conn = await getConnection();

  try {
    await conn.queryObject("BEGIN");

    // Update the balance
    const updateRes = await conn.queryObject<{ wallet_balance: number }>(
      `UPDATE tenants 
       SET wallet_balance = wallet_balance + $1 
       WHERE tenant_id = $2 
       RETURNING wallet_balance`,
      [amount, tenantId],
    );

    if (updateRes.rows.length === 0) {
      throw new Error("Tenant not found");
    }

    // Insert transaction record
    await conn.queryObject(
      `INSERT INTO wallet_transactions (tenant_id, type, amount, description) 
       VALUES ($1, 'deposit', $2, $3)`,
      [tenantId, amount, description],
    );

    await conn.queryObject("COMMIT");
    return updateRes.rows[0].wallet_balance;
  } catch (err) {
    await conn.queryObject("ROLLBACK");
    throw err;
  } finally {
    conn.release();
  }
}

export async function deductTokens(
  tenantId: string,
  amount: number,
  description: string,
): Promise<number> {
  if (amount <= 0) throw new Error("Amount must be positive");
  const conn = await getConnection();

  try {
    await conn.queryObject("BEGIN");

    // Check balance and lock row for update
    const balanceRes = await conn.queryObject<{ wallet_balance: number }>(
      `SELECT wallet_balance FROM tenants WHERE tenant_id = $1 FOR UPDATE`,
      [tenantId],
    );

    if (balanceRes.rows.length === 0) {
      throw new Error("Tenant not found");
    }

    if (balanceRes.rows[0].wallet_balance < amount) {
      throw new Error(
        `Insufficient tokens. Requires ${amount}, but balance is ${
          balanceRes.rows[0].wallet_balance
        }.`,
      );
    }

    // Update the balance
    const updateRes = await conn.queryObject<{ wallet_balance: number }>(
      `UPDATE tenants 
       SET wallet_balance = wallet_balance - $1 
       WHERE tenant_id = $2 
       RETURNING wallet_balance`,
      [amount, tenantId],
    );

    // Insert transaction record
    await conn.queryObject(
      `INSERT INTO wallet_transactions (tenant_id, type, amount, description) 
       VALUES ($1, 'deduction', $2, $3)`,
      [tenantId, amount, description],
    );

    await conn.queryObject("COMMIT");
    return updateRes.rows[0].wallet_balance;
  } catch (err) {
    await conn.queryObject("ROLLBACK");
    throw err;
  } finally {
    conn.release();
  }
}

export async function getRecentTransactions(
  tenantId: string,
  limit = 10,
): Promise<WalletTransaction[]> {
  const conn = await getConnection();
  try {
    const res = await conn.queryObject<WalletTransaction>(
      `SELECT * FROM wallet_transactions 
       WHERE tenant_id = $1 
       ORDER BY created_at DESC 
       LIMIT $2`,
      [tenantId, limit],
    );
    return res.rows;
  } finally {
    conn.release();
  }
}
