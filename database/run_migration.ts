import { execute, queryObject } from "./connection.ts";

try {
  // Check if owner_id column exists
  const cols = await queryObject<{ column_name: string }>(
    `SELECT column_name FROM information_schema.columns
     WHERE table_name = 'templates' AND column_name = 'owner_id'`
  );

  if (cols.length === 0) {
    await execute(`ALTER TABLE templates ADD COLUMN owner_id UUID REFERENCES app_users(user_id) ON DELETE SET NULL`);
    await execute(`CREATE INDEX IF NOT EXISTS idx_templates_owner ON templates (owner_id)`);
    console.log("✅ Added owner_id column to templates table");
  } else {
    console.log("ℹ️ owner_id column already exists");
  }

  // Also check for activity.kpi missing tenant_id issue — verify templates table columns
  const allCols = await queryObject<{ column_name: string }>(
    `SELECT column_name FROM information_schema.columns WHERE table_name = 'templates' ORDER BY ordinal_position`
  );
  console.log("Templates columns:", allCols.map((c) => c.column_name).join(", "));
} catch (e) {
  console.error("Migration error:", e);
} finally {
  Deno.exit(0);
}
