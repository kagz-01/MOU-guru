// routes/dashboard.tsx
import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../islands/AppLayout.tsx";
import {
  DashboardStats,
  DisputeSimulation,
  getRecentSimulations,
  getTenantStats,
  getUserWorkQueue,
  WorkQueueItem,
} from "../../database/models/engine_views.ts";
import { getAccessibleMOUsForTenant, MOU } from "../../database/models/mou.ts";
import { getTenantById, Tenant } from "../../database/models/tenant.ts";
import DashboardActivityFeed from "../islands/DashboardActivityFeed.tsx";
import DashboardWorkQueue from "../islands/DashboardWorkQueue.tsx";

type DashboardData = {
  stats: DashboardStats | null;
  mous: MOU[];
  recentSimulations: DisputeSimulation[];
  tenant: Tenant | null;
  workQueue: WorkQueueItem[];
  isGuest?: boolean;
  isDemo?: boolean;
};

export const handler: Handlers<DashboardData> = {
  async GET(req, ctx) {
    // @ts-ignore: Deno fresh ctx state typing
    const user = ctx.state.user as {
      id: string;
      role: string;
      tenant_id: string;
    } | undefined;

    if (!user || !user.tenant_id) {
      return new Response("", {
        status: 303,
        headers: { Location: "/login" },
      });
    }

    const stats = await getTenantStats(user.tenant_id);
    const mous = await getAccessibleMOUsForTenant(user.tenant_id);
    const recentSimulations = await getRecentSimulations(user.tenant_id, 3);
    const tenant = await getTenantById(user.tenant_id);
    const workQueue = await getUserWorkQueue(user.tenant_id, user.id);
    const sessionUser = ctx.state.user as { is_demo?: boolean } | undefined;

    return ctx.render({
      stats,
      mous,
      recentSimulations,
      tenant,
      workQueue,
      isGuest: req.url.includes("guest=true"),
      isDemo: sessionUser?.is_demo === true,
    });
  },
};

