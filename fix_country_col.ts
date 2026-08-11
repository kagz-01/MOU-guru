import { execute } from "./database/connection.ts";

async function run() {
  try {
    await execute(`ALTER TABLE tenants ADD COLUMN IF NOT EXISTS country VARCHAR(100);`);
    console.log("Successfully added country column to tenants table.");
    Deno.exit(0);
  } catch (err) {
    console.error("Error updating database schema:", err);
    Deno.exit(1);
  }
}

run();
