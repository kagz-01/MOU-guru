// routes/api/auth/signup.ts
import { Handlers } from "$fresh/server.ts";
import { createJWT, hashPassword } from "../../../../utils/auth.ts";
import {
  createUser,
  getUserByEmail,
  User,
} from "../../../../database/models/user.ts";
import { createTenant } from "../../../../database/models/tenant.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const form = await req.formData();
      const org_name = (form.get("org_name") || "").toString().trim();
      const organization_type = (form.get("organization_type") || "").toString().trim();
      const full_name = (form.get("name") || "").toString().trim();
      const email = (form.get("email") || "").toString().trim().toLowerCase();
      const password = (form.get("password") || "").toString();
      const redirectUrl = (form.get("redirect") || "").toString();

      if (!org_name || !full_name || !email || !password) {
        return new Response(
          JSON.stringify({ error: "Missing required fields" }),
          { status: 400 },
        );
      }

      // Check if user exists
      const existing = await getUserByEmail(email);
      if (existing) {
        return new Response(JSON.stringify({ error: "User already exists" }), {
          status: 409,
        });
      }

      const password_hash = await hashPassword(password);

      // Create a new Tenant for this organization
      const newTenant = await createTenant(org_name, undefined, organization_type);

      const userId = await createUser({
        email,
        full_name,
        role: "admin", // The creator is automatically the admin of their new tenant
        tenant_id: newTenant.tenant_id,
        password_hash,
        is_active: true,
      });

      // Create a JWT and set cookie
      const user = {
        user_id: userId,
        email,
        full_name,
        role: "admin",
        tenant_id: newTenant.tenant_id,
      } as unknown as User;
      const token = await createJWT(user);

      const headers = new Headers();
      const safeRedirect = redirectUrl && redirectUrl.startsWith("/") ? redirectUrl : "/dashboard";
      headers.set("Location", safeRedirect);
      headers.set(
        "Set-Cookie",
        `auth_token=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400`,
      );

      return new Response("", { status: 303, headers });
    } catch (err) {
      console.error("Signup error", err);
      return new Response(JSON.stringify({ error: String(err) }), {
        status: 500,
      });
    }
  },
};
