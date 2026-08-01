import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../islands/AppLayout.tsx";
import BillingManager from "../../islands/BillingManager.tsx";
import { queryObject } from "../../../database/connection.ts";

interface BillingData {
  user: { name: string; role: string; tenant_id?: string } | undefined;
  tenantId: string;
  currentTier: string;
  currentBillingModel: string;
}

export const handler: Handlers<BillingData> = {
  async GET(_req, ctx) {
    // @ts-ignore: Deno fresh ctx state typing
    const user = ctx.state.user as {
      id: string;
      name: string;
      role: string;
      tenant_id: string;
    } | undefined;

    if (!user || !user.tenant_id) {
      // In dev mode with mock db or no auth, just fake it
      if (Deno.env.get("MOCK_DB") === "true" || !user) {
        return ctx.render({
          user: {
            name: "Test Admin",
            role: "admin",
            tenant_id: "00000000-0000-0000-0000-000000000000",
          },
          tenantId: "00000000-0000-0000-0000-000000000000",
          currentTier: "free",
          currentBillingModel: "free",
        });
      }
      return new Response("", { status: 303, headers: { Location: "/login" } });
    }

    try {
      const res = await queryObject<
        { subscription_tier: string; billing_model: string }
      >(
        "SELECT subscription_tier, billing_model FROM tenants WHERE tenant_id = $1",
        [user.tenant_id],
      );
      const tier = res[0]?.subscription_tier || "free";
      const billingModel = res[0]?.billing_model || "free";

      return ctx.render({
        user,
        tenantId: user.tenant_id,
        currentTier: tier,
        currentBillingModel: billingModel,
      });
    } catch (e) {
      console.error(e);
      return ctx.render({
        user,
        tenantId: user.tenant_id,
        currentTier: "free",
        currentBillingModel: "free",
      });
    }
  },
};

const _TIER_FEATURES: Record<string, string[]> = {
  free: ["3 Agreements", "Basic Templates", "Email Notifications"],
  pro: [
    "50 Agreements",
    "AI Insights Engine",
    "Email & SMS Reminders",
    "Priority Export",
  ],
  enterprise: [
    "Unlimited Agreements",
    "Smart Semantic Search",
    "Full AI Suite",
    "Priority Support",
    "Custom Integrations",
  ],
};

export default function BillingPage({ data }: PageProps<BillingData>) {
  const { user, tenantId, currentTier, currentBillingModel } = data;

  const _tierLabel = currentTier === "enterprise"
    ? "Enterprise"
    : currentTier === "pro"
    ? "Professional"
    : "Free";

  const _tierColor = currentTier === "enterprise"
    ? "text-primary border-primary/30 bg-primary/10"
    : currentTier === "pro"
    ? "text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
    : "text-amber-400 border-amber-500/30 bg-amber-500/10";

  return (
    <AppLayout user={user} active="settings-billing">
      <div class="bg-background text-foreground p-4 md:p-8 relative">
        <div class="relative z-10 max-w-6xl mx-auto pb-20">
          <BillingManager
            currentTier={currentTier}
            currentBillingModel={currentBillingModel}
            tenantId={tenantId}
          />
        </div>
      </div>
    </AppLayout>
  );
}
