import { verifyJWT } from "./utils/auth.ts";
import { load } from "https://deno.land/std@0.216.0/dotenv/mod.ts";
await load({ export: true, allowEmptyValues: true });

// Get a fresh token
const { queryObject } = await import("./database/connection.ts");
import { createJWT } from "./utils/auth.ts";
const user = (await queryObject("SELECT * FROM app_users WHERE email = $1", ['kevin@kenyatta.ac.ke'])).rows[0] as any;
const token = await createJWT({ user_id: user.user_id, email: user.email, tenant_id: user.tenant_id, department_id: user.department_id, role: user.role });
const decoded = await verifyJWT(token);
console.log("decoded:", JSON.stringify(decoded));
Deno.exit(0);
