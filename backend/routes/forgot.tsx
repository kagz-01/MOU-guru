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
  GET(req, ctx) {
    const url = new URL(req.url);
    const sent = url.searchParams.get("sent") === "1";
    const headerLang = req.headers.get("x-user-lang") ||
      req.headers.get("x-tenant-lang") || req.headers.get("x-cookie-lang") ||
      req.headers.get("x-default-lang");
    const currentLang =
      headerLang && SUPPORTED_AUTH_LANGS.some((l) => l.code === headerLang)
        ? (headerLang as AuthLang)
        : getAuthLangFromCookie(req.headers.get("cookie"));
    return ctx.render({ currentLang, sent });
  },

  async POST(req, _ctx) {
    const form = await req.formData();
    const email = (form.get("email") || "").toString().trim().toLowerCase();

    if (!email) {
      return new Response("Email is required", { status: 400 });
    }

    const user = await getUserByEmail(email);
    // Always redirect to avoid leaking whether an email is registered
    if (!user) {
      return new Response(null, {
        status: 303,
        headers: { Location: "/forgot?sent=1" },
      });
    }

    const token = crypto.randomUUID() + crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour
    await createResetToken(user.user_id, token, expiresAt);

    const resetUrl = `${new URL(req.url).origin}/reset?token=${
      encodeURIComponent(token)
    }`;
    if (Deno.env.get("DENO_ENV") !== "production") {
      console.info("[DEV] Password reset URL:", resetUrl);
    }

    const subject = "Reset your MOU-Guru password";
    const html = `<p>Hello ${user.full_name},</p>
      <p>You requested a password reset. Click the link below to set a new password. This link expires in 1 hour.</p>
      <p><a href="${resetUrl}">Reset password</a></p>
      <p>If you did not request this, you can safely ignore this email.</p>`;

    await sendEmail(user.email, subject, html);

    return new Response(null, {
      status: 303,
      headers: { Location: "/forgot?sent=1" },
    });
  },
};

export default function Forgot(
  { data }: {
    data: {
      error?: string;
      lang?: string;
      currentLang?: string;
      sent?: boolean;
    };
  },
) {
  const currentLang: AuthLang = (data.currentLang as AuthLang | undefined) ??
    DEFAULT_AUTH_LANG;
  const copy = AUTH_COPY[currentLang];
  const sent: boolean = data.sent ?? false;

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email and we'll send you a secure reset link."
      mode="login"
    >
      <div class="space-y-8">
        {/* Header */}
        <div class="space-y-2">
          <a
            href="/login"
            class="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors group"
          >
            <svg
              class="w-3 h-3 transition-transform group-hover:-translate-x-0.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.5"
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Back to sign in
          </a>
          <h1 class="text-3xl font-serif font-black tracking-tight text-foreground mt-3">
            {sent ? "Check your inbox." : "Forgot your password?"}
          </h1>
          <p class="text-sm text-muted-foreground leading-relaxed">
            {sent
              ? "If that email is registered with us, a reset link is on its way. Check your inbox — and your spam folder."
              : "No problem. Enter the email address you registered with and we'll send you a secure link."}
          </p>
        </div>

        {sent
          ? (
            /* ── Sent state ── */
            <div class="space-y-6">
              <div class="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-6 flex items-start gap-4">
                <div class="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center shrink-0 mt-0.5">
                  <svg
                    class="w-5 h-5 text-emerald-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <div>
                  <p class="text-sm font-bold text-foreground mb-1">
                    Reset link sent
                  </p>
                  <p class="text-xs text-muted-foreground leading-relaxed">
                    The link expires in{" "}
                    <span class="font-bold text-foreground">1 hour</span>. If
                    you don't see it, check your spam or junk folder.
                  </p>
                </div>
              </div>

              <div class="rounded-2xl border border-border/25 bg-background/60 p-5 space-y-3">
                <p class="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">
                  What happens next
                </p>
                {[
                  { n: "01", t: "Open the email from MOU-Guru" },
                  { n: "02", t: "Click the secure reset link inside" },
                  { n: "03", t: "Set a new password and sign in" },
                ].map((s) => (
                  <div key={s.n} class="flex items-center gap-3">
                    <div class="w-7 h-7 rounded-lg border border-primary/20 bg-primary/5 flex items-center justify-center text-[9px] font-black text-primary shrink-0">
                      {s.n}
                    </div>
                    <p class="text-sm text-muted-foreground">{s.t}</p>
                  </div>
                ))}
              </div>

              <a
                href="/login"
                class="btn w-full rounded-xl py-3.5 text-sm font-bold text-center block"
              >
                Back to sign in
              </a>
            </div>
          )
          : (
            /* ── Request form ── */
            <form method="POST" class="space-y-5" autocomplete="off">
              <div class="space-y-2">
                <label
                  for="email"
                  class="block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground"
                >
                  {copy.emailAddressLabel}
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  required
                  autocomplete="off"
                  placeholder="you@organization.com"
                  class="block w-full px-4 py-3.5 bg-background border border-border/50 rounded-xl text-foreground text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 transition-all placeholder:text-muted-foreground/40"
                />
                <p class="text-[11px] text-muted-foreground pl-1">
                  Use the email address you registered your account with.
                </p>
              </div>

              <button
                type="submit"
                class="btn w-full rounded-xl py-3.5 text-sm font-bold shadow-[0_0_30px_rgba(var(--primary),0.25)] hover:scale-[1.01] transition-all duration-200"
              >
                Send reset link
              </button>

              <p class="text-center text-sm text-muted-foreground">
                Remembered it?{" "}
                <a href="/login" class="text-primary font-bold hover:underline">
                  Sign in instead
                </a>
              </p>
            </form>
          )}
      </div>
    </AuthLayout>
  );
}
