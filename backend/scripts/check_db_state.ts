import { getConnection } from "../../database/connection.ts";

const conn = await getConnection();
try {
  const users = await conn.queryObject<{ user_id: string; email: string; tenant_id: string }>(
    `SELECT user_id, email, tenant_id FROM app_users`
  );
  console.log("Users:", JSON.stringify(users.rows, null, 2));

  const tenants = await conn.queryObject<{ tenant_id: string; name: string }>(
    `SELECT tenant_id, name FROM tenants`
  );
  console.log("Tenants:", JSON.stringify(tenants.rows, null, 2));

  const depts = await conn.queryObject<{ department_id: string; tenant_id: string; name: string }>(
    `SELECT department_id, tenant_id, name FROM departments`
  );
  console.log("Departments:", JSON.stringify(depts.rows, null, 2));
} finally {
  conn.release();
}
Deno.exit(0);
