// db/models/user.ts
// User & Authentication Management with RBAC
import { getConnection } from "../connection.ts";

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
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      "SELECT * FROM app_users WHERE email = $1",
      [email],
    );
    return (result.rows[0] as User) || null;
  } finally {
    conn.release();
  }
}

export async function getUserById(
  userId: string,
  tenantId?: string,
): Promise<User | null> {
  const conn = await getConnection();
  try {
    let sql = `SELECT * FROM app_users WHERE user_id = $1`;
    const params: unknown[] = [userId];

    if (tenantId) {
      sql += ` AND tenant_id = $2`;
      params.push(tenantId);
    }

    // @ts-ignore: Mock DB
    const result = await conn.queryObject<User>(sql, ...params);
    return result.rows[0] || null;
  } finally {
    conn.release();
  }
}

export async function getAllUsers(tenantId: string): Promise<User[]> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT user_id, email, full_name, role, tenant_id, department_id, is_active, created_at, updated_at
      FROM app_users
      WHERE is_active = true AND tenant_id = $1
      ORDER BY full_name
      `,
      [tenantId],
    );
    return result.rows as User[];
  } finally {
    conn.release();
  }
}

export async function createUser(
  user: Omit<User, "user_id" | "created_at" | "updated_at">,
): Promise<User> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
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
    return result.rows[0] as User;
  } finally {
    conn.release();
  }
}

export async function updateUser(
  userId: string,
  updates: Partial<Omit<User, "user_id" | "created_at">>,
): Promise<User> {
  const conn = await getConnection();
  try {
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

    // @ts-ignore: Mock DB
    const result = await conn.queryObject<User>(sql, ...params);
    return result.rows[0]!;
  } finally {
    conn.release();
  }
}

export async function updateLastLogin(userId: string): Promise<void> {
  const conn = await getConnection();
  try {
    await conn.queryObject(
      `
      UPDATE app_users
      SET last_login = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $1
      `,
      [userId],
    );
  } finally {
    conn.release();
  }
}

export async function deactivateUser(userId: string): Promise<void> {
  const conn = await getConnection();
  try {
    await conn.queryObject(
      `
      UPDATE app_users
      SET is_active = false, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $1
      `,
      [userId],
    );
  } finally {
    conn.release();
  }
}

export async function getSystemUserForTenant(
  tenantId: string,
): Promise<User | null> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT * FROM app_users
      WHERE tenant_id = $1 AND role IN ('admin', 'superadmin')
      LIMIT 1
      `,
      [tenantId],
    );
    return (result.rows[0] as User) || null;
  } finally {
    conn.release();
  }
}
