// routes/dashboard.tsx
import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../frontend/components/AppLayout.tsx";
import CommandCenterIsland from "../../frontend/islands/CommandCenterIsland.tsx";
import {
  DashboardStats,
  getPendingDrafts,
  getTenantStats,
  getUnreadNotifications,
  Notification,
  ProposedAmendment,
} from "../../database/models/engine_views.ts";

type DashboardData = {
  stats: DashboardStats | null;
  notifications: Notification[];
  drafts: ProposedAmendment[];
  isGuest?: boolean;
};

export const handler: Handlers<DashboardData> = {
  async GET(req, ctx) {
    // 1. Get Tenant ID from the middleware state
    // @ts-ignore: Deno fresh ctx state typing
    const user = ctx.state.user as {
      id: string;
      role: string;
      tenant_id: string;
    } | undefined;

    // If not logged in, they shouldn't be here (middleware usually handles this, but just in case)
    if (!user || !user.tenant_id) {
      return new Response("", {
        status: 303,
        headers: { Location: "/login" },
      });
    }

    // 2. Fetch data using the engine views
    const stats = await getTenantStats(user.tenant_id);
    const notifications = await getUnreadNotifications(user.id);
    const drafts = await getPendingDrafts(user.tenant_id);

    return ctx.render({
      stats,
      notifications,
      drafts,
      isGuest: req.url.includes("guest=true"),
    });
  },
};

export default function Dashboard({ data, state }: PageProps<DashboardData>) {
  const { stats, notifications, drafts } = data;

  // @ts-ignore
  const user = state.user as { name: string; role: string } | undefined;

  return (
    <AppLayout user={user} active="dashboard">
      <div class="min-h-screen bg-[#0A0F1C] text-gray-200 p-4 md:p-8">
        {/* ── Header ── */}
        <header class="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-gray-800 pb-8">
          <div>
            <h1 class="text-4xl font-extrabold text-white tracking-tight mb-2">
              Operations Center
            </h1>
            <p class="text-gray-400 text-lg">
              Welcome back,{" "}
              <span class="text-cyan-400">{user?.name}</span>. Here is your
              autonomous briefing.
            </p>
          </div>
          <div class="flex items-center gap-3 bg-slate-800/50 p-2 pl-4 rounded-full border border-slate-700/50 backdrop-blur-sm">
            <div class="w-3 h-3 rounded-full bg-emerald-400 animate-pulse">
            </div>
            <span class="text-sm font-medium text-emerald-400 pr-3 tracking-wide uppercase">
              Engine Online
            </span>
          </div>
        </header>

        {/* ── High-Level Stats ── */}
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
          <StatCard
            title="Active MOUs"
            value={stats?.active_mous || 0}
            color="text-emerald-400"
          />
          <StatCard
            title="Expiring Soon (30d)"
            value={stats?.expiring_soon || 0}
            color="text-amber-400"
          />
          <StatCard
            title="Draft MOUs"
            value={stats?.draft_mous || 0}
            color="text-cyan-400"
          />
          <StatCard
            title="Total Network"
            value={stats?.total_mous || 0}
            color="text-white"
          />
        </div>

        {/* ── Interactive Command Center Island ── */}
        <CommandCenterIsland notifications={notifications} drafts={drafts} />
      </div>
    </AppLayout>
  );
}

function StatCard(
  { title, value, color }: { title: string; value: number; color: string },
) {
  return (
    <div class="p-6 rounded-2xl bg-slate-900/40 border border-slate-800 backdrop-blur-md">
      <h3 class="text-slate-400 text-sm font-medium tracking-wide uppercase mb-2">
        {title}
      </h3>
      <div class={`text-4xl font-bold ${color}`}>{value}</div>
    </div>
  );
}
