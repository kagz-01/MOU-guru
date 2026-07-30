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

const TIER_FEATURES: Record<string, string[]> = {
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

  const tierLabel = currentTier === "enterprise"
    ? "Enterprise"
    : currentTier === "pro"
    ? "Professional"
    : "Free";

  const tierColor = currentTier === "enterprise"
    ? "text-primary border-primary/30 bg-primary/10"
    : currentTier === "pro"
    ? "text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
    : "text-amber-400 border-amber-500/30 bg-amber-500/10";

  return (
    <AppLayout user={user} active="settings-billing">
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8 relative">
        {/* Ambient orbs */}
        <div class="fixed top-0 right-1/3 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[130px] pointer-events-none" />
        <div class="fixed bottom-0 left-1/4 w-[400px] h-[400px] bg-accent/5 rounded-full blur-[110px] pointer-events-none" />

        <div class="relative z-10 max-w-6xl mx-auto space-y-10 pb-20">
          {/* Page Header */}
          <header class="animate-fade-in">
            <div class="relative overflow-hidden p-8 md:p-12 rounded-[2.5rem] bg-background/40 backdrop-blur-2xl border border-border/30 shadow-2xl group">
              <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-50 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
              <div class="relative z-10 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
                <div>
                  <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest mb-4">
                    Subscription Management
                  </div>
                  <h1 class="text-2xl sm:text-xl sm:text-lg sm:text-xl md:text-2xl font-serif font-black tracking-tight mb-3">
                    Billing & Plans
                  </h1>
                  <p class="text-muted-foreground text-base max-w-2xl leading-relaxed">
                    {currentTier === "free"
                      ? "You're on the free tier. Upgrade via M-Pesa to unlock AI features and unlimited agreements."
                      : "Your workspace has access to premium capabilities."}
                  </p>
                </div>

                {/* Current Plan Card */}
                <div class="shrink-0 rounded-[2rem] border border-border/30 bg-background/50 backdrop-blur-xl p-6 min-w-[200px]">
                  <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3">
                    Active Plan
                  </p>
                  <div
                    class={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-black uppercase tracking-wider ${tierColor} mb-4`}
                  >
                    <span class="w-2 h-2 rounded-full bg-current animate-pulse" />
                    {tierLabel}
                  </div>
                  <ul class="space-y-2">
                    {(TIER_FEATURES[currentTier] ?? []).map((f) => (
                      <li
                        key={f}
                        class="flex items-center gap-2 text-[11px] text-muted-foreground"
                      >
                        <span class="text-primary">✓</span> {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </header>

          {/* Billing Island */}
          <div
            class="animate-slide-up"
            style={{ animationDelay: "100ms" }}
          >
            <div class="relative bg-background/40 backdrop-blur-2xl rounded-[2.5rem] border border-border/30 shadow-2xl overflow-hidden">
              <div class="absolute inset-0 bg-gradient-to-br from-primary/3 via-transparent to-accent/3 opacity-60 pointer-events-none" />
              <div class="relative z-10 p-8 md:p-12">
                <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-6">
                  Upgrade Plan
                </p>
                <DarajaBillingIsland
                  currentTier={currentTier}
                  tenantId={tenantId}
                  currentBillingModel={currentBillingModel}
                />
              </div>
            </div>
          </div>

          {/* Token Wallet Section */}
          <div
            class="animate-slide-up"
            style={{ animationDelay: "200ms" }}
          >
            <div class="relative bg-background/40 backdrop-blur-2xl rounded-[2.5rem] border border-border/30 shadow-2xl overflow-hidden">
              <div class="absolute inset-0 bg-gradient-to-br from-accent/3 via-transparent to-primary/3 opacity-60 pointer-events-none" />
              <div class="relative z-10 p-8 md:p-12">
                <WalletIsland tenantId={tenantId} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
