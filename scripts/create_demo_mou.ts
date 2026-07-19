import { queryObject } from "../database/connection.ts";

async function ensureTenant() {
  const rows = await queryObject<{ tenant_id: string }>(
    "SELECT tenant_id FROM tenants LIMIT 1",
  );
  if (rows[0]?.tenant_id) return rows[0].tenant_id;
  const res = await queryObject<{ tenant_id: string }>({
    text:
      `INSERT INTO tenants (name, domain) VALUES ($1,$2) RETURNING tenant_id`,
    args: ["Dev Tenant", "dev.local"],
  });
  return res[0]?.tenant_id || res.rows?.[0]?.tenant_id;
}

async function main() {
  try {
    const tenant = await ensureTenant();
    const deptRes = await queryObject<{ department_id: string }>({
      text:
        `INSERT INTO departments (tenant_id, name) VALUES ($1,$2) RETURNING department_id`,
      args: [tenant, "DevDept"],
    });
    const department_id = deptRes.rows?.[0]?.department_id ||
      deptRes[0]?.department_id;
    const userRes = await queryObject<{ user_id: string }>({
      text:
        `INSERT INTO app_users (email, full_name, role, tenant_id, department_id) VALUES ($1,$2,$3,$4,$5) RETURNING user_id`,
      args: ["dev@local", "Dev User", "admin", tenant, department_id],
    });
    const user_id = userRes.rows?.[0]?.user_id || userRes[0]?.user_id;
    const partyRes = await queryObject<{ party_id: string }>({
      text:
        `INSERT INTO parties (tenant_id, name, party_type) VALUES ($1,$2,$3) RETURNING party_id`,
      args: [tenant, "Demo Party", "organization"],
    });
    const party_id = partyRes.rows?.[0]?.party_id || partyRes[0]?.party_id;
    const mouRes = await queryObject<{ mou_id: string }>({
      text:
        `INSERT INTO mous (reference_no, title, start_date, end_date, status, tenant_id, owning_department_id, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING mou_id`,
      args: [
        "DEV-001",
        "Demo MOU",
        new Date().toISOString().split("T")[0],
        new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().split(
          "T",
        )[0],
        "Draft",
        tenant,
        department_id,
        user_id,
      ],
    });
    const mou_id = mouRes.rows?.[0]?.mou_id || mouRes[0]?.mou_id;
    console.log("tenant:", tenant);
    console.log("department:", department_id);
    console.log("user:", user_id);
    console.log("party:", party_id);
    console.log("mou:", mou_id);
  } catch (_) {
    console.error("Error creating demo MOU:", e);
    Deno.exit(1);
  }
}

if (import.meta.main) main();
