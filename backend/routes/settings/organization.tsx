import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../islands/AppLayout.tsx";
import { requirePermission } from "../../../utils/guards.ts";
import {
  getTenantById,
  Tenant,
  updateTenant,
} from "../../../database/models/tenant.ts";
import { SUPPORTED_AUTH_LANGS } from "../../utils/auth_locale.ts";
import { SECTORS } from "../../utils/sectors.ts";
import {
  buildTenantCredibilitySummary,
  CredibilityEvidence,
  CredibilitySummary,
} from "../../services/credibility.ts";

interface OrganizationData {
  tenant: Tenant;
  credibility?: CredibilitySummary;
  error?: string;
  success?: boolean;
}

interface UserState {
  user: {
    role: string;
    tenant_id: string;
  };
}

export const handler: Handlers<OrganizationData> = {
  async GET(_req, ctx) {
    const userState = (ctx.state as unknown as UserState).user;

    // Only admins can access organization settings
    const forbidden = requirePermission(userState, "tenant:manage");
    if (forbidden) return forbidden;

    const tenant = await getTenantById(userState.tenant_id);
    if (!tenant) {
      return ctx.render({ tenant: {} as Tenant, error: "Tenant not found" });
    }

    const credibility = await buildTenantCredibilitySummary(tenant);
    return ctx.render({ tenant, credibility });
  },

  async POST(req, ctx) {
    const userState = (ctx.state as unknown as UserState).user;

    // Only admins can update organization settings
    const forbidden = requirePermission(userState, "tenant:manage");
    if (forbidden) return forbidden;

    const form = await req.formData();

    try {
      const updates = {
        name: form.get("name")?.toString() || undefined,
        registration_number: form.get("registration_number")?.toString() ||
          undefined,
        tax_id: form.get("tax_id")?.toString() || undefined,
        contact_person_name: form.get("contact_person_name")?.toString() ||
          undefined,
        contact_email: form.get("contact_email")?.toString() || undefined,
        contact_phone: form.get("contact_phone")?.toString() || undefined,
        physical_address: form.get("physical_address")?.toString() || undefined,
        industry: form.get("industry")?.toString() || undefined,
        company_size: form.get("company_size")?.toString() || undefined,
        description: form.get("description")?.toString() || undefined,
        preferred_language: form.get("preferred_language")?.toString() ||
          undefined,
      };

      const updatedTenant = await updateTenant(userState.tenant_id, updates);
      const credibility = await buildTenantCredibilitySummary(updatedTenant);

      return ctx.render({
        tenant: updatedTenant,
        credibility,
        success: true,
      });
    } catch (error) {
      const tenant = await getTenantById(userState.tenant_id);
      const credibility = tenant
        ? await buildTenantCredibilitySummary(tenant)
        : undefined;
      return ctx.render({
        tenant: tenant || ({} as Tenant),
        credibility,
        error: error instanceof Error
          ? error.message
          : "Failed to update organization profile",
      });
    }
  },
};

