// db/models/tenant.ts
// Multi-Tenant Core Architecture
import { getConnection } from "../connection.ts";

export type Tenant = {
  tenant_id: string;  // UUID
  name: string;
  domain?: string;
  subscription_tier: "free" | "pro" | "enterprise";
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
};

export async function getTenantById(tenantId: string): Promise<Tenant | null> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<Tenant>`
      SELECT * FROM tenants WHERE tenant_id = ${tenantId}
    `;
    return result.rows[0] || null;
  } finally {
    conn.release();
  }
}

export async function createTenant(name: string, domain?: string): Promise<Tenant> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<Tenant>`
      INSERT INTO tenants (name, domain, subscription_tier, is_active)
      VALUES (${name}, ${domain}, 'free', true)
      RETURNING *
    `;
    return result.rows[0]!;
  } finally {
    conn.release();
  }
}

export async function updateTenantSubscription(tenantId: string, tier: Tenant["subscription_tier"]): Promise<void> {
  const conn = await getConnection();
  try {
    await conn.query`
      UPDATE tenants SET subscription_tier = ${tier}, updated_at = CURRENT_TIMESTAMP WHERE tenant_id = ${tenantId}
    `;
  } finally {
    conn.release();
  }
}