export default function Dashboard({ data, state }: PageProps<DashboardData>) {
  const { stats, recentSimulations, tenant, workQueue } = data;

  // @ts-ignore: Deno Fresh ctx.state typing doesn't expose custom state fields
  const user = state.user as
    | { name: string; role: string; is_demo?: boolean }
    | undefined;

  // Greeting based on time of day
  const hour = new Date().getHours();
  const greeting = hour < 12
    ? "Good morning"
    : hour < 17
    ? "Good afternoon"
    : "Good evening";

  // Triage data — coerce BigInt to Number
  const overdueCount = Number(stats?.overdue_obligations || 0);
  const expiringCount = Number(stats?.expiring_soon || 0);
  const pendingSigCount = Number(stats?.pending_signatures || 0);
  const dueSoonCount = Number(stats?.obligations_due_14d || 0);
  const hasUrgent = overdueCount > 0 || expiringCount > 0 ||
    pendingSigCount > 0;

  // Trend calculations — coerce BigInt to Number for arithmetic
  const mouTrend = Number(stats?.mous_this_month || 0) -
    Number(stats?.mous_last_month || 0);
  const totalObs = Number(stats?.total_obligations || 0);
  const completedObs = Number(stats?.completed_obligations || 0);
  const completionRate = totalObs
    ? Math.round((completedObs / totalObs) * 100)
    : 0;

  return (
    <AppLayout user={user} active="dashboard">
      <div class="bg-background text-foreground px-3 py-4 sm:p-4 md:p-8 xl:p-12 relative overflow-hidden min-h-screen">
        {data.isDemo && (
          <div
            class="relative z-10 mb-4 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-muted-foreground"
            role="status"
          >
            <strong class="text-foreground">Preview workspace:</strong>{" "}
            sample data only; changes are not saved.
          </div>
        )}
        {/* Ambient background gradients */}
        <div class="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
        <div class="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-accent/10 rounded-full blur-[120px] pointer-events-none" />

        <div class="relative z-10 max-w-[1600px] mx-auto space-y-4 sm:space-y-6">
          {
            /* ══════════════════════════════════════════════════════════════
              ZONE 1: Identity Bar
              ══════════════════════════════════════════════════════════════ */
          }
          <header class="glass-card px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-0">
            <div class="flex items-center gap-3 sm:gap-4 w-full">
              <span class="hidden sm:inline text-xs uppercase tracking-[0.2em] font-bold text-primary bg-primary/10 px-3 py-1 rounded-full shrink-0">
                {tenant?.organization_type || "Workspace"}
              </span>
              <div>
                <h1 class="ui-h1 font-extrabold text-foreground leading-tight">
                  {greeting}, {user?.name?.split(" ")[0] || "there"}
                </h1>
                <p class="text-xs text-muted-foreground">
                  {hasUrgent
                    ? `${
                      overdueCount + expiringCount + pendingSigCount
                    } items need your attention`
                    : "All systems operational"}
                </p>
              </div>
            </div>
            <div class="grid grid-cols-1 sm:flex w-full sm:w-auto items-stretch sm:items-center gap-2 sm:gap-4">
              <div class="flex items-center justify-between sm:justify-start gap-2 px-4 py-2.5 rounded-xl bg-background/50 border border-white/5">
                <span class="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">
                  Wallet
                </span>
                <span class="text-sm font-black text-foreground">
                  {tenant?.wallet_balance ?? 0}
                </span>
                <span class="text-[10px] text-muted-foreground">tokens</span>
              </div>
              <a
                href="/mou/new"
                class="px-5 py-3 sm:py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-xs font-bold uppercase tracking-widest transition-all shadow-lg shadow-primary/20 text-center w-full sm:w-auto"
              >
                New Agreement
              </a>
            </div>
          </header>

          {
            /* ══════════════════════════════════════════════════════════════
              ZONE 2: Triage Strip
              ══════════════════════════════════════════════════════════════ */
          }
          {hasUrgent
            ? (
              <div class="grid grid-cols-1 sm:flex sm:flex-wrap gap-2 sm:gap-3">
                {overdueCount > 0 && (
                  <a
                    href="/mou?filter=overdue"
                    class="w-full sm:w-auto inline-flex items-center gap-2.5 px-4 sm:px-5 py-3.5 sm:py-3 rounded-xl bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 transition-all group"
                  >
                    <span class="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                    <span class="text-sm font-bold text-red-500">
                      {overdueCount} Overdue
                    </span>
                    <span class="text-[10px] text-red-500/60 uppercase tracking-wider">
                      Obligations
                    </span>
                    <svg
                      class="w-3 h-3 text-red-500/40 group-hover:text-red-500 transition-colors"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </a>
                )}
                {expiringCount > 0 && (
                  <a
                    href="/mou?filter=expiring"
                    class="w-full sm:w-auto inline-flex items-center gap-2.5 px-4 sm:px-5 py-3.5 sm:py-3 rounded-xl bg-amber-500/10 border border-amber-500/20 hover:bg-amber-500/20 transition-all group"
                  >
                    <span class="h-2 w-2 rounded-full bg-amber-500" />
                    <span class="text-sm font-bold text-amber-500">
                      {expiringCount} Expiring
                    </span>
                    <span class="text-[10px] text-amber-500/60 uppercase tracking-wider">
                      This Month
                    </span>
                    <svg
                      class="w-3 h-3 text-amber-500/40 group-hover:text-amber-500 transition-colors"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </a>
                )}
                {pendingSigCount > 0 && (
                  <a
                    href="/mou?filter=pending_signature"
                    class="w-full sm:w-auto inline-flex items-center gap-2.5 px-4 sm:px-5 py-3.5 sm:py-3 rounded-xl bg-amber-accent/10 border border-amber-accent/20 hover:bg-amber-accent/20 transition-all group"
                  >
                    <span class="h-2 w-2 rounded-full bg-amber-accent" />
                    <span class="text-sm font-bold text-amber-accent">
                      {pendingSigCount} Pending
                    </span>
                    <span class="text-[10px] text-amber-accent/60 uppercase tracking-wider">
                      Signatures
                    </span>
                    <svg
                      class="w-3 h-3 text-amber-accent/40 group-hover:text-amber-accent transition-colors"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </a>
                )}
              </div>
            )
            : (
              <div class="flex items-center gap-3 px-5 py-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <span class="text-lg">✨</span>
                <span class="text-sm font-bold text-emerald-700">
                  All clear
                </span>
                <span class="text-xs text-emerald-600">
                  No urgent items require your attention
                </span>
              </div>
            )}

          {
            /* ══════════════════════════════════════════════════════════════
              ZONE 3 + 4: Portfolio Health + Activity Feed
              ══════════════════════════════════════════════════════════════ */
          }
          <div class="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* ZONE 3: Portfolio Health Pulse */}
            <div class="xl:col-span-7 glass-card p-4 sm:p-6">
              <div class="flex items-start sm:items-center justify-between gap-3 mb-4 sm:mb-6">
                <div>
                  <p class="text-[10px] uppercase tracking-[0.2em] font-bold text-muted-foreground mb-1">
                    Portfolio Health
                  </p>
                  <h3 class="ui-h3 font-bold text-foreground">
                    Agreement Overview
                  </h3>
                </div>
                <a
                  href="/analytics"
                  class="text-[10px] font-bold uppercase tracking-wider text-primary hover:text-primary/80 transition-colors"
                >
                  View Full Analytics →
                </a>
              </div>

              {/* Stats Row */}
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4 mb-5 sm:mb-6">
                <div class="text-center p-3 sm:p-4 rounded-xl bg-background/30 border border-white/5 min-h-[72px] flex flex-col justify-center">
                  <p class="text-2xl font-black text-foreground">
                    {stats?.active_mous || 0}
                  </p>
                  <p class="text-[9px] uppercase tracking-widest text-muted-foreground mt-1">
                    Active
                  </p>
                </div>
                <div class="text-center p-3 sm:p-4 rounded-xl bg-background/30 border border-white/5 min-h-[72px] flex flex-col justify-center">
                  <p class="text-2xl font-black text-foreground">
                    {stats?.total_mous || 0}
                  </p>
                  <p class="text-[9px] uppercase tracking-widest text-muted-foreground mt-1">
                    Total
                  </p>
                </div>
                <div class="text-center p-3 sm:p-4 rounded-xl bg-background/30 border border-white/5 min-h-[72px] flex flex-col justify-center">
                  <p class="text-2xl font-black text-amber-500">
                    {stats?.draft_mous || 0}
                  </p>
                  <p class="text-[9px] uppercase tracking-widest text-muted-foreground mt-1">
                    Drafts
                  </p>
                </div>
                <div class="text-center p-3 sm:p-4 rounded-xl bg-background/30 border border-white/5 min-h-[72px] flex flex-col justify-center">
                  <p class="text-2xl font-black text-muted-foreground">
                    {stats?.expired_mous || 0}
                  </p>
                  <p class="text-[9px] uppercase tracking-widest text-muted-foreground mt-1">
                    Expired
                  </p>
                </div>
              </div>

              {/* Completion Rate Bar */}
              <div class="mb-4">
                <div class="flex items-center justify-between mb-2">
                  <span class="text-xs font-bold text-muted-foreground">
                    Completion Rate
                  </span>
                  <span
                    class={`text-sm font-black ${
                      completionRate >= 70
                        ? "text-emerald-700"
                        : completionRate >= 40
                        ? "text-amber-600"
                        : "text-red-600"
                    }`}
                  >
                    {completionRate}%
                  </span>
                </div>
                <div class="h-2.5 bg-border/20 rounded-full overflow-hidden">
                  <div
                    class={`h-full rounded-full transition-all duration-1000 ${
                      completionRate >= 70
                        ? "bg-green-500"
                        : completionRate >= 40
                        ? "bg-amber-500"
                        : "bg-red-500"
                    }`}
                    style={{ width: `${completionRate}%` }}
                  />
                </div>
              </div>

              {/* Trend + Obligations Row */}
              <div class="grid grid-cols-2 gap-4">
                <div class="p-3 rounded-xl bg-background/20 border border-white/5">
                  <div class="flex items-center gap-2 mb-1">
                    <span class="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
                      This Month
                    </span>
                    {mouTrend !== 0 && (
                      <span
                        class={`text-[10px] font-bold ${
                          mouTrend > 0 ? "text-emerald-700" : "text-red-600"
                        }`}
                      >
                        {mouTrend > 0 ? "↑" : "↓"}
                        {Math.abs(mouTrend)}
                      </span>
                    )}
                  </div>
                  <p class="text-lg font-black text-foreground">
                    {stats?.mous_this_month || 0}{" "}
                    <span class="text-xs text-muted-foreground font-normal">
                      new
                    </span>
                  </p>
                </div>
                <div class="p-3 rounded-xl bg-background/20 border border-white/5">
                  <p class="text-[10px] uppercase tracking-wider text-muted-foreground font-bold mb-1">
                    Obligations Due (14d)
                  </p>
                  <p
                    class={`text-lg font-black ${
                      dueSoonCount > 0 ? "text-amber-500" : "text-foreground"
                    }`}
                  >
                    {dueSoonCount}
                  </p>
                </div>
              </div>
            </div>

            {/* ZONE 4: Live Activity Feed */}
            <div class="xl:col-span-5 glass-card p-4 sm:p-6">
              <div class="flex items-center justify-between mb-4 sm:mb-6">
                <div>
                  <p class="text-[10px] uppercase tracking-[0.2em] font-bold text-muted-foreground mb-1">
                    Live Feed
                  </p>
                  <h3 class="ui-h3 font-bold text-foreground">
                    Recent Activity
                  </h3>
                </div>
                <div class="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] font-bold text-emerald-700">
                  <span class="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live
                </div>
              </div>
              <DashboardActivityFeed />
            </div>
          </div>

          {
            /* ══════════════════════════════════════════════════════════════
              ZONE 5: My Active Work Queue
              ══════════════════════════════════════════════════════════════ */
          }
          <div class="glass-card p-4 sm:p-6">
            <div class="flex items-center justify-between mb-4 sm:mb-6">
              <div>
                <p class="text-[10px] uppercase tracking-[0.2em] font-bold text-muted-foreground mb-1">
                  Your Tasks
                </p>
                <h3 class="ui-h3 font-bold text-foreground">
                  Work Queue
                </h3>
                <p class="text-xs text-muted-foreground mt-1">
                  Agreements and obligations that need your attention
                </p>
              </div>
              <div class="hidden sm:flex h-10 w-10 rounded-xl bg-primary/10 items-center justify-center text-primary">
                <svg
                  class="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
                  />
                </svg>
              </div>
            </div>
            <DashboardWorkQueue items={workQueue} />
          </div>

          {
            /* ══════════════════════════════════════════════════════════════
              ZONE 6: Intelligence Glance + Quick Actions
              ══════════════════════════════════════════════════════════════ */
          }
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Intelligence Glance */}
            <div class="glass-card p-6">
              <div class="flex items-center justify-between mb-6">
                <div>
                  <p class="text-[10px] uppercase tracking-[0.2em] font-bold text-muted-foreground mb-1">
                    Intelligence
                  </p>
                  <h3 class="ui-h3 font-bold text-foreground">
                    Risk Summary
                  </h3>
                </div>
                <a
                  href="/synthesis"
                  class="text-[10px] font-bold uppercase tracking-wider text-primary hover:text-primary/80 transition-colors"
                >
                  Full Analysis →
                </a>
              </div>

              {recentSimulations.length === 0
                ? (
                  <div class="text-center py-6">
                    <div class="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                      <svg
                        class="w-6 h-6 text-primary"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                        />
                      </svg>
                    </div>
                    <p class="text-sm font-bold text-foreground mb-1">
                      No risks detected
                    </p>
                    <p class="text-xs text-muted-foreground mb-4">
                      Run an AI synthesis to analyze your agreements
                    </p>
                    <a
                      href="/synthesis"
                      class="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-primary/20 transition-colors"
                    >
                      Run Analysis
                    </a>
                  </div>
                )
                : (
                  <div class="space-y-3">
                    {recentSimulations.slice(0, 2).map((sim) => (
                      <div
                        key={sim.simulation_id}
                        class="p-4 rounded-xl bg-background/30 border border-white/5 hover:bg-background/50 transition-colors"
                      >
                        <div class="flex items-center gap-2 mb-2">
                          <span
                            class={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                              sim.legal_risk_level === "critical"
                                ? "bg-red-500/10 text-red-500"
                                : sim.legal_risk_level === "high"
                                ? "bg-orange-500/10 text-orange-500"
                                : sim.legal_risk_level === "medium"
                                ? "bg-amber-500/10 text-amber-500"
                                : "bg-emerald-50 border border-emerald-200 text-emerald-700"
                            }`}
                          >
                            {sim.legal_risk_level}
                          </span>
                          {sim.estimated_impact_financial > 0 && (
                            <span class="text-[9px] font-mono text-muted-foreground">
                              Ksh{" "}
                              {sim.estimated_impact_financial.toLocaleString()}
                            </span>
                          )}
                        </div>
                        <p class="text-xs font-bold text-foreground mb-1 line-clamp-1">
                          {sim.scenario_title}
                        </p>
                        <p class="text-[11px] text-muted-foreground line-clamp-2">
                          {sim.ai_analysis}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
            </div>

            {/* Quick Actions */}
            <div class="glass-card p-6">
              <div class="flex items-center justify-between mb-6">
                <div>
                  <p class="text-[10px] uppercase tracking-[0.2em] font-bold text-muted-foreground mb-1">
                    Quick Access
                  </p>
                  <h3 class="ui-h3 font-bold text-foreground">
                    Actions
                  </h3>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <ActionCard
                  title="New Agreement"
                  subtitle="Create with AI assist"
                  href="/mou/new"
                  icon="mou"
                />
                <ActionCard
                  title="Search"
                  subtitle="Query your library"
                  href="/search"
                  icon="search"
                />
                <ActionCard
                  title="All Agreements"
                  subtitle="View full list"
                  href="/mou"
                  icon="folder"
                />
                <ActionCard
                  title="Analytics"
                  subtitle="Insights & metrics"
                  href="/analytics"
                  icon="analytics"
                />
                <ActionCard
                  title="Partners"
                  subtitle="Network directory"
                  href="/parties"
                  icon="network"
                />
                <ActionCard
                  title="Synthesis"
                  subtitle="AI risk analysis"
                  href="/synthesis"
                  icon="shield"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

// ── Sub-Components ──────────────────────────────────────────────────────────

function ActionCard(
  { title, subtitle, href, icon }: {
    title: string;
    subtitle: string;
    href: string;
    icon: string;
  },
) {
  const getIcon = () => {
    switch (icon) {
      case "mou":
        return (
          <svg
            class="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 4v16m8-8H4"
            />
          </svg>
        );
      case "search":
        return (
          <svg
            class="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        );
      case "network":
        return (
          <svg
            class="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
        );
      case "shield":
        return (
          <svg
            class="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
            />
          </svg>
        );
      case "analytics":
        return (
          <svg
            class="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
            />
          </svg>
        );
      default:
        return (
          <svg
            class="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
            />
          </svg>
        );
    }
  };

  return (
    <a
      href={href}
      class="flex items-center gap-3 p-4 rounded-xl bg-background/30 border border-white/5 hover:bg-background/60 hover:border-primary/20 transition-all group"
    >
      <div class="p-2 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
        {getIcon()}
      </div>
      <div>
        <h4 class="text-xs font-bold text-foreground group-hover:text-primary transition-colors">
          {title}
        </h4>
        <p class="text-[10px] text-muted-foreground">{subtitle}</p>
      </div>
    </a>
  );
}
