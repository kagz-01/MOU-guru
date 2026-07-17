// database/seed.ts
// Updated to use multi-tenant schema (organizations → tenants)
import { execute, queryObject } from "./connection.ts";

export async function seedDatabase() {
  if (Deno.env.get("MOCK_DB") === "true") {
    console.log("⚠️ MOCK_DB=true; skipping database seeding.");
    return;
  }

  console.log("🌱 Starting Database Seeding (Multi-Tenant Schema)...");

  try {
    // ── Step 1: Seed Demo Tenants ──────────────────────────────────────────
    await execute(`
      INSERT INTO tenants (tenant_id, name, domain, subscription_tier)
      VALUES
        ('11111111-1111-1111-1111-111111111111', 'Ministry of Education Kenya', 'moe.go.ke', 'enterprise'),
        ('22222222-2222-2222-2222-222222222222', 'TechHub Kenya', 'techhub.co.ke', 'pro')
      ON CONFLICT (tenant_id) DO NOTHING;
    `);

    // ── Step 2: Seed Departments per Tenant ───────────────────────────────
    await execute(`
      INSERT INTO departments (tenant_id, name, description)
      VALUES
        ('11111111-1111-1111-1111-111111111111', 'Higher Education Directorate', 'Handles university and tertiary affairs'),
        ('22222222-2222-2222-2222-222222222222', 'Partnerships', 'Manages B2B and government connections')
      ON CONFLICT (tenant_id, name) DO NOTHING;
    `);

    // ── Step 3: Fetch Department IDs ──────────────────────────────────────
    const depts = await queryObject<
      { department_id: string; tenant_id: string }
    >(
      `SELECT department_id, tenant_id FROM departments ORDER BY name`,
    );

    const moeDept = depts.find((d) =>
      d.tenant_id === "11111111-1111-1111-1111-111111111111"
    );
    const techDept = depts.find((d) =>
      d.tenant_id === "22222222-2222-2222-2222-222222222222"
    );

    // ── Step 4: Seed Users ────────────────────────────────────────────────
    if (moeDept && techDept) {
      await execute(`
        INSERT INTO app_users (email, full_name, role, tenant_id, department_id, is_active)
        VALUES
          ('admin@moe.go.ke',          'MoE Admin',           'admin',  '11111111-1111-1111-1111-111111111111', '${moeDept.department_id}',  true),
          ('editor@moe.go.ke',         'MoE Legal Counsel',   'editor', '11111111-1111-1111-1111-111111111111', '${moeDept.department_id}',  true),
          ('manager@techhub.co.ke',    'Partnership Manager', 'editor', '22222222-2222-2222-2222-222222222222', '${techDept.department_id}', true)
        ON CONFLICT (email) DO NOTHING;
      `);
    }

    console.log("✅ Seeding completed successfully!");
  } catch (error) {
    console.error("❌ Seeding failed:", error);
  }
}

// Run directly if called as a script
if (import.meta.main) {
  seedDatabase().then(() => Deno.exit(0)).catch(() => Deno.exit(1));
}
