import { Handlers, PageProps } from "$fresh/server.ts";
import AuthLayout from "../components/AuthLayout.tsx";
import PasswordInput from "../islands/PasswordInput.tsx";
import {
  AUTH_COPY,
  type AuthLang,
  DEFAULT_AUTH_LANG,
  getAuthLangFromCookie,
  SUPPORTED_AUTH_LANGS,
} from "../utils/auth_locale.ts";
import { SECTORS } from "../utils/sectors.ts";
import CountryPhoneIsland from "../islands/CountryPhoneIsland.tsx";

type SignupData = {
  redirect?: string;
  currentLang?: AuthLang;
};

export const handler: Handlers<SignupData> = {
  GET(req, ctx) {
    const url = new URL(req.url);
    const redirect = url.searchParams.get("redirect") || "";
    const headerLang = req.headers.get("x-user-lang") ||
      req.headers.get("x-tenant-lang") || req.headers.get("x-cookie-lang") ||
      req.headers.get("x-default-lang");
    const currentLang =
      headerLang && SUPPORTED_AUTH_LANGS.some((l) => l.code === headerLang)
        ? (headerLang as AuthLang)
        : getAuthLangFromCookie(req.headers.get("cookie"));
    return ctx.render({ redirect, currentLang });
  },
};

// SSO button — shared with login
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
      class="flex items-center justify-center gap-3 w-full px-4 py-3 rounded-xl border border-border/50 bg-background hover:bg-muted/60 hover:border-border transition-all duration-200 font-semibold text-sm text-foreground"
    >
      {icon}
      <span>{label}</span>
    </a>
  );
}

export default function Signup({ data }: PageProps<SignupData>) {
  const { redirect, currentLang } = data || {};
  const copy = AUTH_COPY[currentLang ?? DEFAULT_AUTH_LANG];

  return (
    <AuthLayout
      title={copy.createAccount}
      subtitle={copy.createAccountSubtitle}
      mode="signup"
    >
      <div class="space-y-7">
        {/* Header */}
        <div class="space-y-1.5">
          <div class="flex items-center justify-between">
            <h1 class="text-3xl font-serif font-black tracking-tight text-foreground">
              {copy.registerHeading}
            </h1>
            <a
              href="/login"
              class="text-[11px] font-bold text-primary hover:underline uppercase tracking-widest flex items-center gap-1"
            >
              <svg
                class="w-3 h-3"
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
              {copy.backToLogin}
            </a>
          </div>
          <p class="text-sm text-muted-foreground">
            {copy.createAccountSubtitle}
          </p>
        </div>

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
              {copy.orRegisterWithEmail}
            </span>
          </div>
        </div>

        {/* Registration form */}
        <form method="POST" action="/api/auth/signup" class="space-y-5">
          {redirect && <input type="hidden" name="redirect" value={redirect} />}

          {/* Name row */}
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <label
                for="first_name"
                class="block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground"
              >
                {copy.firstNameLabel}
              </label>
              <input
                type="text"
                id="first_name"
                name="first_name"
                required
                placeholder="Jane"
                class="block w-full px-4 py-3 bg-background border border-border/50 rounded-xl text-foreground text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 transition-all placeholder:text-muted-foreground/40"
              />
            </div>
            <div class="space-y-2">
              <label
                for="last_name"
                class="block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground"
              >
                {copy.lastNameLabel}
              </label>
              <input
                type="text"
                id="last_name"
                name="last_name"
                required
                placeholder="Doe"
                class="block w-full px-4 py-3 bg-background border border-border/50 rounded-xl text-foreground text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 transition-all placeholder:text-muted-foreground/40"
              />
            </div>
          </div>

          {/* Organization */}
          <div class="space-y-2">
            <label
              for="org_name"
              class="block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground"
            >
              {copy.companyNameLabel}
            </label>
            <input
              type="text"
              id="org_name"
              name="org_name"
              required
              placeholder="Ministry of Education"
              class="block w-full px-4 py-3 bg-background border border-border/50 rounded-xl text-foreground text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 transition-all placeholder:text-muted-foreground/40"
            />
          </div>

          {/* Sector + Country */}
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <label
                for="sector"
                class="block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground"
              >
                {copy.sectorLabel}
              </label>
              <div class="relative">
                <select
                  id="sector"
                  name="sector"
                  required
                  class="block w-full px-4 py-3 bg-background border border-border/50 rounded-xl text-foreground text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 transition-all appearance-none"
                >
                  <option value="" disabled selected>
                    {copy.selectSectorPlaceholder}
                  </option>
                  {SECTORS.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
                <div class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted-foreground">
                  <svg
                    class="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </div>
              </div>
            </div>
            <div class="space-y-2">
              <label
                for="country"
                class="block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground"
              >
                {copy.countryLabel}
              </label>
              <CountryPhoneIsland
                countryInputId="country"
                phoneInputId="phone"
              />
            </div>
          </div>

          {/* Email + Phone */}
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <label
                for="email"
                class="block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground"
              >
                {copy.workEmailLabel}
              </label>
              <input
                type="email"
                id="email"
                name="email"
                required
                placeholder="you@org.com"
                class="block w-full px-4 py-3 bg-background border border-border/50 rounded-xl text-foreground text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 transition-all placeholder:text-muted-foreground/40"
              />
            </div>
            <div class="space-y-2">
              <label
                for="phone"
                class="block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground"
              >
                {copy.phoneLabel}
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                required
                placeholder="+254 700 000 000"
                class="block w-full px-4 py-3 bg-background border border-border/50 rounded-xl text-foreground text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 transition-all placeholder:text-muted-foreground/40"
              />
            </div>
          </div>

          {/* Passwords */}
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <label
                for="password"
                class="block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground"
              >
                {copy.passwordLabel}
              </label>
              <PasswordInput id="password" name="password" required />
            </div>
            <div class="space-y-2">
              <label
                for="confirm_password"
                class="block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground"
              >
                {copy.confirmPasswordLabel}
              </label>
              <PasswordInput
                id="confirm_password"
                name="confirm_password"
                required
              />
            </div>
          </div>

          {/* Terms */}
          <div class="flex items-start gap-3 pt-1">
            <input
              type="checkbox"
              id="terms"
              required
              class="mt-0.5 accent-primary w-4 h-4"
            />
            <label
              for="terms"
              class="text-xs text-muted-foreground leading-relaxed"
            >
              {copy.termsAgreementPrefix}
              <a
                href="/terms"
                class="text-primary font-bold hover:underline"
                target="_blank"
              >
                {copy.termsAgreementLink}
              </a>
              {copy.termsAgreementSuffix}
            </label>
          </div>

          <button
            type="submit"
            class="btn w-full rounded-xl py-3.5 text-sm font-bold shadow-[0_0_30px_rgba(var(--primary),0.25)] hover:scale-[1.01] transition-all duration-200"
          >
            {copy.signUpButton}
          </button>

          <p class="text-center text-sm text-muted-foreground">
            {copy.alreadyAccountText}{" "}
            <a href="/login" class="text-primary font-bold hover:underline">
              {copy.signInLinkText}
            </a>
          </p>
        </form>
      </div>
    </AuthLayout>
  );
}
