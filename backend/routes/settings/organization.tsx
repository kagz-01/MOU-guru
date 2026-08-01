import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../islands/AppLayout.tsx";
import { requirePermission } from "../../../utils/guards.ts";
import {
  getTenantById,
  Tenant,
  updateTenant,
} from "../../../database/models/tenant.ts";
import { SUPPORTED_AUTH_LANGS as _SUPPORTED_AUTH_LANGS } from "../../utils/auth_locale.ts";
import { SECTORS as _SECTORS } from "../../utils/sectors.ts";
import {
  buildTenantCredibilitySummary,
  CredibilityEvidence as _CredibilityEvidence,
  CredibilitySummary,
} from "../../services/credibility.ts";
import OrganizationManager from "../../islands/OrganizationManager.tsx";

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
      <div class="bg-background text-foreground p-4 md:p-8 relative">
        <div class="relative z-10 max-w-6xl mx-auto space-y-10 pb-20">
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

          <OrganizationManager tenant={tenant} credibility={credibility} />
        </div>
      </div>
    </AppLayout>
  );
}