export default function OrganizationSettings(
  props: PageProps<OrganizationData>,
) {
  const { tenant, error, success, credibility } = props.data;
  const user = (props.state as { user?: { name: string; role: string } }).user;

  return (
    <AppLayout active="settings-organization" user={user}>
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8 relative">
        <div class="fixed top-0 right-1/3 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[130px] pointer-events-none" />
        <div class="fixed bottom-0 left-1/4 w-[400px] h-[400px] bg-accent/5 rounded-full blur-[110px] pointer-events-none" />
        <div class="relative z-10 max-w-6xl mx-auto space-y-10 pb-20">
          <header class="animate-fade-in">
            <div class="relative overflow-hidden p-8 md:p-12 rounded-[2.5rem] bg-background/40 backdrop-blur-2xl border border-border/30 shadow-2xl group">
              <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-50 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
              <div class="relative z-10">
                <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest mb-4">
                  Organization Settings
                </div>
                <h1 class="text-2xl sm:text-xl sm:text-lg sm:text-xl md:text-2xl font-serif font-black tracking-tight mb-3">
                  Organization Profile
                </h1>
                <p class="text-muted-foreground text-base max-w-2xl leading-relaxed">
                  Manage your organization's professional details and contact
                  information.
                </p>
              </div>
            </div>
          </header>

          {success && (
            <div class="mb-6 p-4 bg-primary/10 border border-primary/20 rounded-lg">
              <p class="text-primary font-medium">
                ✓ Profile updated successfully
              </p>
            </div>
          )}

          {error && (
            <div class="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p class="text-red-800 font-medium">✗ {error}</p>
            </div>
          )}

          {credibility && (
            <section class="mb-10 p-8 rounded-[2rem] glass-card border border-border/40 shadow-xl relative overflow-hidden bg-background/50 backdrop-blur-xl">
              <div class="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h2 class="text-xl font-semibold">Credibility Summary</h2>
                  <p class="text-sm text-muted-foreground">
                    External validation and tenant trust score.
                  </p>
                </div>
                <div class="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                  {credibility.score}%
                </div>
              </div>
              <div class="grid gap-4 sm:grid-cols-2">
                {credibility.evidence.map((item: CredibilityEvidence) => (
                  <div
                    class="rounded-[1.5rem] p-5 border border-border/40 shadow-lg relative overflow-hidden group hover:border-primary/30 transition-all bg-background/60 backdrop-blur-xl"
                    key={item.title}
                  >
                    <div class="flex items-center justify-between gap-2 mb-2">
                      <p class="font-semibold text-foreground">{item.title}</p>
                      <span
                        class={`text-[11px] font-semibold uppercase tracking-[0.24em] ${
                          item.status === "verified"
                            ? "text-emerald-700"
                            : item.status === "warning"
                            ? "text-amber-700"
                            : "text-muted-foreground"
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p class="text-sm text-muted-foreground">{item.detail}</p>
                    <p class="mt-3 text-xs uppercase tracking-[0.24em] text-muted-foreground">
                      Source: {item.source}
                    </p>
                  </div>
                ))}
              </div>
              {credibility.recommended_actions.length > 0 && (
                <div class="mt-8 rounded-2xl bg-primary/5 p-5 text-sm text-foreground/80 border border-primary/10">
                  <h3 class="mb-2 font-semibold">Recommended actions</h3>
                  <ul class="list-disc pl-5 space-y-1">
                    {credibility.recommended_actions.map((action: string) => (
                      <li key={action}>{action}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          <form
            method="POST"
            class="space-y-10 p-8 md:p-12 rounded-[2rem] glass-card border border-border/40 shadow-2xl relative overflow-hidden bg-background/50 backdrop-blur-xl"
          >
            {/* Organization Legal Name */}
            <div>
              <label
                htmlFor="name"
                class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
              >
                Organization Name
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={tenant?.name || ""}
                required
                class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                placeholder="Your organization's full legal name"
              />
              <p class="text-xs text-muted-foreground mt-1">
                Enter your organization's official registered name
              </p>
            </div>

            {/* Registration Section */}
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="registration_number"
                  class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
                >
                  Company Registration Number
                </label>
                <input
                  type="text"
                  id="registration_number"
                  name="registration_number"
                  value={tenant?.registration_number || ""}
                  class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                  placeholder="e.g., 123456"
                />
                <p class="text-xs text-muted-foreground mt-1">
                  Your business registration number with ACSK
                </p>
              </div>

              <div>
                <label
                  htmlFor="tax_id"
                  class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
                >
                  KRA PIN (Tax ID)
                </label>
                <input
                  type="text"
                  id="tax_id"
                  name="tax_id"
                  value={tenant?.tax_id || ""}
                  class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                  placeholder="e.g., A001234567X"
                />
                <p class="text-xs text-muted-foreground mt-1">
                  Your Kenya Revenue Authority Personal Identification Number
                </p>
              </div>
            </div>

            {/* Contact Person Section */}
            <div class="space-y-4">
              <h2 class="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground pb-4 border-b border-border/20">
                Primary Contact
              </h2>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label
                    htmlFor="contact_person_name"
                    class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
                  >
                    Contact Person Name
                  </label>
                  <input
                    type="text"
                    id="contact_person_name"
                    name="contact_person_name"
                    value={tenant?.contact_person_name || ""}
                    class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                    placeholder="Full name"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact_email"
                    class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
                  >
                    Contact Email
                  </label>
                  <input
                    type="email"
                    id="contact_email"
                    name="contact_email"
                    value={tenant?.contact_email || ""}
                    class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                    placeholder="email@example.com"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact_phone"
                  class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
                >
                  Contact Phone Number
                </label>
                <input
                  type="tel"
                  id="contact_phone"
                  name="contact_phone"
                  value={tenant?.contact_phone || ""}
                  class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                  placeholder="+254 712 345 678"
                />
              </div>
            </div>

            {/* Organization Details Section */}
            <div class="space-y-4">
              <h2 class="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground pb-4 border-b border-border/20">
                Organization Details
              </h2>

              <div>
                <label
                  htmlFor="physical_address"
                  class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
                >
                  Physical Address
                </label>
                <textarea
                  id="physical_address"
                  name="physical_address"
                  value={tenant?.physical_address || ""}
                  rows={3}
                  class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                  placeholder="Street address, city, postal code"
                />
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label
                    htmlFor="industry"
                    class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
                  >
                    Industry/Sector
                  </label>
                  <select
                    id="industry"
                    name="industry"
                    value={tenant?.industry || ""}
                    class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                  >
                    <option value="">Select an industry</option>
                    {SECTORS.map((s) => (
                      <option value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="company_size"
                    class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
                  >
                    Company Size
                  </label>
                  <select
                    id="company_size"
                    name="company_size"
                    value={tenant?.company_size || ""}
                    class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                  >
                    <option value="">Select company size</option>
                    <option value="1-10">1-10 employees</option>
                    <option value="11-50">11-50 employees</option>
                    <option value="51-200">51-200 employees</option>
                    <option value="201-500">201-500 employees</option>
                    <option value="501+">501+ employees</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="preferred_language"
                  class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
                >
                  Default Language
                </label>
                <select
                  id="preferred_language"
                  name="preferred_language"
                  value={tenant?.preferred_language || ""}
                  class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                >
                  <option value="">Use system default (English)</option>
                  {SUPPORTED_AUTH_LANGS.map((l) => (
                    <option value={l.code}>{l.label}</option>
                  ))}
                </select>
                <p class="text-xs text-muted-foreground mt-1">
                  Tenant default used when users haven't set a personal
                  language.
                </p>
              </div>

              <div>
                <label
                  htmlFor="description"
                  class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
                >
                  Organization Description
                </label>
                <textarea
                  id="description"
                  name="description"
                  value={tenant?.description || ""}
                  rows={4}
                  class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                  placeholder="Brief description of your organization and what you do"
                />
              </div>
            </div>

            {/* Save Button */}
            <div class="flex gap-4">
              <button
                type="submit"
                class="btn bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-8 py-3 rounded-xl transition-all shadow-lg shadow-primary/20 text-sm"
              >
                Save Changes
              </button>
              <a
                href="/dashboard"
                class="btn-outline font-bold px-8 py-3 rounded-xl transition-all text-sm"
              >
                Cancel
              </a>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}
