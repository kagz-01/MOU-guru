// @ts-nocheck: mock test bypass
import { queryObject } from "../database/connection.ts";

async function main() {
  try {
    const rows = await queryObject<
      { tenant_id: string; name: string; len: number }
    >(
      `SELECT tenant_id::text as tenant_id, name, char_length(tenant_id::text) as len FROM tenants`,
    );
    console.log("tenant rows:", rows);
  } catch (e) {
    console.error("Failed to query tenants:", e);
    Deno.exit(1);
  }
}

if (import.meta.main) {
  main().then(() => Deno.exit(0));
}
