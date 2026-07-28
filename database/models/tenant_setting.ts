import { execute, queryObject } from "../connection.ts";

export interface TenantSetting {
  setting_id: string;
  tenant_id: string;
  category: string;
  key: string;
  value: unknown;
  updated_at: string;
}

/**
 * Get all settings for a tenant in a category
 */
export async function getSettingsByCategory(
  tenantId: string,
  category: string,
): Promise<Record<string, unknown>> {
  const rows = await queryObject<TenantSetting>(
    `SELECT key, value FROM tenant_settings WHERE tenant_id = $1 AND category = $2`,
    [tenantId, category],
  );
  const result: Record<string, unknown> = {};
  for (const row of rows) {
    result[row.key] = row.value;
  }
  return result;
}

/**
 * Get a single setting value
 */
export async function getSetting(
  tenantId: string,
  category: string,
  key: string,
): Promise<unknown | null> {
  const rows = await queryObject<TenantSetting>(
    `SELECT value FROM tenant_settings WHERE tenant_id = $1 AND category = $2 AND key = $3`,
    [tenantId, category, key],
  );
  return rows[0]?.value ?? null;
}

/**
 * Upsert a single setting (insert or update)
 */
export async function upsertSetting(
  tenantId: string,
  category: string,
  key: string,
  value: unknown,
): Promise<void> {
  await execute(
    `INSERT INTO tenant_settings (tenant_id, category, key, value)
     VALUES ($1, $2, $3, $4::jsonb)
     ON CONFLICT (tenant_id, category, key)
     DO UPDATE SET value = $4::jsonb, updated_at = CURRENT_TIMESTAMP`,
    [tenantId, category, key, JSON.stringify(value)],
  );
}

/**
 * Upsert multiple settings in a category at once
 */
export async function upsertSettingsBulk(
  tenantId: string,
  category: string,
  settings: Record<string, unknown>,
): Promise<void> {
  for (const [key, value] of Object.entries(settings)) {
    await upsertSetting(tenantId, category, key, value);
  }
}

/**
 * Delete all settings in a category
 */
export async function deleteSettingsByCategory(
  tenantId: string,
  category: string,
): Promise<void> {
  await execute(
    `DELETE FROM tenant_settings WHERE tenant_id = $1 AND category = $2`,
    [tenantId, category],
  );
}
