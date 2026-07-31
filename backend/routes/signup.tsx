import { Handlers, PageProps } from "$fresh/server.ts";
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

export default function Signup({ data }: PageProps<SignupData>) {
  const { redirect, currentLang } = data || {};
  const copy = AUTH_COPY[currentLang ?? DEFAULT_AUTH_LANG];

  return (
    <AuthLayout
      title={copy.createAccount}
      subtitle={copy.createAccountSubtitle}
    >
      <ScrollReveal animation="slide-up">
        <div class="glass-card p-8 md:p-10 shadow-2xl border border-primary/20 bg-background rounded-[2.5rem]">
          <div class="flex justify-between items-center mb-6">
            <h1 class="text-3xl md:text-4xl font-serif font-black tracking-tight leading-none text-foreground">
              {copy.registerHeading}
            </h1>
            <a
              href="/login"
              class="text-xs font-bold text-primary hover:underline flex items-center gap-1"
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
                  stroke-width="3"
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              {copy.backToLogin}
            </a>
          </div>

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
                {copy.orRegisterWithEmail}
              </span>
            </div>
          </div>

          <form
            method="POST"
            action="/api/auth/signup"
            class="space-y-5"
          >
            {redirect && (
              <input type="hidden" name="redirect" value={redirect} />
            )}

            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div class="space-y-2">
                <label
                  for="first_name"
                  class="block text-xs font-bold uppercase tracking-widest text-muted-foreground"
                >
                  {copy.firstNameLabel}
                </label>
                <input
                  type="text"
                  id="first_name"
                  name="first_name"
                  required
                  class="block w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                  placeholder="Jane"
                />
              </div>
              <div class="space-y-2">
                <label
                  for="last_name"
                  class="block text-xs font-bold uppercase tracking-widest text-muted-foreground"
                >
                  {copy.lastNameLabel}
                </label>
                <input
                  type="text"
                  id="last_name"
                  name="last_name"
                  required
                  class="block w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                  placeholder="Doe"
                />
              </div>
            </div>

            <div class="space-y-2">
              <label
                for="org_name"
                class="block text-xs font-bold uppercase tracking-widest text-muted-foreground"
              >
                {copy.companyNameLabel}
              </label>
              <input
                type="text"
                id="org_name"
                name="org_name"
                required
                class="block w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                placeholder="Ministry of Education"
              />
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div class="space-y-2">
                <label
                  for="sector"
                  class="block text-xs font-bold uppercase tracking-widest text-muted-foreground"
                >
                  {copy.sectorLabel}
                </label>
                <div class="relative">
                  <select
                    id="sector"
                    name="sector"
                    required
                    class="block w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all appearance-none"
                  >
                    <option value="" disabled selected>
                      {copy.selectSectorPlaceholder}
                    </option>
                    {SECTORS.map((s) => (
                      <option value={s.value}>{s.label}</option>
                    ))}
                  </select>
                  <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-muted-foreground">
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
                  class="block text-xs font-bold uppercase tracking-widest text-muted-foreground"
                >
                  {copy.countryLabel}
                </label>
                <CountryPhoneIsland
                  countryInputId="country"
                  phoneInputId="phone"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div class="space-y-2">
                <label
                  for="email"
                  class="block text-xs font-bold uppercase tracking-widest text-muted-foreground"
                >
                  {copy.workEmailLabel}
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
                  for="phone"
                  class="block text-xs font-bold uppercase tracking-widest text-muted-foreground"
                >
                  {copy.phoneLabel}
                </label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  required
                  class="block w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                  placeholder="+254 700 000 000"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div class="space-y-2">
                <label
                  for="password"
                  class="block text-xs font-bold uppercase tracking-widest text-muted-foreground"
                >
                  {copy.passwordLabel}
                </label>
                <PasswordInput id="password" name="password" required={true} />
              </div>
              <div class="space-y-2">
                <label
                  for="confirm_password"
                  class="block text-xs font-bold uppercase tracking-widest text-muted-foreground"
                >
                  {copy.confirmPasswordLabel}
                </label>
                <PasswordInput
                  id="confirm_password"
                  name="confirm_password"
                  required={true}
                />
              </div>
            </div>

            <div class="pt-2 flex items-start gap-3">
              <input
                type="checkbox"
                id="terms"
                required
                class="mt-1 accent-primary"
              />
              <label for="terms" class="text-xs text-muted-foreground">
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
              class="btn rounded-xl w-full py-3 mt-2 shadow-lg shadow-primary/20 bg-foreground text-background hover:bg-foreground/90 font-bold"
            >
              {copy.signUpButton}
            </button>

            <p class="text-center text-sm text-muted-foreground mt-4">
              {copy.alreadyAccountText}{" "}
              <a href="/login" class="text-primary font-bold hover:underline">
                {copy.signInLinkText}
              </a>
            </p>
          </form>
        </div>
      </ScrollReveal>
    </AuthLayout>
  );
}
