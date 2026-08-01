// db/models/user.ts
// User & Authentication Management with RBAC
import { execute, queryObject } from "../connection.ts";

export type User = {
  user_id: string; // UUID
  email: string;
  full_name: string;
  preferred_language?: string;
  password_hash?: string;
  auth_provider?: string;
  provider_id?: string;
  role: "admin" | "editor" | "viewer" | "signatory" | "superadmin";
  tenant_id: string; // UUID
  department_id?: string; // UUID
  is_active: boolean;
  last_login?: Date;
  created_at: Date;
  updated_at: Date;
};

export async function getUserByEmail(email: string): Promise<User | null> {
  const rows = await queryObject<User>(
    "SELECT * FROM app_users WHERE email = $1",
    [email],
  );
  return rows[0] || null;
}

export async function getUserById(
  userId: string,
  tenantId?: string,
): Promise<User | null> {
  let sql = `SELECT * FROM app_users WHERE user_id = $1`;
  const params: unknown[] = [userId];

  if (tenantId) {
    sql += ` AND tenant_id = $2`;
    params.push(tenantId);
  }

  const rows = await queryObject<User>(sql, params);
  return rows[0] || null;
}

export async function getAllUsers(tenantId: string): Promise<User[]> {
  const rows = await queryObject<User>(
    `
      SELECT user_id, email, full_name, role, tenant_id, department_id, is_active, created_at, updated_at
      FROM app_users
      WHERE is_active = true AND tenant_id = $1
      ORDER BY full_name
      `,
    [tenantId],
  );
  return rows as User[];
}

export async function createUser(
  user: Omit<User, "user_id" | "created_at" | "updated_at">,
): Promise<User> {
  const rows = await queryObject<User>(
    `
      INSERT INTO app_users (
        email, full_name, password_hash, auth_provider, provider_id, role, tenant_id, department_id, is_active
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
      `,
    [
      user.email,
      user.full_name,
      user.password_hash,
      user.auth_provider || "email",
      user.provider_id,
      user.role,
      user.tenant_id,
      user.department_id,
      user.is_active,
    ],
  );
  return rows[0] as User;
}

export async function updateUser(
  userId: string,
  updates: Partial<Omit<User, "user_id" | "created_at">>,
): Promise<User> {
  const updateFields: string[] = [];
  const params: unknown[] = [];
  let paramIndex = 1;

  if (updates.full_name !== undefined) {
    updateFields.push(`full_name = $${paramIndex++}`);
    params.push(updates.full_name);
  }
  if (updates.preferred_language !== undefined) {
    updateFields.push(`preferred_language = $${paramIndex++}`);
    params.push(updates.preferred_language);
  }
  if (updates.role !== undefined) {
    updateFields.push(`role = $${paramIndex++}`);
    params.push(updates.role);
  }
  if (updates.is_active !== undefined) {
    updateFields.push(`is_active = $${paramIndex++}`);
    params.push(updates.is_active);
  }
  if (updates.last_login !== undefined) {
    updateFields.push(`last_login = $${paramIndex++}`);
    params.push(updates.last_login);
  }

  params.push(userId);
  const sql = `
      UPDATE app_users
      SET ${updateFields.join(", ")}, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $${paramIndex}
      RETURNING *
    `;

  const rows = await queryObject<User>(sql, params);
  return rows[0]!;
}

export async function updateLastLogin(userId: string): Promise<void> {
  await execute(
    `
      UPDATE app_users
      SET last_login = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $1
      `,
    [userId],
  );
}

export async function deactivateUser(userId: string): Promise<void> {
  await execute(
    `
      UPDATE app_users
      SET is_active = false, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $1
      `,
    [userId],
  );
}

export async function getSystemUserForTenant(
  tenantId: string,
): Promise<User | null> {
  const rows = await queryObject<User>(
    `
      SELECT * FROM app_users
      WHERE tenant_id = $1 AND role IN ('admin', 'superadmin')
      LIMIT 1
      `,
    [tenantId],
  );
  return rows[0] || null;
}
