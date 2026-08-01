import { Handlers } from "$fresh/server.ts";
import AuthLayout from "../components/AuthLayout.tsx";
import PasswordInput from "../islands/PasswordInput.tsx";
import {
  AUTH_COPY,
  type AuthLang,
  DEFAULT_AUTH_LANG,
  getAuthLangFromCookie,
  SUPPORTED_AUTH_LANGS,
} from "../utils/auth_locale.ts";
import {
  findValidToken,
  markTokenUsed,
} from "../../database/models/password_reset.ts";
import { updateUser } from "../../database/models/user.ts";
import { hashPassword } from "../../utils/auth.ts";

export const handler: Handlers = {
  GET(req, ctx) {
    const url = new URL(req.url);
    const token = url.searchParams.get("token") || "";
    const headerLang = req.headers.get("x-user-lang") ||
      req.headers.get("x-tenant-lang") || req.headers.get("x-cookie-lang") ||
      req.headers.get("x-default-lang");
    const currentLang =
      headerLang && SUPPORTED_AUTH_LANGS.some((l) => l.code === headerLang)
        ? (headerLang as AuthLang)
        : getAuthLangFromCookie(req.headers.get("cookie"));
    return ctx.render({ token, currentLang });
  },

  async POST(req, ctx) {
    const form = await req.formData();
    const token = (form.get("token") || "").toString();
    const password = (form.get("password") || "").toString();

    if (!token || !password) {
      return new Response("Missing token or password", { status: 400 });
    }

    const record = await findValidToken(token);
    if (!record) {
      return ctx.render({
        token,
        error:
          "This reset link has expired or already been used. Please request a new one.",
        currentLang: DEFAULT_AUTH_LANG,
      });
    }

    const password_hash = await hashPassword(password);
    await updateUser(record.user_id, { password_hash });
    await markTokenUsed(record.id);

    return new Response(null, {
      status: 303,
      headers: { Location: "/login?reset=1" },
    });
  },
};

export default function Reset(
  { data }: {
    data: {
      token?: string;
      error?: string;
      lang?: string;
      currentLang?: string;
    };
  },
) {
  const currentLang: AuthLang = (data.currentLang as AuthLang | undefined) ??
    DEFAULT_AUTH_LANG;
  const _copy = AUTH_COPY[currentLang];
  const token: string = data.token || "";
  const error: string = data.error || "";
  const noToken = !token;

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose something secure you haven't used before."
      mode="login"
    >
      <div class="space-y-8">
        {/* Header */}
        <div class="space-y-2">
          <h1 class="text-3xl font-serif font-black tracking-tight text-foreground">
            {noToken ? "Invalid reset link." : "Set a new password."}
          </h1>
          <p class="text-sm text-muted-foreground leading-relaxed">
            {noToken
              ? "This link is missing a reset token. Please request a new password reset from the login page."
              : "Almost there. Choose a strong password and you'll be signed in immediately after."}
          </p>
        </div>

        {/* Error from expired/used token */}
        {error && (
          <div class="flex items-start gap-3 bg-rose-500/10 border border-rose-500/20 p-4 rounded-xl">
            <svg
              class="w-4 h-4 text-rose-500 shrink-0 mt-0.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <div>
              <p class="text-sm font-bold text-rose-500 mb-1">Link expired</p>
              <p class="text-xs text-rose-500/80 leading-relaxed">{error}</p>
              <a
                href="/forgot"
                class="inline-block mt-3 text-xs font-bold text-primary hover:underline"
              >
                Request a new reset link →
              </a>
            </div>
          </div>
        )}

        {/* No token — just a CTA back to forgot */}
        {noToken && !error && (
          <div class="space-y-4">
            <div class="rounded-2xl border border-border/25 bg-background/60 p-5 text-center space-y-4">
              <p class="text-4xl">🔗</p>
              <p class="text-sm text-muted-foreground">
                Reset links are only valid for{" "}
                <strong class="text-foreground">1 hour</strong>{" "}
                and can only be used once.
              </p>
              <a
                href="/forgot"
                class="btn w-full rounded-xl py-3.5 text-sm font-bold inline-block text-center"
              >
                Request a new reset link
              </a>
            </div>
            <p class="text-center text-sm text-muted-foreground">
              Remembered it?{" "}
              <a href="/login" class="text-primary font-bold hover:underline">
                Sign in instead
              </a>
            </p>
          </div>
        )}

        {/* The actual reset form — only shown when token exists and no error */}
        {token && !error && (
          <form method="POST" class="space-y-5">
            <input type="hidden" name="token" value={token} />

            <div class="space-y-2">
              <label
                for="password"
                class="block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground"
              >
                New password
              </label>
              <PasswordInput id="password" name="password" required />
              <p class="text-[11px] text-muted-foreground pl-1">
                Use at least 8 characters with a mix of letters and numbers.
              </p>
            </div>

            {/* Password strength hints */}
            <div class="rounded-xl border border-border/20 bg-background/50 p-4 space-y-2">
              <p class="text-[9px] uppercase tracking-widest text-muted-foreground font-bold mb-3">
                Good password tips
              </p>
              {[
                "At least 8 characters long",
                "Mix of uppercase and lowercase letters",
                "Include at least one number or symbol",
                "Don't reuse a previous password",
              ].map((tip) => (
                <div key={tip} class="flex items-center gap-2.5">
                  <div class="w-1.5 h-1.5 rounded-full bg-primary/40 shrink-0" />
                  <p class="text-xs text-muted-foreground">{tip}</p>
                </div>
              ))}
            </div>

            <button
              type="submit"
              class="btn w-full rounded-xl py-3.5 text-sm font-bold shadow-[0_0_30px_rgba(var(--primary),0.25)] hover:scale-[1.01] transition-all duration-200"
            >
              Set new password & sign in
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
