import { Handlers } from "$fresh/server.ts";
import {
  createUser,
  getUserByEmail,
} from "../../../../database/models/user.ts";
import { hashPassword } from "../../../../utils/auth.ts";
import { requirePermission } from "../../../../utils/guards.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    try {
      // Must be an admin/superadmin with users:invite permission
      const userState =
        (ctx.state as { user: { role: string; tenant_id: string } }).user;
      const forbidden = requirePermission(userState, "users:invite");
      if (forbidden) return forbidden;

      const form = await req.formData();
      const email = (form.get("email") || "").toString().trim().toLowerCase();
      const full_name = (form.get("name") || "").toString().trim();
      const role = (form.get("role") || "editor").toString();

      if (!email || !full_name) {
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

      // Generate a random temporary password
      const tempPassword = crypto.randomUUID().slice(0, 8);
      const password_hash = await hashPassword(tempPassword);

      // Create the user under the inviter's tenant_id
      await createUser({
        email,
        full_name,
        role: role as
          | "admin"
          | "editor"
          | "viewer"
          | "signatory"
          | "superadmin",
        tenant_id: userState.tenant_id,
        password_hash,
        is_active: true,
      });

      // In a real app, send an email here.
      // For this demo, we'll return the temp password to display to the admin.
      return new Response(
        JSON.stringify({
          success: true,
          message:
            `User invited successfully. Temporary password: ${tempPassword}`,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      );
    } catch (err) {
      console.error("Invite error", err);
      return new Response(JSON.stringify({ error: String(err) }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  },
};
