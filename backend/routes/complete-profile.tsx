import { Handlers, PageProps } from "$fresh/server.ts";
import { verifyJWT } from "../../utils/auth.ts";
import AuthLayout from "../components/AuthLayout.tsx";
import {
  AUTH_COPY,
  type AuthLang,
  DEFAULT_AUTH_LANG,
  getAuthLangFromCookie,
  SUPPORTED_AUTH_LANGS,
} from "../utils/auth_locale.ts";
import { SECTORS } from "../utils/sectors.ts";

type ProfileData = {
  error?: string;
  required?: boolean;
  currentLang?: AuthLang;
};

export const handler: Handlers<ProfileData> = {
  GET(req, ctx) {
    const url = new URL(req.url);
    const required = url.searchParams.get("required") === "1";
    const error = url.searchParams.get("error") === "profile_update_failed"
      ? "Could not update profile. Please try again."
      : "";
    const headerLang = req.headers.get("x-user-lang") ||
      req.headers.get("x-tenant-lang") || req.headers.get("x-cookie-lang") ||
      req.headers.get("x-default-lang");
    const currentLang =
      headerLang && SUPPORTED_AUTH_LANGS.some((l) => l.code === headerLang)
        ? (headerLang as AuthLang)
        : getAuthLangFromCookie(req.headers.get("cookie"));
    return ctx.render({ error, required, currentLang });
  },

  async POST(req, ctx) {
    const form = await req.formData();
    const orgName = form.get("org_name")?.toString() || "";
    const industry = form.get("industry")?.toString() || "";
    const country = form.get("country")?.toString() || "";

    if (!orgName || !industry || !country) {
      const url = new URL(req.url);
      const required = url.searchParams.get("required") === "1";
      const headerLang = req.headers.get("x-user-lang") ||
        req.headers.get("x-tenant-lang") || req.headers.get("x-cookie-lang") ||
        req.headers.get("x-default-lang");
      const currentLang = headerLang && SUPPORTED_AUTH_LANGS.some((l) =>
          l.code === headerLang
        )
        ? (headerLang as AuthLang)
        : getAuthLangFromCookie(req.headers.get("cookie"));
      return ctx.render({
        error: "All fields are required",
        required,
        currentLang,
      });
    }

    // TODO: Update tenant with orgName, industry, country
    // For now, redirect to dashboard
    return new Response("", {
      status: 303,
      headers: { Location: "/dashboard" },
    });
  },
};

export default function CompleteProfile(
  { data }: PageProps<ProfileData>,
) {
  const { error, required, currentLang } = data;
  const copy = AUTH_COPY[currentLang ?? DEFAULT_AUTH_LANG];

  return (
    <AuthLayout
      title="Complete Your Profile"
      subtitle="Just a few more details to get started"
      mode="signup"
    >
      <div class="space-y-7">
        <div class="space-y-1.5">
          <h1 class="text-3xl font-serif font-black tracking-tight text-foreground">
            Complete Your Profile
          </h1>
          <p class="text-sm text-muted-foreground">
            {required
              ? "Please complete your workspace details to continue."
              : "Add some details about your organization."}
          </p>
        </div>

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

        <form method="POST" class="space-y-5">
          <div class="space-y-2">
            <label
              for="org_name"
              class="block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground"
            >
              Organization Name
            </label>
            <input
              type="text"
              id="org_name"
              name="org_name"
              required
              placeholder="TechVentures Ltd"
              class="block w-full px-4 py-3.5 bg-background border border-border/50 rounded-xl text-foreground text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 transition-all placeholder:text-muted-foreground/40"
            />
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <label
                for="industry"
                class="block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground"
              >
                Industry
              </label>
              <div class="relative">
                <select
                  id="industry"
                  name="industry"
                  required
                  class="block w-full px-4 py-3 bg-background border border-border/50 rounded-xl text-foreground text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 transition-all appearance-none"
                >
                  <option value="" disabled selected>
                    Select sector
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
                Country
              </label>
              <input
                type="text"
                id="country"
                name="country"
                required
                placeholder="Kenya"
                class="block w-full px-4 py-3 bg-background border border-border/50 rounded-xl text-foreground text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 transition-all placeholder:text-muted-foreground/40"
              />
            </div>
          </div>

          <button
            type="submit"
            class="btn w-full rounded-xl py-3.5 text-sm font-bold shadow-[0_0_30px_rgba(var(--primary),0.25)] hover:scale-[1.01] transition-all duration-200 mt-1"
          >
            Save & Continue
          </button>
        </form>
      </div>
    </AuthLayout>
  );
}
