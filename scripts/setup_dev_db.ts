// scripts/setup_dev_db.ts
// Automates the application of the DB schema, pending migrations, and seed scripts.

import { execute } from "../database/connection.ts";

async function runSqlFile(filePath: string) {
  try {
    const sql = await Deno.readTextFile(filePath);
    console.log(`⏳ Applying ${filePath}...`);
    // Split by statements and execute
    const statements = sql
      .split(";")
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !s.startsWith("--"));

    for (const stmt of statements) {
      if (stmt.length > 5) {
        await execute(stmt);
      }
    }
    console.log(`✅ Applied ${filePath}`);
  } catch (e) {
    console.error(`❌ Failed to apply ${filePath}:`, e);
    throw e;
  }
}

async function main() {
  console.log("🚀 Starting Development Database Setup...\n");

  try {
    // 1. Run main schema
    await runSqlFile("./database/schema/schema.sql");

    // 2. Run any pending migrations (sort them by name)
    const migrationsDir = "./database/migrations";
    const migrations = [];
    for await (const dirEntry of Deno.readDir(migrationsDir)) {
      if (dirEntry.isFile && dirEntry.name.endsWith(".sql")) {
        migrations.push(dirEntry.name);
      }
    }

    migrations.sort();
    for (const file of migrations) {
      await runSqlFile(`${migrationsDir}/${file}`);
    }

    // 3. Run seeds
    console.log("\n🌱 Running Demo Seed Data...");
    const cmd1 = new Deno.Command(Deno.execPath(), {
      args: ["run", "-A", "--env", "./database/seed.ts"],
      stdout: "inherit",
      stderr: "inherit",
    });
    await cmd1.output();

    console.log("\n⚖️  Running Legal Factor Seed...");
    const cmd2 = new Deno.Command(Deno.execPath(), {
      args: ["run", "-A", "--env", "./backend/scripts/seed_kenya_laws.ts"],
      stdout: "inherit",
      stderr: "inherit",
    });
    await cmd2.output();

    console.log(
      "\n🎉 Database setup complete! You are ready to start the server.",
    );
  } catch (_e) {
    console.error(
      "\n❌ Setup failed. Ensure your DATABASE_URL is correct and CockroachDB/Postgres is running.",
    );
    Deno.exit(1);
  }
}

if (import.meta.main) {
  main().then(() => Deno.exit(0)).catch(() => Deno.exit(1));
}
