// migrations/run_migrations.ts
import { getConnection } from "../db/connection.ts";

async function run() {
  const client = await getConnection();
  try {
    // Read all sql files from migrations directory
    const files: string[] = [];
    for await (const entry of Deno.readDir("./migrations")) {
      if (entry.isFile && entry.name.endsWith(".sql")) {
        files.push(entry.name);
      }
    }
    // Sort alphabetically so 001 runs before 002, etc.
    files.sort();

    console.log(`Found migration files: ${files.join(", ")}`);

    for (const file of files) {
      console.log(`Reading migration file migrations/${file}...`);
      const sql = await Deno.readTextFile(`./migrations/${file}`);
      console.log(`Executing migration ${file}...`);
      await client.queryArray("BEGIN");
      await client.queryArray(sql);
      await client.queryArray("COMMIT");
      console.log(`Migration ${file} applied successfully.`);
    }
    console.log("All migrations applied successfully.");
  } catch (err) {
    console.error("Migration failed, rolling back:", err);
    try {
      await client.queryArray("ROLLBACK");
    } catch (_e) {
      // ignore
    }
    Deno.exit(1);
  } finally {
    client.release();
  }
}

if (import.meta.main) {
  run();
}
