// routes/dashboard.tsx
import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../components/AppLayout.tsx";
import CommandCenterIsland from "../islands/CommandCenterIsland.tsx";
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

  // @ts-ignore: Deno Fresh ctx.state typing doesn't expose custom state fields
  const user = state.user as { name: string; role: string } | undefined;

  return (
    <AppLayout user={user} active="dashboard">
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8">
        {/* ── Header ── */}
        <header class="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-border/50 pb-8">
          <div>
            <h1 class="text-4xl font-serif font-bold text-foreground tracking-wide mb-2">
              My Dashboard
            </h1>
            <p class="text-muted-foreground text-lg font-bold">
              Welcome back,{" "}
              <span class="text-primary">{user?.name}</span>. Here's your
              latest summary.
            </p>
          </div>
          <div class="flex items-center gap-3 bg-primary/10 p-2 pl-4 rounded-full border border-primary/20 backdrop-blur-sm shadow-inner shadow-primary/5">
            <div class="w-3 h-3 rounded-full bg-emerald-400 animate-pulse">
            </div>
            <span class="text-sm font-medium text-emerald-400 pr-3 tracking-wide uppercase">
              System Active
            </span>
          </div>
        </header>

        {/* ── High-Level Stats ── */}
        <div class="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
          <StatCard title="Active Agreements" value={stats?.active_mous || 0} color="text-primary" />
          <StatCard title="Expiring Soon" value={stats?.expiring_soon || 0} color="text-accent" />
          <StatCard title="Drafts" value={stats?.draft_mous || 0} color="text-emerald-400" />
          <StatCard title="Total Agreements" value={stats?.total_mous || 0} color="text-foreground" />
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
    <div class="glass-card p-6">
      <h3 class="text-muted-foreground text-xs font-bold tracking-widest uppercase mb-3">
        {title}
      </h3>
      <div class={`text-5xl font-serif font-black ${color}`}>{value}</div>
    </div>
  );
}
