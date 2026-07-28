// routes/api/auth/signup.ts
import { Handlers } from "$fresh/server.ts";
import { registerTenantAdmin } from "../../../../utils/auth.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const form = await req.formData();
      const org_name = (form.get("org_name") || "").toString().trim();
      const organization_type = (form.get("organization_type") || "").toString()
        .trim();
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

      const { token } = await registerTenantAdmin({
        org_name,
        organization_type,
        full_name,
        email,
        password,
      });

      const headers = new Headers();
      const safeRedirect = redirectUrl && redirectUrl.startsWith("/")
        ? redirectUrl
        : "/dashboard";
      headers.set("Location", safeRedirect);
      headers.set(
        "Set-Cookie",
        `auth_token=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400`,
      );

      return new Response("", { status: 303, headers });
    } catch (err) {
      console.error("Signup error", err);
      return new Response(JSON.stringify({ error: String(err) }), {
        status: err instanceof Error && err.message.includes("exists")
          ? 409
          : 500,
      });
    }
  },
};
