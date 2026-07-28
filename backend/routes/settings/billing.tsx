import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../components/AppLayout.tsx";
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
      <div class="space-y-12 pb-20">
        <header class="animate-fade-in border-b-4 border-foreground pb-8">
          <h1 class="text-6xl md:text-7xl font-serif font-black tracking-tighter uppercase leading-none">
            Billing &<br />Plans.
          </h1>
          <p class="text-xl md:text-2xl font-bold text-muted-foreground mt-6 uppercase tracking-widest max-w-2xl">
            Upgrade your workspace capabilities.
          </p>
        </header>

        <div
          class="max-w-5xl animate-slide-up"
          style={{ animationDelay: "100ms" }}
        >
          <div class="border-4 border-foreground bg-background p-8 md:p-12 shadow-[12px_12px_0px_0px_currentColor] shadow-foreground">
            <div class="inline-flex items-center gap-3 border-2 border-primary px-4 py-2 text-[10px] font-black uppercase tracking-[0.35em] text-primary mb-8">
              <span class="h-2 w-2 rounded-full bg-primary" />
              Active Subscription: {currentTier}
            </div>
            <div class="inline-flex items-center gap-3 border-2 border-amber-600 px-4 py-2 text-[10px] font-black uppercase tracking-[0.35em] text-amber-600 mb-8">
              <span class="h-2 w-2 rounded-full bg-amber-600" />
              Billing Model: {currentBillingModel}
            </div>

            <p class="text-lg font-bold uppercase tracking-widest text-muted-foreground mb-12">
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
          class="max-w-5xl animate-slide-up"
          style={{ animationDelay: "200ms" }}
        >
          <div class="border-4 border-foreground bg-background p-8 md:p-12 shadow-[12px_12px_0px_0px_currentColor] shadow-foreground">
            <WalletIsland tenantId={tenantId} />
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

