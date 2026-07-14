import { execute, queryObject } from "./connection.ts";

export async function seedDatabase() {
  console.log("🌱 Starting Database Seeding...");

  try {
    // Basic User and Organization Seed
    await execute(`
      INSERT INTO organizations (name, description, legal_entity_type)
      VALUES 
        ('Ministry of Education', 'Government Body', 'Government'),
        ('TechHub Kenya', 'Private Tech Incubator', 'Private')
      ON CONFLICT (name) DO NOTHING;
    `);

    // Get Organization IDs
    const orgs = await queryObject<{organization_id: string, name: string}>(`SELECT organization_id, name FROM organizations`);
    const govOrg = orgs.find(o => o.name === 'Ministry of Education');
    const privateOrg = orgs.find(o => o.name === 'TechHub Kenya');

    if (govOrg && privateOrg) {
      await execute(`
        INSERT INTO departments (organization_id, name, description)
        VALUES 
          ('${govOrg.organization_id}', 'Higher Education Directorate', 'Handles university affairs'),
          ('${privateOrg.organization_id}', 'Partnerships', 'Manages B2B connections')
        ON CONFLICT (organization_id, name) DO NOTHING;
      `);
      
      const depts = await queryObject<{department_id: string}>(`SELECT department_id FROM departments LIMIT 2`);

      if (depts.length > 0) {
        await execute(`
          INSERT INTO app_users (email, full_name, role, department_id)
          VALUES 
            ('admin@moe.go.ke', 'Admin User', 'admin', '${depts[0].department_id}'),
            ('manager@techhub.co.ke', 'Partnership Manager', 'editor', '${depts[1].department_id}')
          ON CONFLICT (email) DO NOTHING;
        `);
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
