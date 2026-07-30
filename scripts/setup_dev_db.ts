// @ts-nocheck: mock test bypass
// scripts/setup_dev_db.ts
// Automates the application of the DB schema, pending migrations, and seed scripts.

import { runMigrationsAndSeed } from "../database/bootstrap.ts";

async function main() {
  console.log("🚀 Starting Development Database Setup...\n");

  try {
    const result = await runMigrationsAndSeed();
    console.log(
      `\n🎉 Database setup complete! Applied ${result.appliedFiles.length} files.`,
    );
  } catch (_) {
    console.error(
      "\n❌ Setup failed. Ensure your DATABASE_URL is correct and CockroachDB/Postgres is running.",
    );
    Deno.exit(1);
  }
}

if (import.meta.main) {
  main().then(() => Deno.exit(0)).catch(() => Deno.exit(1));
}
