import { Handlers } from "$fresh/server.ts";
import AuthLayout from "../components/AuthLayout.tsx";
import {
  AUTH_COPY,
  type AuthLang,
  DEFAULT_AUTH_LANG,
  getAuthLangFromCookie,
  SUPPORTED_AUTH_LANGS,
} from "../utils/auth_locale.ts";
import { getUserByEmail } from "../../database/models/user.ts";
import { createResetToken } from "../../database/models/password_reset.ts";
import { sendEmail } from "../services/notifications.ts";

export const handler: Handlers = {
  async GET(req, ctx) {
    const headerLang = req.headers.get("x-user-lang") ||
      req.headers.get("x-tenant-lang") || req.headers.get("x-cookie-lang") ||
      req.headers.get("x-default-lang");
    const currentLang =
      headerLang && SUPPORTED_AUTH_LANGS.some((l) => l.code === headerLang)
        ? (headerLang as AuthLang)
        : getAuthLangFromCookie(req.headers.get("cookie"));

    return ctx.render({ currentLang });
  },

  async POST(req, ctx) {
    const form = await req.formData();
    const email = (form.get("email") || "").toString().trim().toLowerCase();

    if (!email) {
      return new Response("Email is required", { status: 400 });
    }

    const user = await getUserByEmail(email);
    // Always respond with 200 to avoid leaking whether an email is registered
    if (!user) {
      return new Response(null, {
        status: 303,
        headers: { Location: "/forgot?sent=1" },
      });
    }

    // create token, send email
    const token = crypto.randomUUID() + crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour
    await createResetToken(user.user_id, token, expiresAt);

    const resetUrl = `${new URL(req.url).origin}/reset?token=${
      encodeURIComponent(token)
    }`;
    // Log reset URL in development for smoke testing (not in production)
    if (Deno.env.get("DENO_ENV") !== "production") {
      console.info("[DEV] Password reset URL:", resetUrl);
    }
    const subject = "Reset your MOU-Guru password";
    const html = `<p>Hello ${user.full_name},</p>
      <p>You requested a password reset. Click the link below to set a new password. This link expires in 1 hour.</p>
      <p><a href="${resetUrl}">Reset password</a></p>
      <p>If you did not request this, ignore this email.</p>`;

    await sendEmail(user.email, subject, html);

    return new Response(null, {
      status: 303,
      headers: { Location: "/forgot?sent=1" },
    });
  },
};

export default function Forgot({ data }: any) {
  const currentLang: AuthLang = data.currentLang ?? DEFAULT_AUTH_LANG;
  const copy = AUTH_COPY[currentLang];

  return (
    <AuthLayout title={copy.backToLogin} subtitle={copy.forgotPassword}>
      <div class="glass-card p-8 md:p-10 shadow-2xl border border-primary/20 bg-background rounded-[2.5rem] relative">
        <form method="POST" class="space-y-4">
          <div>
            <label class="text-xs font-bold uppercase text-muted-foreground">
              {copy.emailAddressLabel}
            </label>
            <input
              type="email"
              name="email"
              required
              class="block w-full px-4 py-3 bg-background border border-border rounded-xl"
            />
          </div>
          <button class="btn rounded-xl w-full py-3 bg-foreground text-background font-bold">
            Send reset link
          </button>
        </form>
      </div>
    </AuthLayout>
  );
}
