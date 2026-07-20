import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../components/AppLayout.tsx";
import { queryObject } from "../../database/connection.ts";

type AnalyticsData = {
  mouByStatus: { status: string; count: number }[];
  mouByMonth: { month: string; count: number }[];
  topParties: { name: string; mou_count: number }[];
  obligationsByStatus: { status: string; count: number }[];
  riskBreakdown: {
    legal_risk_level: string;
    count: number;
    total_impact: number;
  }[];
  totalMOUs: number;
  totalObligations: number;
  completionRate: number;
};

export const handler: Handlers<AnalyticsData> = {
  async GET(_, ctx) {
    // @ts-ignore: Fresh ctx state typing
    const user = ctx.state.user as { tenant_id: string } | undefined;
    const tenantId = user?.tenant_id ?? null;

    // Use parameterized queries throughout — no string interpolation
    const [
      mouByStatus,
      mouByMonth,
      topParties,
      obligationsByStatus,
      riskBreakdown,
    ] = await Promise.all([
      tenantId
        ? queryObject<{ status: string; count: number }>(
          `SELECT status, COUNT(*)::int as count FROM mous WHERE tenant_id = $1 GROUP BY status ORDER BY count DESC`,
          [tenantId],
        )
        : queryObject<{ status: string; count: number }>(
          `SELECT status, COUNT(*)::int as count FROM mous GROUP BY status ORDER BY count DESC`,
        ),
      tenantId
        ? queryObject<{ month: string; count: number }>(
          `SELECT TO_CHAR(created_at, 'Mon YYYY') as month, COUNT(*)::int as count
               FROM mous WHERE tenant_id = $1
               GROUP BY month, DATE_TRUNC('month', created_at)
               ORDER BY DATE_TRUNC('month', created_at) ASC LIMIT 12`,
          [tenantId],
        )
        : queryObject<{ month: string; count: number }>(
          `SELECT TO_CHAR(created_at, 'Mon YYYY') as month, COUNT(*)::int as count
               FROM mous GROUP BY month, DATE_TRUNC('month', created_at)
               ORDER BY DATE_TRUNC('month', created_at) ASC LIMIT 12`,
        ),
      tenantId
        ? queryObject<{ name: string; mou_count: number }>(
          `SELECT p.name, COUNT(mp.mou_id)::int as mou_count
               FROM parties p
               JOIN mou_parties mp ON p.party_id = mp.party_id
               JOIN mous m ON mp.mou_id = m.mou_id
               WHERE m.tenant_id = $1
               GROUP BY p.party_id, p.name ORDER BY mou_count DESC LIMIT 8`,
          [tenantId],
        )
        : queryObject<{ name: string; mou_count: number }>(
          `SELECT p.name, COUNT(mp.mou_id)::int as mou_count
               FROM parties p
               JOIN mou_parties mp ON p.party_id = mp.party_id
               GROUP BY p.party_id, p.name ORDER BY mou_count DESC LIMIT 8`,
        ),
      tenantId
        ? queryObject<{ status: string; count: number }>(
          `SELECT o.status, COUNT(*)::int as count FROM obligations o
               JOIN mous m ON o.mou_id = m.mou_id
               WHERE m.tenant_id = $1
               GROUP BY o.status ORDER BY count DESC`,
          [tenantId],
        )
        : queryObject<{ status: string; count: number }>(
          `SELECT o.status, COUNT(*)::int as count FROM obligations o
               GROUP BY o.status ORDER BY count DESC`,
        ),
      tenantId
        ? queryObject<
          { legal_risk_level: string; count: number; total_impact: number }
        >(
          `SELECT legal_risk_level, COUNT(*)::int as count,
               COALESCE(SUM(estimated_impact_financial), 0)::numeric as total_impact
               FROM dispute_simulations s
               JOIN mous m ON s.mou_id = m.mou_id
               WHERE m.tenant_id = $1
               GROUP BY legal_risk_level`,
          [tenantId],
        )
        : queryObject<
          { legal_risk_level: string; count: number; total_impact: number }
        >(
          `SELECT legal_risk_level, COUNT(*)::int as count,
               COALESCE(SUM(estimated_impact_financial), 0)::numeric as total_impact
               FROM dispute_simulations
               GROUP BY legal_risk_level`,
        ),
    ]);

    const totalsRows = tenantId
      ? await queryObject<
        {
          total_mous: number;
          total_obligations: number;
          completion_rate: number;
        }
      >(
        `SELECT
            (SELECT COUNT(*)::int FROM mous WHERE tenant_id = $1) as total_mous,
            (SELECT COUNT(*)::int FROM obligations o JOIN mous m ON o.mou_id = m.mou_id WHERE m.tenant_id = $1) as total_obligations,
            COALESCE(ROUND(100.0 * COUNT(CASE WHEN o.status = 'Completed' THEN 1 END) / NULLIF(COUNT(*), 0), 1), 0)::numeric as completion_rate
           FROM obligations o JOIN mous m ON o.mou_id = m.mou_id WHERE m.tenant_id = $1`,
        [tenantId],
      )
      : await queryObject<
        {
          total_mous: number;
          total_obligations: number;
          completion_rate: number;
        }
      >(
        `SELECT
            (SELECT COUNT(*)::int FROM mous) as total_mous,
            (SELECT COUNT(*)::int FROM obligations) as total_obligations,
            COALESCE(ROUND(100.0 * COUNT(CASE WHEN status = 'Completed' THEN 1 END) / NULLIF(COUNT(*), 0), 1), 0)::numeric as completion_rate
           FROM obligations`,
      );

    return ctx.render({
      mouByStatus,
      mouByMonth,
      topParties,
      obligationsByStatus,
      riskBreakdown,
      totalMOUs: totalsRows[0]?.total_mous || 0,
      totalObligations: totalsRows[0]?.total_obligations || 0,
      completionRate: Number(totalsRows[0]?.completion_rate || 0),
    });
  },
};

