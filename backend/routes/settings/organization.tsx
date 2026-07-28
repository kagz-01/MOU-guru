import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../components/AppLayout.tsx";
import { requirePermission } from "../../../utils/guards.ts";
import {
  getTenantById,
  Tenant,
  updateTenant,
} from "../../../database/models/tenant.ts";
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
  { data }: PageProps<OrganizationData>,
) {
  const { tenant, error, success, credibility } = data;

  return (
    <AppLayout>
      <div class="max-w-4xl mx-auto p-6">
        <h1 class="text-3xl font-bold mb-2">Organization Profile</h1>
        <p class="text-muted-foreground mb-6">
          Manage your organization's professional details and contact
          information.
        </p>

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
          <section class="mb-8 rounded-xl border border-border bg-secondary p-6 shadow-sm">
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
                  class="rounded-xl border border-border bg-card p-4"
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
              <div class="mt-6 rounded-xl bg-secondary/50 p-4 text-sm text-foreground/80">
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

        <form method="POST" class="space-y-8 bg-card rounded-lg border border-border p-8">
          {/* Organization Legal Name */}
          <div>
            <label
              htmlFor="name"
              class="block text-sm font-semibold text-foreground mb-2"
            >
              Organization Name
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={tenant?.name || ""}
              required
              class="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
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
                class="block text-sm font-semibold text-foreground mb-2"
              >
                Company Registration Number
              </label>
              <input
                type="text"
                id="registration_number"
                name="registration_number"
                value={tenant?.registration_number || ""}
                class="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="e.g., 123456"
              />
              <p class="text-xs text-muted-foreground mt-1">
                Your business registration number with ACSK
              </p>
            </div>

            <div>
              <label
                htmlFor="tax_id"
                class="block text-sm font-semibold text-foreground mb-2"
              >
                KRA PIN (Tax ID)
              </label>
              <input
                type="text"
                id="tax_id"
                name="tax_id"
                value={tenant?.tax_id || ""}
                class="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="e.g., A001234567X"
              />
              <p class="text-xs text-muted-foreground mt-1">
                Your Kenya Revenue Authority Personal Identification Number
              </p>
            </div>
          </div>

          {/* Contact Person Section */}
          <div class="space-y-4">
            <h2 class="text-lg font-semibold text-foreground">Primary Contact</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="contact_person_name"
                  class="block text-sm font-semibold text-foreground mb-2"
                >
                  Contact Person Name
                </label>
                <input
                  type="text"
                  id="contact_person_name"
                  name="contact_person_name"
                  value={tenant?.contact_person_name || ""}
                  class="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="Full name"
                />
              </div>

              <div>
                <label
                  htmlFor="contact_email"
                  class="block text-sm font-semibold text-foreground mb-2"
                >
                  Contact Email
                </label>
                <input
                  type="email"
                  id="contact_email"
                  name="contact_email"
                  value={tenant?.contact_email || ""}
                  class="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="email@example.com"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="contact_phone"
                class="block text-sm font-semibold text-foreground mb-2"
              >
                Contact Phone Number
              </label>
              <input
                type="tel"
                id="contact_phone"
                name="contact_phone"
                value={tenant?.contact_phone || ""}
                class="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="+254 712 345 678"
              />
            </div>
          </div>

          {/* Organization Details Section */}
          <div class="space-y-4">
            <h2 class="text-lg font-semibold text-foreground">
              Organization Details
            </h2>

            <div>
              <label
                htmlFor="physical_address"
                class="block text-sm font-semibold text-foreground mb-2"
              >
                Physical Address
              </label>
              <textarea
                id="physical_address"
                name="physical_address"
                value={tenant?.physical_address || ""}
                rows={3}
                class="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="Street address, city, postal code"
              />
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="industry"
                  class="block text-sm font-semibold text-foreground mb-2"
                >
                  Industry/Sector
                </label>
                <select
                  id="industry"
                  name="industry"
                  value={tenant?.industry || ""}
                  class="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="">Select an industry</option>
                  <option value="Finance">Finance & Banking</option>
                  <option value="Insurance">Insurance</option>
                  <option value="Telecommunications">Telecommunications</option>
                  <option value="Energy">Energy & Utilities</option>
                  <option value="Manufacturing">Manufacturing</option>
                  <option value="Technology">Technology</option>
                  <option value="Healthcare">Healthcare</option>
                  <option value="Education">Education</option>
                  <option value="Government">Government & Public Sector</option>
                  <option value="NGO">NGO & Non-profit</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="company_size"
                  class="block text-sm font-semibold text-foreground mb-2"
                >
                  Company Size
                </label>
                <select
                  id="company_size"
                  name="company_size"
                  value={tenant?.company_size || ""}
                  class="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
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
                htmlFor="description"
                class="block text-sm font-semibold text-foreground mb-2"
              >
                Organization Description
              </label>
              <textarea
                id="description"
                name="description"
                value={tenant?.description || ""}
                rows={4}
                class="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="Brief description of your organization and what you do"
              />
            </div>
          </div>

          {/* Save Button */}
          <div class="flex gap-4">
            <button
              type="submit"
              class="btn text-sm"
            >
              Save Changes
            </button>
            <a
              href="/dashboard"
              class="btn-outline text-sm"
            >
              Cancel
            </a>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
