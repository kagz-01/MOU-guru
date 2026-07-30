// routes/complete-profile.tsx
// Post-SSO onboarding: allows new OAuth users to complete their organization details.
// Shows a "Skip for now" button to go directly to dashboard.
import { Handlers, PageProps } from "$fresh/server.ts";
import { verifyJWT } from "../../utils/auth.ts";
import { updateUser } from "../../database/models/user.ts";
import { updateTenant } from "../../database/models/tenant.ts";
import AuthLayout from "../components/AuthLayout.tsx";

type ProfileData = {
  error?: string;
};

export const handler: Handlers<ProfileData> = {
  GET(req, ctx) {
    return ctx.render({});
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

    const userId = (payload.sub || payload.user_id) as string;
    const tenantId = payload.tenant_id as string;

    try {
      // Update the tenant record with org details
      if (org_name) {
        await updateTenant(tenantId, { name: org_name, industry, country, contact_phone: phone });
      }

      return new Response("", {
        status: 303,
        headers: { Location: "/dashboard" },
      });
    } catch {
      return ctx.render({ error: "Failed to save profile. Please try again." });
    }
  },
};

export default function CompleteProfile({ data }: PageProps<ProfileData>) {
  const { error } = data;

  return (
    <AuthLayout
      title="You're almost in!"
      subtitle="Just a few details about your organization to set up your workspace."
    >
      <div class="glass-card p-8 md:p-10 shadow-2xl border border-primary/20 bg-background rounded-[2.5rem]">
        <div class="mb-8">
          <h1 class="text-3xl font-serif font-black tracking-tight text-foreground mb-2">
            Complete Your Profile
          </h1>
          <p class="text-sm text-muted-foreground">
            This helps us tailor MOU-Guru to your organization.
          </p>
        </div>

        {error && (
          <div class="bg-red-500/10 border border-red-500/30 text-red-500 px-6 py-4 rounded-xl font-bold text-sm mb-8">
            {error}
          </div>
        )}

        <form method="POST" class="space-y-5">
          <div class="space-y-2">
            <label for="org_name" class="block text-xs font-bold uppercase tracking-widest text-muted-foreground">
              Organization / Company Name
            </label>
            <input
              type="text"
              id="org_name"
              name="org_name"
              class="block w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
              placeholder="Ministry of Foreign Affairs"
            />
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div class="space-y-2">
              <label for="sector" class="block text-xs font-bold uppercase tracking-widest text-muted-foreground">
                Sector
              </label>
              <div class="relative">
                <select
                  id="sector"
                  name="sector"
                  class="block w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all appearance-none"
                >
                  <option value="">Select Sector</option>
                  <option value="government">Government / Public Sector</option>
                  <option value="university">University / Academic</option>
                  <option value="corporate">Corporate / Enterprise</option>
                  <option value="ngo">NGO / Non-Profit</option>
                </select>
                <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-muted-foreground">
                  <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" /></svg>
                </div>
              </div>
            </div>
            <div class="space-y-2">
              <label for="country" class="block text-xs font-bold uppercase tracking-widest text-muted-foreground">
                Country
              </label>
              <input
                type="text"
                id="country"
                name="country"
                class="block w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                placeholder="Kenya"
              />
            </div>
          </div>

          <div class="space-y-2">
            <label for="phone" class="block text-xs font-bold uppercase tracking-widest text-muted-foreground">
              Phone Number
            </label>
            <input
              type="tel"
              id="phone"
              name="phone"
              class="block w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
              placeholder="+254 700 000 000"
            />
          </div>

          <div class="flex flex-col sm:flex-row gap-3 pt-4">
            <button
              type="submit"
              class="flex-1 btn rounded-xl py-3 shadow-lg shadow-primary/20 bg-foreground text-background hover:bg-foreground/90 font-bold"
            >
              Save &amp; Continue
            </button>
            <a
              href="/dashboard"
              class="flex-1 text-center py-3 px-4 rounded-xl border border-border text-muted-foreground hover:bg-muted hover:text-foreground font-bold transition-colors text-sm"
            >
              Skip for now
            </a>
          </div>
        </form>
      </div>
    </AuthLayout>
  );
}
