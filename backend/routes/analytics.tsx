import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../frontend/components/AppLayout.tsx";
import { queryObject } from "../../database/connection.ts";

type AnalyticsData = {
  mouByStatus: { status: string; count: number }[];
  mouByMonth: { month: string; count: number }[];
  topParties: { name: string; mou_count: number }[];
  obligationsByStatus: { status: string; count: number }[];
  riskBreakdown: { legal_risk_level: string; count: number; total_impact: number }[];
  totalMOUs: number;
  totalObligations: number;
  completionRate: number;
};

export const handler: Handlers<AnalyticsData> = {
  async GET(_, ctx) {
    // @ts-ignore: Fresh ctx state typing
    const user = ctx.state.user as { tenant_id: string } | undefined;
    const tenantFilter = user?.tenant_id
      ? `WHERE m.tenant_id = '${user.tenant_id}'`
      : "";

    const [mouByStatus, mouByMonth, topParties, obligationsByStatus, riskBreakdown] =
      await Promise.all([
        queryObject<{ status: string; count: number }>(
          `SELECT status, COUNT(*)::int as count FROM mous ${
            tenantFilter.replace("m.", "")
          } GROUP BY status ORDER BY count DESC`,
        ),
        queryObject<{ month: string; count: number }>(
          `SELECT TO_CHAR(created_at, 'Mon YYYY') as month, COUNT(*)::int as count
           FROM mous ${tenantFilter.replace("m.", "")}
           GROUP BY month, DATE_TRUNC('month', created_at)
           ORDER BY DATE_TRUNC('month', created_at) ASC LIMIT 12`,
        ),
        queryObject<{ name: string; mou_count: number }>(
          `SELECT p.name, COUNT(mp.mou_id)::int as mou_count
           FROM parties p
           JOIN mou_parties mp ON p.party_id = mp.party_id
           JOIN mous m ON mp.mou_id = m.mou_id ${tenantFilter}
           GROUP BY p.party_id, p.name ORDER BY mou_count DESC LIMIT 8`,
        ),
        queryObject<{ status: string; count: number }>(
          `SELECT o.status, COUNT(*)::int as count FROM obligations o
           JOIN mous m ON o.mou_id = m.mou_id ${tenantFilter}
           GROUP BY o.status ORDER BY count DESC`,
        ),
        queryObject<{ legal_risk_level: string; count: number; total_impact: number }>(
          `SELECT legal_risk_level, COUNT(*)::int as count,
           COALESCE(SUM(estimated_impact_financial), 0)::numeric as total_impact
           FROM dispute_simulations s
           JOIN mous m ON s.mou_id = m.mou_id ${tenantFilter}
           GROUP BY legal_risk_level`,
        ),
      ]);

    const totals = await queryObject<{
      total_mous: number;
      total_obligations: number;
      completion_rate: number;
    }>(
      `SELECT
        (SELECT COUNT(*)::int FROM mous ${tenantFilter.replace("m.", "")}) as total_mous,
        (SELECT COUNT(*)::int FROM obligations o JOIN mous m ON o.mou_id = m.mou_id ${tenantFilter}) as total_obligations,
        COALESCE(ROUND(100.0 * COUNT(CASE WHEN o.status = 'Completed' THEN 1 END) / NULLIF(COUNT(*), 0), 1), 0)::numeric as completion_rate
       FROM obligations o JOIN mous m ON o.mou_id = m.mou_id ${tenantFilter}`,
    );

    return ctx.render({
      mouByStatus,
      mouByMonth,
      topParties,
      obligationsByStatus,
      riskBreakdown,
      totalMOUs: totals[0]?.total_mous || 0,
      totalObligations: totals[0]?.total_obligations || 0,
      completionRate: Number(totals[0]?.completion_rate || 0),
    });
  },
};

// ── Color maps ──────────────────────────────────────────────────────────────
const statusColors: Record<string, string> = {
  Active: "bg-emerald-500",
  Draft: "bg-slate-500",
  "Pending Approval": "bg-amber-500",
  Expired: "bg-rose-700",
  Terminated: "bg-rose-900",
  Renewed: "bg-cyan-500",
};

const riskColors: Record<string, string> = {
  critical: "bg-rose-600",
  high: "bg-orange-500",
  medium: "bg-amber-500",
  low: "bg-emerald-500",
};

