// routes/dashboard.tsx
import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../islands/AppLayout.tsx";
import {
  DashboardStats,
  DisputeSimulation,
  getRecentSimulations,
  getTenantStats,
} from "../../database/models/engine_views.ts";
import { getAccessibleMOUsForTenant, MOU } from "../../database/models/mou.ts";
import { getTenantById, Tenant } from "../../database/models/tenant.ts";

type DashboardData = {
  stats: DashboardStats | null;
  mous: MOU[];
  recentSimulations: DisputeSimulation[];
  tenant: Tenant | null;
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

    return ctx.render({
      stats,
      mous,
      recentSimulations,
      tenant,
      isGuest: req.url.includes("guest=true"),
    });
  },
};

export default function Dashboard({ data, state }: PageProps<DashboardData>) {
  const { stats, mous, recentSimulations, tenant } = data;

  // @ts-ignore: Deno Fresh ctx.state typing doesn't expose custom state fields
  const user = state.user as { name: string; role: string } | undefined;

  let segmentMessage =
    "Get the pulse of your active MOUs, partner credibility, and legal risk alerts in one continuous view.";
  if (tenant?.organization_type === "university") {
    segmentMessage =
      "Manage academic partnerships, research grants, and student exchange agreements efficiently.";
  } else if (tenant?.organization_type === "government") {
    segmentMessage =
      "Oversee public sector MOUs, compliance requirements, and inter-agency collaborations.";
  } else if (tenant?.organization_type === "ngo") {
    segmentMessage =
      "Track donor agreements, project MOUs, and implementation partnerships.";
  } else if (tenant?.organization_type === "corporate") {
    segmentMessage =
      "Monitor B2B contracts, vendor agreements, and joint venture protocols.";
  }

  return (
    <AppLayout user={user} active="dashboard">
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8 xl:p-12 relative overflow-hidden">
        {/* Subtle Ambient Background Gradients for Liquid Glass Effect */}
        <div class="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-[120px] pointer-events-none">
        </div>
        <div class="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-accent/10 rounded-full blur-[120px] pointer-events-none">
        </div>

        <div class="relative z-10 max-w-7xl mx-auto space-y-8">
          {/* HERO SECTION */}
          <header class="glass-card p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8 border-b-0">
            <div class="flex-1">
              <div class="inline-flex items-center gap-3 mb-4">
                <span class="text-xs uppercase tracking-[0.2em] font-bold text-primary bg-primary/10 px-3 py-1 rounded-full">
                  {tenant?.organization_type
                    ? tenant.organization_type
                    : "Workspace"}
                </span>
                <span class="text-sm font-medium text-muted-foreground">
                  Welcome back, {user?.name}
                </span>
              </div>
              <h1 class="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight mb-4">
                Operational control for every agreement.
              </h1>
              <p class="max-w-2xl text-lg text-muted-foreground leading-relaxed">
                {segmentMessage}
              </p>
            </div>

            <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <div class="flex items-center justify-between gap-6 px-6 py-4 rounded-2xl bg-background/50 border border-white/5 shadow-inner">
                <div>
                  <p class="text-[10px] uppercase tracking-[0.25em] text-muted-foreground font-bold">
                    Wallet
                  </p>
                  <p class="text-xl font-black text-foreground mt-1 flex items-center gap-2">
                    {tenant?.wallet_balance ?? 0}
                    <span class="text-sm text-muted-foreground font-medium">
                      Tokens
                    </span>
                  </p>
                </div>
                <a
                  href="/settings/billing"
                  class="bg-foreground/5 hover:bg-foreground/10 transition-colors text-foreground text-xs font-bold px-4 py-2 rounded-xl uppercase tracking-widest"
                >
                  Top Up
                </a>
              </div>
              <a
                href="/mou/new"
                class="btn h-full py-4 text-sm"
              >
                New Agreement
              </a>
            </div>
          </header>

          <div class="grid grid-cols-1 xl:grid-cols-12 gap-8">
            {/* MAIN CONTENT AREA */}
            <div class="xl:col-span-8 space-y-8">
              {/* PULSE METRICS */}
              <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
                <StatCard
                  title="Active Agreements"
                  value={stats?.active_mous || 0}
                  color="text-primary"
                />
                <StatCard
                  title="Pending Signatures"
                  value={stats?.pending_signatures || 0}
                  color="text-accent"
                />
                <StatCard
                  title="Pending Approvals"
                  value={stats?.pending_approvals || 0}
                  color="text-primary"
                />
                <StatCard
                  title="Reminder Queue"
                  value={stats?.pending_reminders || 0}
                  color="text-accent"
                />
                <StatCard
                  title="Overdue Obligations"
                  value={stats?.overdue_obligations || 0}
                  color="text-rose-500"
                />
                <StatCard
                  title="Finalization Rate"
                  value={stats?.finalization_rate || 0}
                  suffix="%"
                  color="text-foreground"
                />
              </div>

              {/* ACTION HUB (Consolidated) */}
              <div class="glass-card p-8">
                <div class="flex items-center justify-between mb-8">
                  <div>
                    <h2 class="text-2xl font-bold text-foreground">
                      Action Hub
                    </h2>
                    <p class="text-sm text-muted-foreground mt-2">
                      Launch workflows and review network credibility
                    </p>
                  </div>
                  <div class="hidden sm:flex h-12 w-12 rounded-2xl bg-primary/10 items-center justify-center text-primary">
                    <svg
                      class="w-6 h-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M13 10V3L4 14h7v7l9-11h-7z"
                      />
                    </svg>
                  </div>
                </div>

                <div class="grid md:grid-cols-2 gap-4">
                  <ActionCard
                    title="Draft New Agreement"
                    subtitle="Create an AI-assisted protocol"
                    href="/mou/new"
                    icon="mou"
                  />
                  <ActionCard
                    title="Semantic Search"
                    subtitle="Query document library in plain language"
                    href="/search"
                    icon="search"
                  />
                  <ActionCard
                    title="Active Agreements"
                    subtitle="Track execution & finalization"
                    href="/mou"
                    icon="folder"
                  />
                  <ActionCard
                    title="Risk Synthesis"
                    subtitle="Run deep AI review on drafts"
                    href="/synthesis"
                    icon="shield"
                  />
                  <ActionCard
                    title="Partner Network"
                    subtitle="Review credibility signals & history"
                    href="/parties"
                    icon="network"
                  />
                  <ActionCard
                    title="Platform Analytics"
                    subtitle="View agreement status insights & rate metrics"
                    href="/analytics"
                    icon="analytics"
                  />
                </div>
              </div>
            </div>

            {/* SIDEBAR */}
            <div class="xl:col-span-4 space-y-8">
              {/* TIMELINE / RISK ALERTS */}
              <div class="glass-card p-8 h-full">
                <div class="flex items-center justify-between mb-6">
                  <div>
                    <p class="text-[10px] uppercase tracking-[0.2em] font-bold text-muted-foreground mb-1">
                      Live Pulse
                    </p>
                    <h3 class="text-lg font-bold text-foreground">
                      Recent Risk Alerts
                    </h3>
                  </div>
                  <div class="inline-flex items-center gap-2 rounded-full bg-rose-500/10 px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] font-bold text-rose-500">
                    <span class="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                    Active
                  </div>
                </div>

                <div class="relative border-l border-white/10 ml-3 space-y-6 pb-4">
                  {recentSimulations.length === 0
                    ? (
                      <div class="pl-6 pt-2 space-y-4">
                        <p class="text-sm text-muted-foreground">
                          System monitoring is active. No immediate risks
                          detected in pending agreements.
                        </p>
                        <a
                          href="/synthesis"
                          class="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
                        >
                          Open Synthesis Room →
                        </a>
                      </div>
                    )
                    : (
                      recentSimulations.map((simulation) => (
                        <div
                          key={simulation.simulation_id}
                          class="relative pl-6"
                        >
                          {/* Timeline Node */}
                          <span class="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-4 ring-background/50" />

                          <div class="bg-background/40 p-4 rounded-2xl border border-white/5 hover:bg-background/60 transition-colors">
                            <p class="text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-bold mb-1">
                              {new Date(simulation.created_at)
                                .toLocaleDateString()}
                            </p>
                            <h4 class="text-sm font-bold text-foreground mb-2">
                              {simulation.scenario_title}
                            </h4>
                            <p class="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                              {simulation.ai_analysis}
                            </p>
                            <a
                              href="/synthesis"
                              class="mt-3 inline-block text-[11px] font-bold uppercase tracking-widest text-primary hover:text-primary/80 transition-colors"
                            >
                              Review Details →
                            </a>
                          </div>
                        </div>
                      ))
                    )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

function StatCard(
  { title, value, color, suffix }: {
    title: string;
    value: number;
    color: string;
    suffix?: string;
  },
) {
  return (
    <div class="glass-card p-5 hover:bg-white/[0.02] dark:hover:bg-white/[0.02] transition-colors group">
      <h3 class="text-muted-foreground text-[10px] font-bold tracking-[0.2em] uppercase mb-2 truncate">
        {title}
      </h3>
      <div class={`text-3xl font-black ${color} flex items-baseline gap-1`}>
        {value}
        {suffix && <span class="text-lg opacity-80">{suffix}</span>}
      </div>
    </div>
  );
}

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
            class="w-5 h-5"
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
      case "network":
        return (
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
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
        );
      case "shield":
        return (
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
              d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
            />
          </svg>
        );
      default:
        return (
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
              d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
            />
          </svg>
        );
    }
  };

  return (
    <a
      href={href}
      class="block p-5 rounded-2xl bg-background/30 border border-white/5 hover:bg-background/60 hover:border-primary/30 transition-all group"
    >
      <div class="flex items-start gap-4">
        <div class="p-2 rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
          {getIcon()}
        </div>
        <div>
          <h4 class="text-sm font-bold text-foreground mb-1 group-hover:text-primary transition-colors">
            {title}
          </h4>
          <p class="text-xs text-muted-foreground">{subtitle}</p>
        </div>
      </div>
    </a>
  );
}
