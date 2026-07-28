// routes/dashboard.tsx
import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../components/AppLayout.tsx";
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
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8">
        <header class="mb-12 flex flex-col gap-8">
          <div class="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 border-b border-border/50 pb-8">
            <div>
              <p class="text-sm uppercase tracking-[0.35em] text-primary font-bold mb-3">
                Dashboard {tenant?.organization_type
                  ? `— ${tenant.organization_type.toUpperCase()}`
                  : ""}
              </p>
              <h1 class="text-4xl md:text-5xl font-serif font-black tracking-tight">
                Operational control for every agreement.
              </h1>
              <p class="mt-4 max-w-2xl text-lg text-muted-foreground leading-relaxed">
                {segmentMessage}
              </p>
            </div>

            <div class="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div class="rounded-3xl border border-primary/20 bg-primary/5 px-5 py-4 shadow-sm animate-fade-in flex gap-6">
                <div>
                  <p class="text-sm uppercase tracking-[0.35em] text-muted-foreground">
                    Welcome back
                  </p>
                  <p class="text-xl font-bold text-foreground mt-2">
                    {user?.name}
                  </p>
                </div>
                <div class="border-l border-primary/20 pl-6">
                  <p class="text-sm uppercase tracking-[0.35em] text-muted-foreground">
                    Wallet
                  </p>
                  <p class="text-xl font-bold text-amber-500 mt-2 flex items-center gap-2">
                    {tenant?.wallet_balance ?? 0} Tokens
                    <a
                      href="/settings/billing"
                      class="text-[10px] bg-amber-500/20 text-amber-500 px-2 py-1 rounded-full hover:bg-amber-500/40 uppercase tracking-widest"
                    >
                      Top Up
                    </a>
                  </p>
                </div>
              </div>
              <a
                href="/mou/new"
                class="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold uppercase tracking-[0.28em] text-primary-foreground shadow-lg shadow-primary/10 transition hover:bg-primary/90"
              >
                New Agreement
              </a>
            </div>
          </div>

          <div class="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
            <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
              <StatCard
                title="Active agreements"
                value={stats?.active_mous || 0}
                color="text-primary"
              />
              <StatCard
                title="Pending signatures"
                value={stats?.pending_signatures || 0}
                color="text-accent"
              />
              <StatCard
                title="Pending approvals"
                value={stats?.pending_approvals || 0}
                color="text-primary"
              />
              <StatCard
                title="Reminder queue"
                value={stats?.pending_reminders || 0}
                color="text-accent"
              />
              <StatCard
                title="Overdue obligations"
                value={stats?.overdue_obligations || 0}
                color="text-rose-400"
              />
              <StatCard
                title="Finalization rate"
                value={stats?.finalization_rate || 0}
                suffix="%"
                color="text-foreground"
              />
            </div>

            <div class="rounded-[2rem] border border-border/50 bg-foreground/5 p-6 shadow-sm">
              <div class="flex items-center justify-between gap-4 mb-5">
                <div>
                  <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground">
                    Live risk pulse
                  </p>
                  <h2 class="text-2xl font-semibold text-foreground mt-3">
                    {recentSimulations.length > 0
                      ? `Latest AI risk review`
                      : "No recent alerts"}
                  </h2>
                </div>
                <div class="inline-flex items-center gap-2 rounded-full bg-accent/10 px-3 py-2 text-[11px] uppercase tracking-[0.35em] text-accent">
                  <span class="h-2 w-2 rounded-full bg-accent animate-pulse" />
                  Active
                </div>
              </div>

              <div class="space-y-4">
                {recentSimulations.length === 0
                  ? (
                    <p class="text-sm text-muted-foreground leading-relaxed">
                      The engine is ready to surface disputes, credibility gaps,
                      and signature risks as soon as an MOU requires review.
                    </p>
                  )
                  : recentSimulations.map((simulation) => (
                    <div
                      key={simulation.simulation_id}
                      class="rounded-3xl border border-border/50 bg-background/80 p-4 transition hover:border-primary/40"
                    >
                      <div class="flex items-center justify-between gap-4">
                        <div>
                          <p class="text-sm font-bold text-foreground">
                            {simulation.scenario_title}
                          </p>
                          <p class="text-xs uppercase tracking-[0.3em] text-muted-foreground mt-1">
                            {simulation.legal_risk_level.toUpperCase()} RISK •
                            {" "}
                            {new Date(simulation.created_at)
                              .toLocaleDateString()}
                          </p>
                        </div>
                        <span class="rounded-full bg-rose-500/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-rose-400">
                          Review now
                        </span>
                      </div>
                      <p class="mt-3 text-sm text-muted-foreground leading-relaxed line-clamp-3">
                        {simulation.ai_analysis}
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </header>

        <div class="space-y-12">
          <section class="grid gap-6 lg:grid-cols-[0.7fr_1.3fr]">
            <div class="rounded-[2rem] border border-border/50 bg-foreground/5 p-8 shadow-sm">
              <div class="flex items-center gap-3 mb-6">
                <div class="h-12 w-12 rounded-3xl bg-primary/10 flex items-center justify-center text-primary">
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
                      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                    />
                  </svg>
                </div>
                <div>
                  <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground">
                    Confidence summary
                  </p>
                  <h3 class="text-2xl font-semibold text-foreground mt-2">
                    Partner credibility and anchor status
                  </h3>
                </div>
              </div>
              <p class="text-sm text-muted-foreground leading-relaxed">
                This board highlights the biggest operational risks in your
                partner universe and lets you use the platform’s credible
                agreement history as a single source of truth.
              </p>
              <div class="mt-8 grid gap-4 md:grid-cols-2">
                <ActionCard
                  title="Review partner network"
                  subtitle="Detect partners with weak credibility signals."
                  href="/parties"
                />
                <ActionCard
                  title="Verify on-chain anchors"
                  subtitle="Confirm finalized MOUs are sealed and consistent."
                  href="/mou"
                />
              </div>
            </div>

            <div class="rounded-[2rem] border border-border/50 bg-foreground/5 p-8 shadow-sm">
              <div class="flex items-center gap-3 mb-6">
                <div class="h-12 w-12 rounded-3xl bg-accent/10 flex items-center justify-center text-accent">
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
                      d="M12 8c1.657 0 3-1.343 3-3S13.657 2 12 2 9 3.343 9 5s1.343 3 3 3zm0 2c-2.761 0-5 2.239-5 5v3h10v-3c0-2.761-2.239-5-5-5z"
                    />
                  </svg>
                </div>
                <div>
                  <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground">
                    Quick actions
                  </p>
                  <h3 class="text-2xl font-semibold text-foreground mt-2">
                    Start your next workflow
                  </h3>
                </div>
              </div>
              <div class="space-y-4">
                <a
                  href="/mou/new"
                  class="w-full block rounded-3xl bg-primary px-5 py-4 text-left text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
                >
                  Draft new agreement
                </a>
                <a
                  href="/parties"
                  class="w-full block rounded-3xl border border-border/50 bg-background px-5 py-4 text-left text-sm font-semibold text-foreground transition hover:border-primary/50"
                >
                  Review partner credibility
                </a>
                <a
                  href="/analytics"
                  class="w-full block rounded-3xl border border-border/50 bg-background px-5 py-4 text-left text-sm font-semibold text-foreground transition hover:border-accent/50"
                >
                  Explore agreement health
                </a>
              </div>
            </div>
          </section>

          <section class="grid gap-6 lg:grid-cols-[0.75fr_1.25fr]">
            <div class="rounded-[2rem] border border-border/50 bg-foreground/5 p-8 shadow-sm">
              <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground mb-3">
                Workflow dispatch
              </p>
              <h2 class="text-2xl font-semibold text-foreground mb-4">
                Take immediate action on agreement operations
              </h2>
              <p class="text-sm text-muted-foreground leading-relaxed mb-6">
                Choose the next operational step from your live dashboard. This
                keeps the flow from partner risk into action and verification.
              </p>
              <div class="grid gap-4">
                <ActionCard
                  title="Open agreements"
                  subtitle="Inspect status, deadlines, and finalization state for all protocols."
                  href="/mou"
                />
                <ActionCard
                  title="Inspect partners"
                  subtitle="See partner credibility summaries and active relationship coverage."
                  href="/parties"
                />
                <ActionCard
                  title="Run risk review"
                  subtitle="View the latest AI insights that matter for execution and compliance."
                  href="/synthesis"
                />
              </div>
            </div>

            <div class="rounded-[2rem] border border-border/50 bg-foreground/5 p-8 shadow-sm">
              <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground mb-3">
                Current status
              </p>
              <h2 class="text-2xl font-semibold text-foreground mb-4">
                Active operational alerts
              </h2>
              <div class="space-y-4">
                {recentSimulations.length === 0
                  ? (
                    <p class="text-sm text-muted-foreground leading-relaxed">
                      No alerts have been generated yet. The platform will flag
                      high-risk agreements once the engine detects issues.
                    </p>
                  )
                  : recentSimulations.map((simulation) => (
                    <div
                      key={simulation.simulation_id}
                      class="rounded-3xl bg-background/90 border border-border/50 p-4"
                    >
                      <div class="flex items-center justify-between gap-3">
                        <div>
                          <p class="text-sm font-semibold text-foreground">
                            {simulation.scenario_title}
                          </p>
                          <p class="text-xs uppercase tracking-[0.3em] text-muted-foreground mt-1">
                            {simulation.legal_risk_level.toUpperCase()} RISK
                          </p>
                        </div>
                        <span class="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
                          {new Date(simulation.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p class="mt-3 text-sm text-muted-foreground leading-relaxed line-clamp-4">
                        {simulation.ai_analysis}
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          </section>

          <section class="grid md:grid-cols-2 gap-6">
            {/* Agreements Quick Card */}
            <a
              href="/mou"
              class="glass-card p-8 border-l-4 border-primary/50 hover:border-primary transition-all group"
            >
              <div class="flex items-center justify-between mb-4">
                <h3 class="text-sm font-bold uppercase tracking-widest text-muted-foreground">
                  Agreements
                </h3>
                <span class="text-primary text-xs font-bold group-hover:translate-x-1 transition-transform">
                  View All →
                </span>
              </div>
              <p class="text-4xl font-serif font-black mb-2">{mous.length}</p>
              <p class="text-xs text-muted-foreground font-bold uppercase tracking-widest">
                {mous.filter((m) => m.status === "Active").length} active ·{" "}
                {mous.filter((m) => m.status === "Pending Approval").length}
                {" "}
                pending
              </p>
            </a>

            {/* Reports Quick Card */}
            <a
              href="/reports"
              class="glass-card p-8 border-l-4 border-accent/50 hover:border-accent transition-all group"
            >
              <div class="flex items-center justify-between mb-4">
                <h3 class="text-sm font-bold uppercase tracking-widest text-muted-foreground">
                  Reports
                </h3>
                <span class="text-accent text-xs font-bold group-hover:translate-x-1 transition-transform">
                  Generate →
                </span>
              </div>
              <p class="text-lg font-bold mb-2">Report Generator</p>
              <p class="text-xs text-muted-foreground font-bold uppercase tracking-widest">
                Export agreements, analytics, and compliance data
              </p>
            </a>
          </section>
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
    <div class="glass-card p-6 border-l-4 border-transparent hover:border-primary/50 transition-colors cursor-default">
      <h3 class="text-muted-foreground text-xs font-bold tracking-widest uppercase mb-3">
        {title}
      </h3>
      <div class={`text-5xl font-serif font-black ${color}`}>
        {value}
        {suffix ? <span class="text-2xl align-super">{suffix}</span> : null}
      </div>
    </div>
  );
}

function ActionCard(
  { title, subtitle, href }: {
    title: string;
    subtitle: string;
    href?: string;
  },
) {
  const CardContent = (
    <div class="rounded-3xl border border-border/40 bg-background/90 p-6 shadow-sm transition hover:-translate-y-1 hover:border-primary/40 h-full">
      <p class="text-sm uppercase tracking-[0.35em] text-muted-foreground mb-3">
        Action
      </p>
      <h3 class="text-xl font-semibold text-foreground mb-3">{title}</h3>
      <p class="text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
      {href && (
        <p class="mt-6">
          <a
            href={href}
            class="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary/80 transition"
          >
            Open
            <span aria-hidden="true">→</span>
          </a>
        </p>
      )}
    </div>
  );

  return href
    ? (
      <a href={href} class="block h-full no-underline hover:no-underline">
        {CardContent}
      </a>
    )
    : CardContent;
}
