import {
  getTenantPortfolioSummary,
  getTenants,
} from "../backend/engine/tools/db_tools.ts";

async function main() {
  try {
    const tenants = await getTenants();
    console.log("tenants:", tenants);
    for (const t of tenants) {
      console.log("checking summary for", t.tenant_id);
      try {
        const s = await getTenantPortfolioSummary(t.tenant_id);
        console.log("summary for", t.name, s);
      } catch (_) {
        console.error("error getting summary for", t.tenant_id, e);
      }
    }
  } catch (_) {
    console.error("failed to run checks", e);
  }
}

if (import.meta.main) main().then(() => Deno.exit(0));
