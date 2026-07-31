// db/models/tenant.ts
// Multi-Tenant Core Architecture
import { getConnection } from "../connection.ts";

export type Tenant = {
  tenant_id: string; // UUID
  name: string;
  preferred_language?: string;
  domain?: string;
  subscription_tier: "free" | "pro" | "enterprise";
  billing_model: "free" | "pay_per_document" | "subscription";
  organization_type?: string;
  is_active: boolean;
  registration_number?: string;
  tax_id?: string;
  contact_person_name?: string;
  contact_email?: string;
  contact_phone?: string;
  physical_address?: string;
  industry?: string;
  country?: string;
  company_size?: string;
  description?: string;
  logo_url?: string;
  wallet_balance?: number;
  created_at: Date;
  updated_at: Date;
};

export async function getTenantById(tenantId: string): Promise<Tenant | null> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<Tenant>(
      `
      SELECT * FROM tenants WHERE tenant_id = $1
    `,
      [tenantId],
    );
    return result.rows[0] || null;
  } finally {
    conn.release();
  }
}

export async function createTenant(
  name: string,
  domain?: string,
  organization_type?: string,
  industry?: string,
  country?: string,
  contact_phone?: string,
): Promise<Tenant> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<Tenant>(
      `
      INSERT INTO tenants (
        name, domain, organization_type, industry, country, contact_phone, subscription_tier, billing_model, is_active
      ) VALUES ($1, $2, $3, $4, $5, $6, 'free', 'free', true)
      RETURNING *
    `,
      [name, domain, organization_type, industry, country, contact_phone],
    );
    return result.rows[0]!;
  } finally {
    conn.release();
  }
}

export async function updateTenantSubscription(
  tenantId: string,
  tier: Tenant["subscription_tier"],
): Promise<void> {
  const conn = await getConnection();
  try {
    await conn.queryObject(
      `
      UPDATE tenants SET subscription_tier = $1, updated_at = CURRENT_TIMESTAMP WHERE tenant_id = $2
    `,
      [tier, tenantId],
    );
  } finally {
    conn.release();
  }
}

export async function updateTenant(
  tenantId: string,
  updates: Partial<Omit<Tenant, "tenant_id" | "created_at" | "updated_at">>,
): Promise<Tenant> {
  const conn = await getConnection();
  try {
    const updateFields: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (updates.name !== undefined) {
      updateFields.push(`name = $${paramIndex++}`);
      params.push(updates.name);
    }
    if (updates.domain !== undefined) {
      updateFields.push(`domain = $${paramIndex++}`);
      params.push(updates.domain);
    }
    if (updates.registration_number !== undefined) {
      updateFields.push(`registration_number = $${paramIndex++}`);
      params.push(updates.registration_number);
    }
    if (updates.tax_id !== undefined) {
      updateFields.push(`tax_id = $${paramIndex++}`);
      params.push(updates.tax_id);
    }
    if (updates.contact_person_name !== undefined) {
      updateFields.push(`contact_person_name = $${paramIndex++}`);
      params.push(updates.contact_person_name);
    }
    if (updates.contact_email !== undefined) {
      updateFields.push(`contact_email = $${paramIndex++}`);
      params.push(updates.contact_email);
    }
    if (updates.contact_phone !== undefined) {
      updateFields.push(`contact_phone = $${paramIndex++}`);
      params.push(updates.contact_phone);
    }
    if (updates.physical_address !== undefined) {
      updateFields.push(`physical_address = $${paramIndex++}`);
      params.push(updates.physical_address);
    }
    if (updates.industry !== undefined) {
      updateFields.push(`industry = $${paramIndex++}`);
      params.push(updates.industry);
    }
    if ((updates as { country?: string }).country !== undefined) {
      updateFields.push(`country = $${paramIndex++}`);
      params.push((updates as { country?: string }).country);
    }
    if (updates.company_size !== undefined) {
      updateFields.push(`company_size = $${paramIndex++}`);
      params.push(updates.company_size);
    }
    if (updates.description !== undefined) {
      updateFields.push(`description = $${paramIndex++}`);
      params.push(updates.description);
    }
    if (updates.logo_url !== undefined) {
      updateFields.push(`logo_url = $${paramIndex++}`);
      params.push(updates.logo_url);
    }
    if (updates.preferred_language !== undefined) {
      updateFields.push(`preferred_language = $${paramIndex++}`);
      params.push(updates.preferred_language);
    }
    if (updates.billing_model !== undefined) {
      updateFields.push(`billing_model = $${paramIndex++}`);
      params.push(updates.billing_model);
    }

    if (updateFields.length === 0) {
      return (await getTenantById(tenantId))!;
    }

    params.push(tenantId);
    const sql = `
      UPDATE tenants
      SET ${updateFields.join(", ")}, updated_at = CURRENT_TIMESTAMP
      WHERE tenant_id = $${paramIndex}
      RETURNING *
    `;

    // @ts-ignore: Mock DB connection typing is not fully generic
    const result = await conn.queryObject({ text: sql, args: params }) as {
      rows: Tenant[];
    };
    return result.rows[0]!;
  } finally {
    conn.release();
  }
}
