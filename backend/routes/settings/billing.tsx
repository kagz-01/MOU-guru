import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../../frontend/components/AppLayout.tsx";
import DarajaBillingIsland from "../../../frontend/islands/DarajaBillingIsland.tsx";
import { pool } from "../../../database/connection.ts";

interface BillingData {
  user: any;
  tenantId: string;
  currentTier: string;
}

export const handler: Handlers<BillingData> = {
  async GET(req, ctx) {
    // @ts-ignore: Deno fresh ctx state typing
    const user = ctx.state.user as { id: string; role: string; tenant_id: string } | undefined;

    if (!user || !user.tenant_id) {
      // In dev mode with mock db or no auth, just fake it
      if (Deno.env.get("MOCK_DB") === "true" || !user) {
        return ctx.render({
          user: { name: "Test Admin", role: "admin", tenant_id: "00000000-0000-0000-0000-000000000000" },
          tenantId: "00000000-0000-0000-0000-000000000000",
          currentTier: "free"
        });
      }
      return new Response("", { status: 303, headers: { Location: "/login" } });
    }

    try {
      const res = await pool.queryObject<{subscription_tier: string}>(
        "SELECT subscription_tier FROM tenants WHERE tenant_id = $1", 
        [user.tenant_id]
      );
      const tier = res.rows[0]?.subscription_tier || "free";

      return ctx.render({
        user,
        tenantId: user.tenant_id,
        currentTier: tier
      });
    } catch (e) {
      console.error(e);
      return ctx.render({ user, tenantId: user.tenant_id, currentTier: "free" });
    }
  }
};

export default function BillingPage({ data }: PageProps<BillingData>) {
  const { user, tenantId, currentTier } = data;

  return (
    <AppLayout user={user} active="settings">
      <div class="min-h-screen bg-[#0A0F1C] text-gray-200 p-4 md:p-8">
        <header class="mb-8 border-b border-gray-800 pb-6">
          <h1 class="text-3xl font-extrabold text-white tracking-tight mb-2">
            Workspace Billing
          </h1>
          <p class="text-gray-400">
            Manage your subscription tier and upgrade your workspace capabilities.
          </p>
        </header>

        <div class="max-w-4xl">
          <div class="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-md">
            <h2 class="text-xl font-bold text-white mb-2">Current Subscription: <span class="text-cyan-400 uppercase">{currentTier}</span></h2>
            <p class="text-slate-400">
              {currentTier === "free" ? "You are on the free tier. Upgrade to unlock blockchain anchoring and unlimited MOUs." : "You have access to premium features."}
            </p>
            
            <DarajaBillingIsland currentTier={currentTier} tenantId={tenantId} />
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