export default function AnalyticsHub(
  { data, state }: PageProps<AnalyticsData>,
) {
  const { mouByStatus, mouByMonth, topParties, obligationsByStatus, riskBreakdown, totalMOUs, totalObligations, completionRate } =
    data;

  const maxMonthCount = Math.max(...mouByMonth.map((m) => m.count), 1);
  const maxPartyCount = Math.max(...topParties.map((p) => p.mou_count), 1);

  return (
    <AppLayout
      user={state.user as { name: string; role: string } | undefined}
      active="analytics"
    >
      <div class="min-h-screen bg-[#0A0F1C] text-gray-200 p-4 md:p-8">
        {/* ── Header ── */}
        <header class="mb-12 border-b border-slate-800 pb-8">
          <div class="flex items-center gap-3 mb-2">
            <div class="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></div>
            <span class="text-xs font-bold uppercase tracking-widest text-cyan-500">
              Live Intelligence
            </span>
          </div>
          <h1 class="text-4xl md:text-5xl font-extrabold text-white tracking-tight">
            Analytics Hub
          </h1>
          <p class="text-slate-400 mt-2 text-lg">
            Real-time visibility into the entire MOU network.
          </p>
        </header>

        {/* ── KPI Strip ── */}
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          <KpiCard label="Total MOUs" value={totalMOUs} color="text-white" />
          <KpiCard
            label="Total Obligations"
            value={totalObligations}
            color="text-cyan-400"
          />
          <KpiCard
            label="Completion Rate"
            value={`${completionRate}%`}
            color={completionRate >= 70 ? "text-emerald-400" : "text-amber-400"}
          />
          <KpiCard
            label="Risk Simulations"
            value={riskBreakdown.reduce((a, r) => a + r.count, 0)}
            color="text-rose-400"
          />
        </div>

        {/* ── Row 1: Status Donut + Obligation Bars ── */}
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* MOU by Status */}
          <ChartCard title="MOU Status Breakdown">
            <div class="space-y-3">
              {mouByStatus.map((item) => {
                const pct = totalMOUs > 0
                  ? Math.round((item.count / totalMOUs) * 100)
                  : 0;
                return (
                  <div key={item.status}>
                    <div class="flex justify-between items-center mb-1">
                      <span class="text-sm text-slate-300">{item.status}</span>
                      <span class="text-xs font-mono text-slate-400">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div class="h-2.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        class={`h-full rounded-full transition-all duration-700 ${
                          statusColors[item.status] || "bg-slate-600"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </ChartCard>

          {/* Obligation Status */}
          <ChartCard title="Obligation Health">
            <div class="space-y-3">
              {obligationsByStatus.map((item) => {
                const total = obligationsByStatus.reduce(
                  (a, o) => a + o.count,
                  0,
                );
                const pct = total > 0
                  ? Math.round((item.count / total) * 100)
                  : 0;
                const barColor = item.status === "Completed"
                  ? "bg-emerald-500"
                  : item.status === "Overdue"
                  ? "bg-rose-500"
                  : item.status === "In Progress"
                  ? "bg-cyan-500"
                  : "bg-slate-500";
                return (
                  <div key={item.status}>
                    <div class="flex justify-between items-center mb-1">
                      <span class="text-sm text-slate-300">{item.status}</span>
                      <span class="text-xs font-mono text-slate-400">
                        {item.count}
                      </span>
                    </div>
                    <div class="h-2.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        class={`h-full rounded-full transition-all duration-700 ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </ChartCard>
        </div>

        {/* ── Row 2: MOU Growth Timeline ── */}
        <ChartCard title="MOU Growth Over Time" class="mb-6">
          {mouByMonth.length === 0
            ? (
              <p class="text-slate-500 italic text-center py-8">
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
                        <span class="text-[10px] text-slate-500 font-mono text-center opacity-0 group-hover:opacity-100 transition-opacity mb-1">
                          {item.count}
                        </span>
                        <div
                          class="bg-cyan-500/60 hover:bg-cyan-400 transition-colors rounded-t-sm w-full border border-cyan-500/30"
                          style={{ height: `${Math.max(heightPct, 4)}%` }}
                        />
                      </div>
                      <span class="text-[8px] font-mono text-slate-500 uppercase rotate-45 origin-left mt-2 whitespace-nowrap">
                        {item.month}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
        </ChartCard>

        {/* ── Row 3: Top Partners + Risk Breakdown ── */}
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Top Partners */}
          <ChartCard title="Top Partner Entities">
            <div class="space-y-3">
              {topParties.length === 0
                ? (
                  <p class="text-slate-500 italic">No partner data yet.</p>
                )
                : (
                  topParties.map((party, idx) => {
                    const pct = Math.round(
                      (party.mou_count / maxPartyCount) * 100,
                    );
                    return (
                      <div key={party.name}>
                        <div class="flex justify-between items-center mb-1">
                          <div class="flex items-center gap-2">
                            <span class="text-[10px] font-bold text-slate-600">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <span class="text-sm text-slate-300 truncate max-w-[180px]">
                              {party.name}
                            </span>
                          </div>
                          <span class="text-xs font-mono text-slate-400">
                            {party.mou_count} MOUs
                          </span>
                        </div>
                        <div class="h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            class="h-full bg-indigo-500/70 hover:bg-indigo-400 rounded-full transition-colors"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
            </div>
          </ChartCard>

          {/* AI Risk Breakdown */}
          <ChartCard title="AI Risk Simulation Breakdown">
            {riskBreakdown.length === 0
              ? (
                <div class="text-center py-8">
                  <p class="text-slate-500 italic">
                    No simulations run yet. The engine monitors your MOUs 24/7.
                  </p>
                </div>
              )
              : (
                <div class="space-y-4">
                  {["critical", "high", "medium", "low"].map((level) => {
                    const found = riskBreakdown.find((r) =>
                      r.legal_risk_level === level
                    );
                    if (!found) return null;
                    return (
                      <div key={level} class="flex items-center gap-4">
                        <div
                          class={`w-3 h-3 rounded-full ${riskColors[level]}`}
                        />
                        <div class="flex-1">
                          <div class="flex justify-between items-center">
                            <span class="text-sm capitalize text-slate-300">
                              {level}
                            </span>
                            <span class="text-xs font-mono text-slate-400">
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

// ── Sub-components ───────────────────────────────────────────────────────────

function KpiCard(
  { label, value, color }: {
    label: string;
    value: string | number;
    color: string;
  },
) {
  return (
    <div class="p-6 rounded-2xl bg-slate-900/40 border border-slate-800">
      <p class="text-slate-400 text-xs font-bold uppercase tracking-wider mb-2">
        {label}
      </p>
      <div class={`text-3xl font-extrabold ${color}`}>{value}</div>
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
    <div
      class={`p-6 rounded-2xl bg-slate-900/30 border border-slate-800 backdrop-blur-sm ${cls}`}
    >
      <h3 class="text-sm font-bold uppercase tracking-widest text-slate-400 mb-5 pb-4 border-b border-slate-800">
        {title}
      </h3>
      {children}
    </div>
  );
}
