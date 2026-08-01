// database/seed.ts
// Updated to use multi-tenant schema (organizations → tenants)
import { execute, queryObject } from "./connection.ts";
import { hashPassword } from "../utils/auth.ts";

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
      const defaultPasswordHash = await hashPassword("password123");

      await execute(
        `
        INSERT INTO app_users (email, full_name, role, tenant_id, department_id, is_active, password_hash)
        VALUES
          ('admin@moe.go.ke',          'MoE Admin',           'admin',  '11111111-1111-1111-1111-111111111111', '${moeDept.department_id}',  true, $1),
          ('editor@moe.go.ke',         'MoE Legal Counsel',   'editor', '11111111-1111-1111-1111-111111111111', '${moeDept.department_id}',  true, $1),
          ('manager@techhub.co.ke',    'Partnership Manager', 'editor', '22222222-2222-2222-2222-222222222222', '${techDept.department_id}', true, $1)
        ON CONFLICT (email) DO NOTHING;
      `,
        [defaultPasswordHash],
      );

      await execute(
        `UPDATE app_users
         SET password_hash = $1
         WHERE email IN ('admin@moe.go.ke', 'editor@moe.go.ke', 'manager@techhub.co.ke')
           AND password_hash IS NULL;
        `,
        [defaultPasswordHash],
      );

      const users = await queryObject<
        { user_id: string; email: string; tenant_id: string }
      >(
        `SELECT user_id, email, tenant_id FROM app_users WHERE email IN ('admin@moe.go.ke', 'editor@moe.go.ke', 'manager@techhub.co.ke')`,
      );

      const moeAdmin = users.find((u) => u.email === "admin@moe.go.ke");
      const techManager = users.find((u) =>
        u.email === "manager@techhub.co.ke"
      );

      if (moeAdmin) {
        await execute(
          `
          INSERT INTO templates (owner_id, tenant_id, title, description, category, icon, content_html, data, visibility, is_ai_generated, is_active)
          SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11
          WHERE NOT EXISTS (
            SELECT 1 FROM templates WHERE title = $3 AND tenant_id = $2
          )
        `,
          [
            moeAdmin.user_id,
            moeAdmin.tenant_id,
            "Institutional Partnership MOU",
            "A sample institutional partnership agreement for education and public sector collaboration.",
            "Partnership",
            "🤝",
            `<h2>Institutional Partnership MOU</h2>
  <p>This sample partnership agreement establishes shared responsibilities, governance, and funding terms between the Ministry and its partner organizations.</p>
  <h3>1. Purpose</h3>
  <p>The Parties agree to collaborate on projects that advance education access and digital learning.</p>
  <h3>2. Term</h3>
  <p>This agreement begins on the Effective Date and continues until terminated by either Party with 60 days written notice.</p>`,
            JSON.stringify({
              title: "Institutional Partnership MOU",
              description:
                "A sample institutional partnership agreement for education and public sector collaboration.",
              category: "Partnership",
              content_html: `<h2>Institutional Partnership MOU</h2>
  <p>This sample partnership agreement establishes shared responsibilities, governance, and funding terms between the Ministry and its partner organizations.</p>
  <h3>1. Purpose</h3>
  <p>The Parties agree to collaborate on projects that advance education access and digital learning.</p>
  <h3>2. Term</h3>
  <p>This agreement begins on the Effective Date and continues until terminated by either Party with 60 days written notice.</p>`,
            }),
            "public",
            false,
            true,
          ],
        );
      }

      if (techManager) {
        await execute(
          `
          INSERT INTO templates (owner_id, tenant_id, title, description, category, icon, content_html, data, visibility, is_ai_generated, is_active)
          SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11
          WHERE NOT EXISTS (
            SELECT 1 FROM templates WHERE title = $3 AND tenant_id = $2
          )
        `,
          [
            techManager.user_id,
            techManager.tenant_id,
            "Startup Service Agreement",
            "A sample service agreement template for technology solution delivery and partnership terms.",
            "Service Agreement",
            "💼",
            `<h2>Startup Service Agreement</h2>
  <p>This sample service agreement outlines the scope, delivery milestones, and payment terms for technology services.</p>
  <h3>1. Scope</h3>
  <p>The Provider will deliver services described in Annex A and will meet agreed acceptance criteria.</p>
  <h3>2. Fees</h3>
  <p>Fees are payable in accordance with the schedule in Annex B.</p>`,
            JSON.stringify({
              title: "Startup Service Agreement",
              description:
                "A sample service agreement template for technology solution delivery and partnership terms.",
              category: "Service Agreement",
              content_html: `<h2>Startup Service Agreement</h2>
  <p>This sample service agreement outlines the scope, delivery milestones, and payment terms for technology services.</p>
  <h3>1. Scope</h3>
  <p>The Provider will deliver services described in Annex A and will meet agreed acceptance criteria.</p>
  <h3>2. Fees</h3>
  <p>Fees are payable in accordance with the schedule in Annex B.</p>`,
            }),
            "public",
            false,
            true,
          ],
        );
      }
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
