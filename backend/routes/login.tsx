import { Handlers, PageProps } from "$fresh/server.ts";
import { authenticateUser, createJWT } from "../../utils/auth.ts";
import AuthLayout from "../components/AuthLayout.tsx";
import PasswordInput from "../islands/PasswordInput.tsx";
import {
  AUTH_COPY,
  type AuthLang,
  DEFAULT_AUTH_LANG,
  getAuthLangFromCookie,
  SUPPORTED_AUTH_LANGS,
} from "../utils/auth_locale.ts";

type LoginData = {
  error?: string;
  redirect?: string;
  currentLang?: AuthLang;
};

export const handler: Handlers<LoginData> = {
  GET(req, ctx) {
    const url = new URL(req.url);
    const redirect = url.searchParams.get("redirect") || "";
    const error = url.searchParams.get("error") === "oauth_failed"
      ? "OAuth sign-in failed. Please try again."
      : "";
    const headerLang = req.headers.get("x-user-lang") ||
      req.headers.get("x-tenant-lang") || req.headers.get("x-cookie-lang") ||
      req.headers.get("x-default-lang");
    const currentLang =
      headerLang && SUPPORTED_AUTH_LANGS.some((l) => l.code === headerLang)
        ? (headerLang as AuthLang)
        : getAuthLangFromCookie(req.headers.get("cookie"));
    return ctx.render({ redirect, error, currentLang });
  },

  async POST(req, ctx) {
    const form = await req.formData();
    const email = form.get("email")?.toString() || "";
    const password = form.get("password")?.toString() || "";

    const user = await authenticateUser(email, password);

    if (!user) {
      const redirect = form.get("redirect")?.toString() || "";
      return ctx.render({ error: "Invalid email or password", redirect });
    }

    const token = await createJWT(user);
    const redirectTo = form.get("redirect")?.toString() || "/dashboard";
    const safeRedirect = redirectTo.startsWith("/") ? redirectTo : "/dashboard";

    const headers = new Headers();
    headers.set("Location", safeRedirect);
    headers.set(
      "Set-Cookie",
      `auth_token=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400`,
    );

    return new Response("", { status: 303, headers });
  },
};

// Reusable SSO button
function SSOButton(
  { href, icon, label }: {
    href: string;
    icon: preact.JSX.Element;
    label: string;
  },
) {
  return (
    <a
      href={href}
      class="flex items-center justify-center gap-3 w-full px-4 py-3 rounded-xl border border-border/50 bg-background hover:bg-muted/60 hover:border-border transition-all duration-200 font-semibold text-sm text-foreground group"
    >
      {icon}
      <span>{label}</span>
    </a>
  );
}

export default function Login({ data }: PageProps<LoginData>) {
  const { error, redirect, currentLang } = data;
  const copy = AUTH_COPY[currentLang ?? DEFAULT_AUTH_LANG];

  return (
    <AuthLayout
      title={copy.welcomeBack}
      subtitle={copy.welcomeBackSubtitle}
      mode="login"
    >
      <div class="space-y-8">
        {/* Header */}
        <div class="space-y-2">
          <h1 class="text-3xl font-serif font-black tracking-tight text-foreground">
            {copy.signInHeading}
          </h1>
          <p class="text-sm text-muted-foreground">
            {copy.signInInstruction}
          </p>
        </div>

        {/* Error alert */}
        {error && (
          <div class="flex items-center gap-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 px-4 py-3 rounded-xl text-sm font-bold">
            <svg
              class="w-4 h-4 shrink-0"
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
            {error}
          </div>
        )}

        {/* SSO */}
        <div class="space-y-2.5">
          <SSOButton
            href="/api/auth/google"
            label={copy.googleButton}
            icon={
              <svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
            }
          />
          <SSOButton
            href="/api/auth/microsoft"
            label={copy.microsoftButton}
            icon={
              <svg class="w-5 h-5 shrink-0" viewBox="0 0 23 23">
                <rect x="1" y="1" width="10" height="10" fill="#f25022" />
                <rect x="12" y="1" width="10" height="10" fill="#7fba00" />
                <rect x="1" y="12" width="10" height="10" fill="#00a4ef" />
                <rect x="12" y="12" width="10" height="10" fill="#ffb900" />
              </svg>
            }
          />
        </div>

        {/* Divider */}
        <div class="relative">
          <div class="absolute inset-0 flex items-center">
            <div class="w-full border-t border-border/40" />
          </div>
          <div class="relative flex justify-center">
            <span class="bg-background px-4 text-[10px] uppercase tracking-widest font-bold text-muted-foreground/60">
              {copy.orContinueWithEmail}
            </span>
          </div>
        </div>

        {/* Email/Password form */}
        <form method="POST" class="space-y-5">
          {redirect && <input type="hidden" name="redirect" value={redirect} />}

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
              placeholder="you@organization.com"
              class="block w-full px-4 py-3.5 bg-background border border-border/50 rounded-xl text-foreground text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 transition-all placeholder:text-muted-foreground/40"
            />
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <label
                for="password"
                class="block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground"
              >
                {copy.passwordLabel}
              </label>
              <a
                href="/forgot"
                class="text-[10px] font-bold text-primary hover:underline uppercase tracking-widest"
              >
                {copy.forgotPassword}
              </a>
            </div>
            <PasswordInput id="password" name="password" required />
          </div>

          <button
            type="submit"
            class="btn w-full rounded-xl py-3.5 text-sm font-bold shadow-[0_0_30px_rgba(var(--primary),0.25)] hover:scale-[1.01] transition-all duration-200 mt-1"
          >
            Sign in to workspace
          </button>
        </form>

        {/* Signup link */}
        <p class="text-center text-sm text-muted-foreground">
          {copy.noAccountText}{" "}
          <a href="/signup" class="text-primary font-bold hover:underline">
            {copy.signUpLink}
          </a>
        </p>
      </div>
    </AuthLayout>
  );
}
