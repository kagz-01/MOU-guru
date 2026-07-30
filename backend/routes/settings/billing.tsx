import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../islands/AppLayout.tsx";
import DarajaBillingIsland from "../../islands/DarajaBillingIsland.tsx";
import WalletIsland from "../../islands/WalletIsland.tsx";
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

export default function BillingPage({ data }: PageProps<BillingData>) {
  const { user, tenantId, currentTier, currentBillingModel } = data;

  return (
    <AppLayout user={user} active="settings-billing">
      <div class="max-w-6xl mx-auto p-8 space-y-12 animate-fade-in">
        <header>
          <h1 class="text-4xl md:text-5xl font-serif font-black tracking-tight mb-3">
            Billing & Plans
          </h1>
          <p class="text-muted-foreground font-mono mt-2 max-w-2xl">
            Upgrade your workspace capabilities.
          </p>
        </header>

        <div
          class="w-full animate-slide-up"
          style={{ animationDelay: "100ms" }}
        >
          <div class="p-8 md:p-12 rounded-[2rem] glass-card border border-border/40 shadow-2xl relative overflow-hidden bg-background/50 backdrop-blur-xl">
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-[10px] font-bold uppercase tracking-widest text-primary mb-8 mr-4">
              <span class="h-2 w-2 rounded-full bg-primary" />
              Active Subscription: {currentTier}
            </div>
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-[10px] font-bold uppercase tracking-widest text-amber-500 mb-8">
              <span class="h-2 w-2 rounded-full bg-amber-600" />
              Billing Model: {currentBillingModel}
            </div>

            <p class="text-sm text-muted-foreground mb-12 max-w-2xl">
              {currentTier === "free"
                ? "You are on the free tier. Upgrade to unlock AI features and unlimited agreements."
                : "You have access to premium features."}
            </p>

            <DarajaBillingIsland
              currentTier={currentTier}
              tenantId={tenantId}
              currentBillingModel={currentBillingModel}
            />
          </div>
        </div>

        {/* Token Wallet Section */}
        <div
          class="w-full animate-slide-up"
          style={{ animationDelay: "200ms" }}
        >
          <div class="p-8 md:p-12 rounded-[2rem] glass-card border border-border/40 shadow-2xl relative overflow-hidden bg-background/50 backdrop-blur-xl">
            <WalletIsland tenantId={tenantId} />
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