// ── Color maps ─────────────────────────────────────────────
const statusColors: Record<string, string> = {
  Active: "bg-primary",
  Draft: "bg-muted-foreground/40",
  "Pending Approval": "bg-amber-500",
  Expired: "bg-rose-700",
  Terminated: "bg-rose-900",
  Renewed: "bg-emerald-400",
};

const riskColors: Record<string, string> = {
  critical: "bg-rose-600",
  high: "bg-orange-500",
  medium: "bg-amber-500",
  low: "bg-primary",
};

const obligationColors: Record<string, string> = {
  Completed: "bg-primary",
  Overdue: "bg-rose-500",
  "In Progress": "bg-amber-400",
  Pending: "bg-muted-foreground/40",
};

export default function AnalyticsHub(
  { data, state }: PageProps<AnalyticsData>,
) {
  const {
    mouByStatus,
    mouByMonth,
    topParties,
    obligationsByStatus,
    riskBreakdown,
    totalMOUs,
    totalObligations,
    completionRate,
  } = data;

  const maxMonthCount = Math.max(...mouByMonth.map((m) => m.count), 1);
  const maxPartyCount = Math.max(...topParties.map((p) => p.mou_count), 1);

  return (
    <AppLayout
      user={state.user as { name: string; role: string } | undefined}
      active="analytics"
    >
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8">
        <header class="mb-12 space-y-8">
          <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-border/50 pb-8">
            <div>
              <p class="text-sm uppercase tracking-[0.35em] text-primary font-bold mb-3">
                Protocol Intelligence
              </p>
              <h1 class="text-4xl md:text-5xl font-serif font-black tracking-tight">
                Agreement Health & Trends
              </h1>
              <p class="mt-4 max-w-2xl text-lg text-muted-foreground leading-relaxed">
                Real-time analytics on your portfolio: status breakdown,
                obligation completion, risk distribution, and party activity
                across all active protocols.
              </p>
            </div>
            <a
              href="/dashboard"
              class="rounded-full bg-background border border-border/50 px-6 py-3 text-sm font-semibold uppercase tracking-[0.28em] text-foreground shadow-sm transition hover:border-primary/50"
            >
              Back to dashboard
            </a>
          </div>

          <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KpiCard
              label="Total MOUs"
              value={totalMOUs}
              color="text-foreground"
            />
            <KpiCard
              label="Total Obligations"
              value={totalObligations}
              color="text-primary"
            />
            <KpiCard
              label="Completion Rate"
              value={`${completionRate}%`}
              color={completionRate >= 70 ? "text-primary" : "text-amber-400"}
            />
            <KpiCard
              label="Risk Simulations"
              value={riskBreakdown.reduce((a, r) => a + r.count, 0)}
              color="text-rose-400"
            />
          </div>
        </header>

        {/* ── Row 1: Status Bars + Obligation Bars ── */}
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <ChartCard title="Agreement Status Breakdown">
            <div class="space-y-4">
              {mouByStatus.map((item) => {
                const pct = totalMOUs > 0
                  ? Math.round((item.count / totalMOUs) * 100)
                  : 0;
                return (
                  <div key={item.status}>
                    <div class="flex justify-between items-center mb-2">
                      <span class="text-sm font-bold text-foreground">
                        {item.status}
                      </span>
                      <span class="text-xs font-mono text-muted-foreground">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div class="h-2 bg-border/30 rounded-full overflow-hidden">
                      <div
                        class={`h-full rounded-full transition-all duration-700 ${
                          statusColors[item.status] || "bg-muted-foreground/40"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </ChartCard>

          <ChartCard title="Obligation Health">
            <div class="space-y-4">
              {obligationsByStatus.map((item) => {
                const total = obligationsByStatus.reduce(
                  (a, o) => a + o.count,
                  0,
                );
                const pct = total > 0
                  ? Math.round((item.count / total) * 100)
                  : 0;
                return (
                  <div key={item.status}>
                    <div class="flex justify-between items-center mb-2">
                      <span class="text-sm font-bold text-foreground">
                        {item.status}
                      </span>
                      <span class="text-xs font-mono text-muted-foreground">
                        {item.count}
                      </span>
                    </div>
                    <div class="h-2 bg-border/30 rounded-full overflow-hidden">
                      <div
                        class={`h-full rounded-full transition-all duration-700 ${
                          obligationColors[item.status] ||
                          "bg-muted-foreground/40"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </ChartCard>
        </div>

        {/* ── Row 2: Growth Timeline ── */}
        <ChartCard title="Agreement Growth Over Time" class="mb-6">
          {mouByMonth.length === 0
            ? (
              <p class="text-muted-foreground italic text-center py-8">
                Not enough data yet.
              </p>
            )
            : (
              <div class="flex items-end gap-2 h-40 pt-4">
                {mouByMonth.map((item) => {
                  const heightPct = Math.round(
                    (item.count / maxMonthCount) * 100,
                  );
                  return (
                    <div
                      key={item.month}
                      class="flex-1 flex flex-col items-center gap-2 group"
                    >
                      <div class="relative flex-1 w-full flex flex-col justify-end">
                        <span class="text-[10px] text-muted-foreground font-mono text-center opacity-0 group-hover:opacity-100 transition-opacity mb-1">
                          {item.count}
                        </span>
                        <div
                          class="bg-primary/50 hover:bg-primary transition-colors rounded-t-lg w-full border border-primary/20"
                          style={{ height: `${Math.max(heightPct, 4)}%` }}
                        />
                      </div>
                      <span class="text-[8px] font-mono text-muted-foreground uppercase rotate-45 origin-left mt-2 whitespace-nowrap">
                        {item.month}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
        </ChartCard>

        {/* ── Row 3: Top Partners + Risk ── */}
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ChartCard title="Top Partner Entities">
            <div class="space-y-4">
              {topParties.length === 0
                ? (
                  <p class="text-muted-foreground italic">
                    No partner data yet.
                  </p>
                )
                : topParties.map((party, idx) => {
                  const pct = Math.round(
                    (party.mou_count / maxPartyCount) * 100,
                  );
                  return (
                    <div key={party.name}>
                      <div class="flex justify-between items-center mb-2">
                        <div class="flex items-center gap-2">
                          <span class="text-[10px] font-bold text-muted-foreground/50">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span class="text-sm font-bold text-foreground truncate max-w-[180px]">
                            {party.name}
                          </span>
                        </div>
                        <span class="text-xs font-mono text-muted-foreground">
                          {party.mou_count} MOUs
                        </span>
                      </div>
                      <div class="h-2 bg-border/30 rounded-full overflow-hidden">
                        <div
                          class="h-full bg-primary/60 hover:bg-primary rounded-full transition-colors"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </ChartCard>

          <ChartCard title="AI Risk Simulation Breakdown">
            {riskBreakdown.length === 0
              ? (
                <div class="text-center py-8">
                  <p class="text-muted-foreground italic">
                    No simulations run yet. The engine monitors your agreements
                    24/7.
                  </p>
                </div>
              )
              : (
                <div class="space-y-5">
                  {["critical", "high", "medium", "low"].map((level) => {
                    const found = riskBreakdown.find((r) =>
                      r.legal_risk_level === level
                    );
                    if (!found) return null;
                    return (
                      <div key={level} class="flex items-center gap-4">
                        <div
                          class={`w-3 h-3 rounded-full shrink-0 ${
                            riskColors[level]
                          }`}
                        />
                        <div class="flex-1">
                          <div class="flex justify-between items-center">
                            <span class="text-sm font-bold capitalize text-foreground">
                              {level} Risk
                            </span>
                            <span class="text-xs font-mono text-muted-foreground">
                              {found.count} sims · Ksh{" "}
                              {Number(found.total_impact).toLocaleString()}{" "}
                              exposure
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
          </ChartCard>
        </div>
      </div>
    </AppLayout>
  );
}

// ── Sub-components ──────────────────────────────────────────
function KpiCard(
  { label, value, color }: {
    label: string;
    value: string | number;
    color: string;
  },
) {
  return (
    <div class="glass-card p-6">
      <p class="text-muted-foreground text-xs font-bold uppercase tracking-widest mb-3">
        {label}
      </p>
      <div class={`text-4xl font-serif font-black ${color}`}>{value}</div>
    </div>
  );
}

function ChartCard(
  { title, children, class: cls = "" }: {
    title: string;
    children: preact.ComponentChildren;
    class?: string;
  },
) {
  return (
    <div class={`glass-card p-8 ${cls}`}>
      <h3 class="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-6 pb-4 border-b border-border/50">
        {title}
      </h3>
      {children}
    </div>
  );
}

{/* aria-label */}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
