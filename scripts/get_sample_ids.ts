// @ts-nocheck: mock test bypass
import { queryObject } from "../database/connection.ts";

async function main() {
  try {
    const mouRows = await queryObject<{ mou_id: string }>(
      "SELECT mou_id FROM mous LIMIT 1",
    );
    const partyRows = await queryObject<{ party_id: string }>(
      "SELECT party_id FROM parties LIMIT 1",
    );
    console.log("MOU:", mouRows[0]?.mou_id || "NONE");
    console.log("PARTY:", partyRows[0]?.party_id || "NONE");
  } catch (e) {
    console.error("Error querying sample IDs:", e);
    Deno.exit(1);
  }
}

if (import.meta.main) main();
