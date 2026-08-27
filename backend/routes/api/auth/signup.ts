// routes/api/auth/signup.ts
import { Handlers } from "$fresh/server.ts";
import {
  registerTenantAdmin,
  validatePassword,
} from "../../../../utils/auth.ts";
import { SECTORS } from "../../../utils/sectors.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const form = await req.formData();
      const org_name = (form.get("org_name") || "").toString().trim();
      const industry = (form.get("sector") || "").toString().trim();
      // validate sector against canonical list
      if (industry && !SECTORS.some((s) => s.value === industry)) {
        return new Response(JSON.stringify({ error: "Invalid sector" }), {
          status: 400,
        });
      }
      const first_name = (form.get("first_name") || "").toString().trim();
      const last_name = (form.get("last_name") || "").toString().trim();
      const full_name = `${first_name} ${last_name}`.trim();
      const email = (form.get("email") || "").toString().trim().toLowerCase();
      const country = (form.get("country") || "").toString().trim();
      const contact_phone = (form.get("phone") || "").toString().trim();
      const password = (form.get("password") || "").toString();
      const redirectUrl = (form.get("redirect") || "").toString();

      if (!org_name || !first_name || !last_name || !email || !password) {
        return new Response(
          JSON.stringify({ error: "Missing required fields" }),
          { status: 400 },
        );
      }

      const confirm_password = (form.get("confirm_password") || "").toString();
      const passwordValidation = validatePassword(password, confirm_password);
      if (!passwordValidation.isValid) {
        return new Response(
          JSON.stringify({ error: passwordValidation.errors[0] }),
          { status: 400 },
        );
      }

      await registerTenantAdmin({
        org_name,
        organization_type: industry,
        industry,
        country,
        contact_phone,
        full_name,
        email,
        password,
      });

      return new Response("", {
        status: 303,
        headers: { Location: "/login?registered=1" },
      });
    } catch (err) {
      console.error("Signup error", err);
      const isDuplicate = err instanceof Error &&
        err.message.includes("exists");
      const errorMsg = isDuplicate
        ? "An account with this email already exists"
        : "Something went wrong. Please try again.";
      const redirect = `/signup?error=${encodeURIComponent(errorMsg)}`;
      return new Response("", {
        status: 303,
        headers: { Location: redirect },
      });
    }
  },
};
