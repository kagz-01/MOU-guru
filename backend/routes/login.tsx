import { Handlers, PageProps } from "$fresh/server.ts";
import { authenticateUser, createJWT } from "../../utils/auth.ts";
import AuthLayout from "../components/AuthLayout.tsx";
import ScrollReveal from "../islands/ScrollReveal.tsx";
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

export default function Login({ data }: PageProps<LoginData>) {
  const { error, redirect, currentLang } = data;
  const copy = AUTH_COPY[currentLang ?? DEFAULT_AUTH_LANG];

  return (
    <AuthLayout title={copy.welcomeBack} subtitle={copy.welcomeBackSubtitle}>
      <ScrollReveal animation="slide-up">
        <div class="glass-card p-8 md:p-10 shadow-2xl border border-primary/20 bg-background rounded-[2.5rem] relative">
          {/* "Feel free to register" floating card */}
          <div class="absolute -right-4 -top-8 bg-primary text-primary-foreground p-4 rounded-2xl shadow-xl transform rotate-6 hover:rotate-0 transition-transform hidden lg:block w-48 text-center z-20">
            <p class="text-sm font-bold mb-1">{copy.newHereTitle}</p>
            <a
              href="/signup"
              class="text-xs underline font-medium hover:text-white/80"
            >
              {copy.newHereLink}
            </a>
          </div>

          <div class="space-y-4 mb-8">
            <h1 class="text-3xl md:text-4xl font-serif font-black tracking-tight leading-none text-foreground">
              {copy.signInHeading}
            </h1>
            <p class="text-sm font-bold text-muted-foreground uppercase tracking-widest">
              {copy.signInInstruction}
            </p>
          </div>

          {error && (
            <div class="bg-red-500/10 border border-red-500/30 text-red-500 px-6 py-4 rounded-xl font-bold text-sm mb-6">
              {error}
            </div>
          )}

          {/* SSO Buttons */}
          <div class="space-y-3 mb-6">
            <a
              href="/api/auth/google"
              class="flex items-center justify-center gap-3 w-full px-4 py-3 rounded-xl border border-border hover:bg-muted transition-colors font-bold text-sm text-foreground"
            >
              <svg class="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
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
              {copy.googleButton}
            </a>

            <a
              href="/api/auth/microsoft"
              class="flex items-center justify-center gap-3 w-full px-4 py-3 rounded-xl border border-border hover:bg-muted transition-colors font-bold text-sm text-foreground"
            >
              <svg class="w-5 h-5 flex-shrink-0" viewBox="0 0 23 23">
                <rect x="1" y="1" width="10" height="10" fill="#f25022" />
                <rect x="12" y="1" width="10" height="10" fill="#7fba00" />
                <rect x="1" y="12" width="10" height="10" fill="#00a4ef" />
                <rect x="12" y="12" width="10" height="10" fill="#ffb900" />
              </svg>
              {copy.microsoftButton}
            </a>

            <a
              href="/api/auth/apple"
              class="flex items-center justify-center gap-3 w-full px-4 py-3 rounded-xl border border-border hover:bg-muted transition-colors font-bold text-sm text-foreground"
            >
              <svg
                class="w-5 h-5 flex-shrink-0"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
              </svg>
              {copy.appleButton}
            </a>
          </div>

          {/* Divider */}
          <div class="relative mb-6">
            <div class="absolute inset-0 flex items-center">
              <div class="w-full border-t border-border" />
            </div>
            <div class="relative flex justify-center text-xs">
              <span class="bg-background px-4 text-muted-foreground font-bold uppercase tracking-widest">
                {copy.orContinueWithEmail}
              </span>
            </div>
          </div>

          <form method="POST" class="space-y-5">
            {redirect && (
              <input type="hidden" name="redirect" value={redirect} />
            )}
            <div class="space-y-2">
              <label
                for="email"
                class="block text-xs font-bold uppercase tracking-widest text-muted-foreground"
              >
                {copy.emailAddressLabel}
              </label>
              <input
                type="email"
                id="email"
                name="email"
                required
                class="block w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                placeholder="protocol@institution.edu"
              />
            </div>

            <div class="space-y-2">
              <label
                for="password"
                class="block text-xs font-bold uppercase tracking-widest text-muted-foreground"
              >
                {copy.passwordLabel}
              </label>
              <PasswordInput id="password" name="password" required={true} />
              <div class="text-right mt-1">
                <a
                  href="/forgot"
                  class="text-xs font-bold text-primary hover:underline"
                >
                  {copy.forgotPassword}
                </a>
              </div>
            </div>

            <button
              type="submit"
              class="btn rounded-xl w-full py-3 mt-2 shadow-lg shadow-primary/20 bg-foreground text-background hover:bg-foreground/90 font-bold"
            >
              Sign In
            </button>

            <div class="mt-4 text-center lg:hidden">
              <p class="text-sm text-muted-foreground">
                {copy.noAccountText}{" "}
                <a
                  href="/signup"
                  class="text-primary font-bold hover:underline"
                >
                  {copy.signUpLink}
                </a>
              </p>
            </div>
          </form>
        </div>
      </ScrollReveal>
    </AuthLayout>
  );
}
