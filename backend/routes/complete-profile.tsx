// routes/complete-profile.tsx
// Post-SSO onboarding: allows new OAuth users to complete their organization details.
// When ?required=1 is present, the skip button is hidden and they MUST complete their profile.
import { Handlers, PageProps } from "$fresh/server.ts";
import { verifyJWT } from "../../utils/auth.ts";
import { updateTenant } from "../../database/models/tenant.ts";
import AuthLayout from "../components/AuthLayout.tsx";

type ProfileData = {
  error?: string;
  required?: boolean;
};

export const handler: Handlers<ProfileData> = {
  GET(req, ctx) {
    const url = new URL(req.url);
    const required = url.searchParams.get("required") === "1";
    return ctx.render({ required });
  },

  async POST(req, ctx) {
    const cookies = req.headers.get("cookie") || "";
    const tokenMatch = cookies.match(/auth_token=([^;]+)/);
    if (!tokenMatch) {
      return new Response("", { status: 303, headers: { Location: "/login" } });
    }

    const payload = await verifyJWT(tokenMatch[1]);
    if (!payload) {
      return new Response("", { status: 303, headers: { Location: "/login" } });
    }

    const form = await req.formData();
    const org_name = (form.get("org_name") || "").toString().trim();
    const industry = (form.get("sector") || "").toString().trim();
    const country = (form.get("country") || "").toString().trim();
    const phone = (form.get("phone") || "").toString().trim();
    const required = form.get("required")?.toString() === "1";

    if (!org_name) {
      return ctx.render({ error: "Organization name is required.", required });
    }

    const tenantId = payload.tenant_id as string;

    try {
      await updateTenant(tenantId, {
        name: org_name,
        industry,
        country,
        contact_phone: phone,
      });

      return new Response("", {
        status: 303,
        headers: { Location: "/dashboard" },
      });
    } catch {
      return ctx.render({
        error: "Failed to save profile. Please try again.",
        required,
      });
    }
  },
};

export default function CompleteProfile({ data }: PageProps<ProfileData>) {
  const { error, required } = data;

  return (
    <AuthLayout
      title="You're almost in!"
      subtitle="Just a few details about your organization to personalize your workspace."
    >
      <div class="glass-card p-8 md:p-10 shadow-2xl border border-primary/20 bg-background rounded-[2.5rem] relative overflow-hidden">
        {/* Ambient glow */}
        <div class="absolute -top-20 -right-20 w-64 h-64 bg-primary/10 rounded-full blur-[80px] pointer-events-none" />

        <div class="relative z-10">
          <div class="mb-8">
            {required
              ? (
                <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-black uppercase tracking-widest mb-4">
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
                      d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
                    />
                  </svg>
                  Profile Setup Required
                </div>
              )
              : (
                <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest mb-4">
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
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  Account Created
                </div>
              )}
            <h1 class="text-3xl font-serif font-black tracking-tight text-foreground mb-2">
              Complete Your Profile
            </h1>
            <p class="text-sm text-muted-foreground">
              {required
                ? "We need a few details before you can access your workspace."
                : "This helps us tailor MOU-Guru to your organization. You can update this anytime."}
            </p>
          </div>

          {error && (
            <div class="bg-red-500/10 border border-red-500/30 text-red-400 px-6 py-4 rounded-2xl font-bold text-sm mb-8 flex items-center gap-3">
              <svg
                class="w-4 h-4 flex-shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              {error}
            </div>
          )}

          <form method="POST" class="space-y-5">
            <input type="hidden" name="required" value={required ? "1" : "0"} />

            <div class="space-y-2 group">
              <label
                for="org_name"
                class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors pl-4"
              >
                Organization / Company Name *
              </label>
              <input
                type="text"
                id="org_name"
                name="org_name"
                required
                class="block w-full px-6 py-4 bg-background/40 border border-border/30 rounded-full text-foreground font-bold focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 focus:bg-background/60 transition-all shadow-inner"
                placeholder="Ministry of Foreign Affairs"
              />
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div class="space-y-2 group">
                <label
                  for="sector"
                  class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors pl-4"
                >
                  Sector
                </label>
                <div class="relative">
                  <select
                    id="sector"
                    name="sector"
                    class="block w-full px-6 py-4 bg-background/40 border border-border/30 rounded-full text-foreground font-bold focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 transition-all appearance-none shadow-inner"
                  >
                    <option value="">Select Sector</option>
                    <option value="government">
                      Government / Public Sector
                    </option>
                    <option value="university">University / Academic</option>
                    <option value="corporate">Corporate / Enterprise</option>
                    <option value="ngo">NGO / Non-Profit</option>
                    <option value="healthcare">Healthcare</option>
                    <option value="legal">Legal / Law Firm</option>
                    <option value="startup">Startup / SME</option>
                  </select>
                  <div class="pointer-events-none absolute inset-y-0 right-5 flex items-center text-muted-foreground">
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

              <div class="space-y-2 group">
                <label
                  for="country"
                  class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors pl-4"
                >
                  Country
                </label>
                <input
                  type="hidden"
                  id="country_hidden"
                  name="country"
                  value="KE"
                  class="block w-full px-6 py-4 bg-background/40 border border-border/30 rounded-full text-foreground font-bold focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 transition-all shadow-inner"
                />
                <input
                  type="text"
                  id="country_display"
                  name="country_display"
                  readonly
                  class="block w-full px-6 py-4 bg-background/40 border border-border/30 rounded-full text-foreground font-bold focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 transition-all shadow-inner cursor-default"
                  value="Kenya"
                />
              </div>
            </div>

            <div class="space-y-2 group">
              <label
                for="phone"
                class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors pl-4"
              >
                Phone Number
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                inputmode="numeric"
                pattern="^(\+254|0)[1-9]\d{8}$"
                class="block w-full px-6 py-4 bg-background/40 border border-border/30 rounded-full text-foreground font-bold focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 transition-all shadow-inner"
                oninput="this.value=this.value.replace(/\D/g,'')"
                onfocus="this.value=(!this.value||this.value==='+254'?'+254':this.value.replace(/\D/g,''))"
                onblur="if(!this.value.replace(/\D/g,'').length)this.value=''"
                placeholder="+254"
                required
              />
            </div>

            <div class="flex flex-col sm:flex-row gap-3 pt-4">
              <button
                type="submit"
                class="flex-1 py-4 px-8 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-black text-sm shadow-lg shadow-primary/20 transition-all hover:shadow-xl hover:shadow-primary/30 flex items-center justify-center gap-2"
              >
                <svg
                  class="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2.5"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                Save & Continue to Dashboard
              </button>
              {!required && (
                <a
                  href="/dashboard"
                  class="flex-1 text-center py-4 px-6 rounded-full border border-border/30 text-muted-foreground hover:bg-muted/50 hover:text-foreground font-bold transition-colors text-sm"
                >
                  Skip for now →
                </a>
              )}
            </div>
          </form>
        </div>
      </div>
    </AuthLayout>
  );
}
