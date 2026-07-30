// @ts-nocheck: mock test bypass
import { getConnection } from "../database/connection.ts";

async function main() {
  const conn = await getConnection();
  try {
    const tenantId = "11111111-1111-1111-1111-111111111111";
    console.log("Testing param binding for", tenantId);
    const res = await conn.queryObject("SELECT $1::uuid as t", tenantId);
    console.log("result:", res.rows);
  } catch (e) {
    console.error("param test failed:", e);
  } finally {
    conn.release();
  }
}

if (import.meta.main) main().then(() => Deno.exit(0));
