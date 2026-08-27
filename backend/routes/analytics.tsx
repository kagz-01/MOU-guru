import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../islands/AppLayout.tsx";
import { queryObject } from "../../database/connection.ts";
import AnalyticsRefreshIsland from "../islands/AnalyticsRefreshIsland.tsx";
import AnalyticsFilterIsland from "../islands/AnalyticsFilterIsland.tsx";
import DonutChartIsland from "../islands/charts/DonutChartIsland.tsx";
import HeatmapIsland from "../islands/charts/HeatmapIsland.tsx";
import ProgressRingIsland from "../islands/charts/ProgressRingIsland.tsx";
import BarChartIsland from "../islands/charts/BarChartIsland.tsx";

// ── Data Types ──────────────────────────────────────────────────────────────

type KPIData = {
  totalMOUs: number;
  activeMOUs: number;
  totalObligations: number;
  completedObligations: number;
  overdueObligations: number;
  completionRate: number;
  upcomingDeadlines: number;
  totalRemindersSent: number;
  financialExposure: number;
  complianceScore: number;
};

type MOUStatus = { status: string; count: number };
type MOUMonthly = { month: string; count: number; date: string };
type ObligationByStatus = { status: string; count: number };
type ObligationByType = { obligation_type: string; count: number };
type PartyActivity = {
  name: string;
  total: number;
  completed: number;
  overdue: number;
};
type RiskData = {
  legal_risk_level: string;
  count: number;
  total_impact: number;
};
type UpcomingDeadline = {
  title: string;
  mou_title: string;
  due_date: string;
  days_until: number;
  status: string;
  obligation_type: string;
};
type ObligationVelocity = {
  month: string;
  created: number;
  completed: number;
};
type DepartmentMOUs = { department: string; count: number };
type ReminderStats = {
  total_sent: number;
  total_failed: number;
  email_sent: number;
  sms_sent: number;
  in_app_sent: number;
};
type HeatmapDay = {
  date: string;
  count: number;
  overdue: number;
};

type Department = {
  department_id: string;
  name: string;
};

type AnalyticsData = {
  kpi: KPIData;
  mouByStatus: MOUStatus[];
  mouByMonth: MOUMonthly[];
  obligationsByStatus: ObligationByStatus[];
  obligationsByType: ObligationByType[];
  topParties: PartyActivity[];
  riskBreakdown: RiskData[];
  upcomingDeadlines: UpcomingDeadline[];
  velocity: ObligationVelocity[];
  departmentMOUs: DepartmentMOUs[];
  reminderStats: ReminderStats;
  heatmap: HeatmapDay[];
  departments: Department[];
  filters: {
    range: string;
    dept: string;
  };
  trends: {
    mousThisMonth: number;
    mousLastMonth: number;
    obligationsThisMonth: number;
    obligationsLastMonth: number;
    completedThisMonth: number;
    completedLastMonth: number;
  };
};

// ── Handler ─────────────────────────────────────────────────────────────────

export const handler: Handlers<AnalyticsData> = {
  async GET(_, ctx) {
    const user = ctx.state.user as { tenant_id: string } | undefined;
    const tenantId = user?.tenant_id ?? null;

    // Read filter params from URL
    const url = new URL(ctx.url);
    const rangeParam = url.searchParams.get("range") || "all";
    const deptParam = url.searchParams.get("dept") || "";

    // Compute date bounds
    let dateFilter = "";
    const now = new Date();
    if (rangeParam !== "all") {
      const rangeMap: Record<string, number> = {
        "30d": 30,
        "90d": 90,
        "6m": 180,
        "1y": 365,
        ytd: Math.floor(
          (now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) /
            86400000,
        ),
      };
      const days = rangeMap[rangeParam];
      if (days) {
        const startDate = new Date(now);
        startDate.setDate(startDate.getDate() - days);
        dateFilter = ` AND o.created_at >= '${
          startDate.toISOString().slice(0, 10)
        }'::date`;
      }
    }

    const tid = tenantId ? [tenantId] : [];
    const tenantJoin = tenantId ? "JOIN mous m ON o.mou_id = m.mou_id" : "";
    const tenantJoinAlt = tenantId ? "JOIN mous m ON s.mou_id = m.mou_id" : "";

    // Department filter for queries that can use it
    const deptFilter = deptParam
      ? ` AND o.responsible_party_id IN (SELECT party_id FROM parties WHERE department_id = '${deptParam}')`
      : "";
    const deptFilterMou = deptParam
      ? ` AND m.owning_department_id = '${deptParam}'`
      : "";

    // Run all queries in parallel
    const [
      mouStatusRows,
      mouMonthlyRows,
      obligationStatusRows,
      obligationTypeRows,
      partyRows,
      riskRows,
      upcomingRows,
      velocityRows,
      deptRows,
      reminderRows,
      kpiRows,
      heatmapRows,
      trendRows,
      departmentRows,
    ] = await Promise.all([
      // 1. MOUs by status
      queryObject<MOUStatus>(
        `SELECT status, COUNT(*)::int as count FROM mous ${
          tenantId ? "WHERE tenant_id = $1" : ""
        } GROUP BY status ORDER BY count DESC`,
        tid,
      ),

      // 2. MOUs by month (last 12 months)
      queryObject<MOUMonthly>(
        `SELECT TO_CHAR(created_at, 'Mon') as month, COUNT(*)::int as count,
                TO_CHAR(created_at, 'YYYY-MM') as date
         FROM mous ${tenantId ? "WHERE tenant_id = $1" : ""}
         GROUP BY month, date
         ORDER BY date DESC LIMIT 12`,
        tid,
      ),

      // 3. Obligations by status
      queryObject<ObligationByStatus>(
        `SELECT o.status, COUNT(*)::int as count
         FROM obligations o ${tenantJoin}
         WHERE 1=1 ${dateFilter} ${deptFilter}
         GROUP BY o.status ORDER BY count DESC`,
        tenantId ? tid : [],
      ),

      // 4. Obligations by type
      queryObject<ObligationByType>(
        `SELECT COALESCE(o.obligation_type, 'General') as obligation_type, COUNT(*)::int as count
         FROM obligations o ${tenantJoin}
         WHERE 1=1 ${dateFilter} ${deptFilter}
         GROUP BY obligation_type ORDER BY count DESC LIMIT 8`,
        tenantId ? tid : [],
      ),

      // 5. Party activity (completed vs overdue)
      queryObject<PartyActivity>(
        `SELECT p.name,
                COUNT(*)::int as total,
                COUNT(CASE WHEN o.status = 'Completed' THEN 1 END)::int as completed,
                COUNT(CASE WHEN o.status = 'Overdue' THEN 1 END)::int as overdue
         FROM obligations o
         JOIN parties p ON o.responsible_party_id = p.party_id
         ${tenantJoin}
         WHERE 1=1 ${dateFilter} ${deptFilter}
         GROUP BY p.party_id, p.name
         ORDER BY total DESC LIMIT 10`,
        tenantId ? tid : [],
      ),

      // 6. Risk breakdown
      queryObject<RiskData>(
        `SELECT s.legal_risk_level, COUNT(*)::int as count,
                COALESCE(SUM(s.estimated_impact_financial), 0)::numeric as total_impact
         FROM dispute_simulations s ${tenantJoinAlt}
         WHERE 1=1 ${dateFilter}
         GROUP BY s.legal_risk_level`,
        tenantId ? tid : [],
      ),

      // 7. Upcoming deadlines (next 30 days)
      queryObject<UpcomingDeadline>(
        `SELECT o.title, m.title as mou_title, o.due_date::text,
                (o.due_date - CURRENT_DATE)::int as days_until,
                o.status, COALESCE(o.obligation_type, 'General') as obligation_type
         FROM obligations o
         JOIN mous m ON o.mou_id = m.mou_id
         WHERE o.status IN ('Pending', 'In Progress')
           AND o.due_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days'
           ${tenantId ? "AND m.tenant_id = $1" : ""}
           ${deptFilterMou}
         ORDER BY o.due_date ASC LIMIT 15`,
        tid,
      ),

      // 8. Obligation velocity (created vs completed per month)
      queryObject<ObligationVelocity>(
        `SELECT TO_CHAR(created_at, 'Mon') as month,
                COUNT(*)::int as created,
                COUNT(CASE WHEN status = 'Completed' THEN 1 END)::int as completed
         FROM obligations o ${tenantJoin}
         WHERE 1=1 ${dateFilter} ${deptFilter}
         GROUP BY month, DATE_TRUNC('month', created_at)
         ORDER BY DATE_TRUNC('month', created_at) DESC LIMIT 8`,
        tenantId ? tid : [],
      ),

      // 9. Department MOU distribution
      queryObject<DepartmentMOUs>(
        `SELECT COALESCE(d.name, 'Unassigned') as department, COUNT(*)::int as count
         FROM mous m
         LEFT JOIN departments d ON m.owning_department_id = d.department_id
         ${tenantId ? "WHERE m.tenant_id = $1" : ""}
         GROUP BY department ORDER BY count DESC`,
        tid,
      ),

      // 10. Reminder stats
      queryObject<ReminderStats>(
        `SELECT
           COUNT(*)::int as total_sent,
           COUNT(CASE WHEN status = 'Failed' THEN 1 END)::int as total_failed,
           COUNT(CASE WHEN reminder_type = 'email' AND status = 'Sent' THEN 1 END)::int as email_sent,
           COUNT(CASE WHEN reminder_type = 'sms' AND status = 'Sent' THEN 1 END)::int as sms_sent,
           COUNT(CASE WHEN reminder_type = 'in_app' AND status = 'Sent' THEN 1 END)::int as in_app_sent
         FROM reminders`,
        [],
      ),

      // 11. KPI totals
      queryObject<KPIData>(
        `SELECT
           (SELECT COUNT(*)::int FROM mous ${
          tenantId ? "WHERE tenant_id = $1" : ""
        }) as "totalMOUs",
           (SELECT COUNT(*)::int FROM mous ${
          tenantId
            ? "WHERE tenant_id = $1 AND status = 'Active'"
            : "WHERE status = 'Active'"
        }) as "activeMOUs",
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin} WHERE 1=1 ${dateFilter} ${deptFilter}) as "totalObligations",
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin} WHERE o.status = 'Completed' ${dateFilter} ${deptFilter}) as "completedObligations",
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin} WHERE o.status = 'Overdue' ${dateFilter} ${deptFilter}) as "overdueObligations",
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin} WHERE o.due_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '14 days' AND o.status != 'Completed' ${deptFilter}) as "upcomingDeadlines",
           (SELECT COUNT(*)::int FROM reminders) as "totalRemindersSent"
         `,
        tid,
      ),

      // 12. Heatmap: obligation due dates for next 60 days
      queryObject<HeatmapDay>(
        `SELECT o.due_date::text as date, COUNT(*)::int as count,
                COUNT(CASE WHEN o.status = 'Overdue' THEN 1 END)::int as overdue
         FROM obligations o ${tenantJoin}
         WHERE o.due_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '60 days'
         ${deptFilter}
         GROUP BY o.due_date ORDER BY o.due_date`,
        tenantId ? tid : [],
      ),

      // 13. Trend data (this month vs last month)
      queryObject<{
        mous_this: number;
        mous_last: number;
        obls_this: number;
        obls_last: number;
        completed_this: number;
        completed_last: number;
      }>(
        `SELECT
           (SELECT COUNT(*)::int FROM mous ${
          tenantId ? "WHERE tenant_id = $1 AND" : "WHERE"
        } created_at >= DATE_TRUNC('month', CURRENT_DATE)) as mous_this,
           (SELECT COUNT(*)::int FROM mous ${
          tenantId ? "WHERE tenant_id = $1 AND" : "WHERE"
        } created_at >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month') AND created_at < DATE_TRUNC('month', CURRENT_DATE)) as mous_last,
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin} WHERE 1=1 ${deptFilter} AND o.created_at >= DATE_TRUNC('month', CURRENT_DATE)) as obls_this,
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin} WHERE 1=1 ${deptFilter} AND o.created_at >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month') AND o.created_at < DATE_TRUNC('month', CURRENT_DATE)) as obls_last,
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin} WHERE 1=1 ${deptFilter} AND o.status = 'Completed' AND o.completion_date >= DATE_TRUNC('month', CURRENT_DATE)) as completed_this,
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin} WHERE 1=1 ${deptFilter} AND o.status = 'Completed' AND o.completion_date >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month') AND o.completion_date < DATE_TRUNC('month', CURRENT_DATE)) as completed_last`,
        tid,
      ),

      // 14. Departments list (for filter dropdown)
      queryObject<Department>(
        `SELECT department_id, name FROM departments ${
          tenantId ? "WHERE tenant_id = $1" : ""
        } ORDER BY name`,
        tid,
      ),
    ]);

    const kpiBase: KPIData = {
      totalMOUs: kpiRows[0]?.totalMOUs || 0,
      activeMOUs: kpiRows[0]?.activeMOUs || 0,
      totalObligations: kpiRows[0]?.totalObligations || 0,
      completedObligations: kpiRows[0]?.completedObligations || 0,
      overdueObligations: kpiRows[0]?.overdueObligations || 0,
      completionRate: 0,
      upcomingDeadlines: kpiRows[0]?.upcomingDeadlines || 0,
      totalRemindersSent: kpiRows[0]?.totalRemindersSent || 0,
      financialExposure: Number(
        riskRows.reduce((a, r) => a + Number(r.total_impact), 0),
      ),
      complianceScore: 0,
    };

    // Compute rates
    if (kpiBase.totalObligations > 0) {
      kpiBase.completionRate = Math.round(
        (kpiBase.completedObligations / kpiBase.totalObligations) * 100,
      );
    }
    // Compliance score: completion rate minus overdue penalty
    const overdueRate = kpiBase.totalObligations > 0
      ? (kpiBase.overdueObligations / kpiBase.totalObligations) * 100
      : 0;
    kpiBase.complianceScore = Math.max(
      0,
      Math.round(kpiBase.completionRate - overdueRate),
    );

    return ctx.render({
      kpi: kpiBase,
      mouByStatus: mouStatusRows,
      mouByMonth: mouMonthlyRows.reverse(),
      obligationsByStatus: obligationStatusRows,
      obligationsByType: obligationTypeRows,
      topParties: partyRows,
      riskBreakdown: riskRows,
      upcomingDeadlines: upcomingRows,
      velocity: velocityRows.reverse(),
      departmentMOUs: deptRows,
      reminderStats: reminderRows[0] || {
        total_sent: 0,
        total_failed: 0,
        email_sent: 0,
        sms_sent: 0,
        in_app_sent: 0,
      },
      heatmap: heatmapRows,
      departments: departmentRows,
      filters: {
        range: rangeParam,
        dept: deptParam,
      },
      trends: {
        mousThisMonth: trendRows[0]?.mous_this || 0,
        mousLastMonth: trendRows[0]?.mous_last || 0,
        obligationsThisMonth: trendRows[0]?.obls_this || 0,
        obligationsLastMonth: trendRows[0]?.obls_last || 0,
        completedThisMonth: trendRows[0]?.completed_this || 0,
        completedLastMonth: trendRows[0]?.completed_last || 0,
      },
    });
  },
};

// ── Color Maps ──────────────────────────────────────────────────────────────

const STATUS_COLORS: Record<string, string> = {
  Active: "#16a34a",
  Draft: "#94a3b8",
  "Pending Approval": "#f59e0b",
  Expired: "#dc2626",
  Terminated: "#7f1d1d",
  Renewed: "#3b82f6",
};

const OBLIGATION_COLORS: Record<string, string> = {
  Completed: "#16a34a",
  Overdue: "#dc2626",
  "In Progress": "#f59e0b",
  Pending: "#94a3b8",
  Waived: "#6366f1",
};

const RISK_COLORS: Record<string, string> = {
  critical: "#dc2626",
  high: "#ea580c",
  medium: "#f59e0b",
  low: "#16a34a",
};

const TYPE_PALETTE = [
  "#3b82f6",
  "#16a34a",
  "#f59e0b",
  "#dc2626",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#84cc16",
];

// ── Main Component ──────────────────────────────────────────────────────────

export default function AnalyticsHub(
  { data, state }: PageProps<AnalyticsData>,
) {
  const {
    kpi,
    mouByStatus,
    mouByMonth,
    obligationsByStatus,
    obligationsByType,
    topParties,
    riskBreakdown,
    upcomingDeadlines,
    velocity,
    departmentMOUs,
    reminderStats,
    heatmap,
    departments,
    filters,
    trends,
  } = data;

  const heatmapStart = new Date();
  heatmapStart.setDate(heatmapStart.getDate() - heatmapStart.getDay());

  const mouStatusColors = mouByStatus.map(
    (s) => STATUS_COLORS[s.status] || "#94a3b8",
  );
  const obligationStatusColors = obligationsByStatus.map(
    (s) => OBLIGATION_COLORS[s.status] || "#94a3b8",
  );

  return (
    <AppLayout
      user={state.user as { name: string; role: string } | undefined}
      active="analytics"
    >
      <div class="bg-background text-foreground p-4 md:p-8">
        {/* ── Header ── */}
        <header class="mb-10 relative overflow-hidden p-8 md:p-12 rounded-[2rem] glass-card border border-border/40 shadow-2xl">
          <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent">
          </div>
          <div class="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p class="text-xs font-black uppercase tracking-[0.35em] text-primary mb-3">
                Agreement Intelligence
              </p>
              <h1 class="text-3xl sm:text-4xl md:text-5xl font-serif font-black tracking-tighter uppercase leading-none">
                Analytics.
              </h1>
              <p class="mt-4 max-w-2xl text-lg text-muted-foreground leading-relaxed">
                Live operational intelligence across your agreement portfolio.
                Obligation health, risk exposure, party activity, and compliance
                scoring — updated in real time.
              </p>
            </div>
            <div class="flex items-center gap-3">
              <a
                href="/dashboard"
                class="inline-flex items-center gap-2 px-6 py-3 font-bold bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl transition-all shadow-lg shadow-primary/20 text-xs uppercase tracking-[0.28em]"
              >
                Dashboard
              </a>
            </div>
          </div>
        </header>

        {/* ── Live Refresh Island ── */}
        <AnalyticsRefreshIsland initialKpi={kpi} />

        {/* ── Filter Bar ── */}
        <div class="mb-8">
          <AnalyticsFilterIsland
            departments={departments}
            currentRange={filters.range}
            currentDept={filters.dept}
          />
        </div>

        {/* ── KPI Row ── */}
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-10">
          <KPICard
            label="Total MOUs"
            value={kpi.totalMOUs}
            sub={`${kpi.activeMOUs} active`}
            color="text-foreground"
            trend={trends.mousThisMonth - trends.mousLastMonth}
          />
          <KPICard
            label="Obligations"
            value={kpi.totalObligations}
            sub={`${kpi.completedObligations} completed`}
            color="text-primary"
            trend={trends.obligationsThisMonth - trends.obligationsLastMonth}
          />
          <KPICard
            label="Completion"
            value={`${kpi.completionRate}%`}
            sub="of all obligations"
            color={kpi.completionRate >= 70
              ? "text-emerald-700"
              : "text-amber-600"}
            trend={trends.completedThisMonth - trends.completedLastMonth}
          />
          <KPICard
            label="Overdue"
            value={kpi.overdueObligations}
            sub="need attention"
            color={kpi.overdueObligations > 0
              ? "text-red-600"
              : "text-emerald-700"}
          />
          <KPICard
            label="Due in 14d"
            value={kpi.upcomingDeadlines}
            sub="approaching"
            color="text-amber-500"
          />
          <KPICard
            label="Financial Risk"
            value={`Ksh ${kpi.financialExposure.toLocaleString()}`}
            sub="total exposure"
            color="text-red-400"
          />
        </div>

        {/* ── Row 1: Donut Charts + Compliance Ring ── */}
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* MOU Status Donut */}
          <SectionCard title="Agreement Status">
            <DonutChartIsland
              data={mouByStatus.map((s) => ({
                label: s.status,
                value: s.count,
              }))}
              colors={mouStatusColors}
              size={160}
            />
          </SectionCard>

          {/* Obligation Status Donut */}
          <SectionCard title="Obligation Health">
            <DonutChartIsland
              data={obligationsByStatus.map((s) => ({
                label: s.status,
                value: s.count,
              }))}
              colors={obligationStatusColors}
              size={160}
            />
          </SectionCard>

          {/* Compliance Score */}
          <SectionCard title="Compliance Score">
            <div class="flex flex-col items-center justify-center py-4">
              <ProgressRingIsland
                value={kpi.complianceScore}
                max={100}
                size={140}
                strokeWidth={12}
                color={kpi.complianceScore >= 70
                  ? "#16a34a"
                  : kpi.complianceScore >= 40
                  ? "#f59e0b"
                  : "#dc2626"}
                label="Overall"
                showDetails
                completedCount={kpi.completedObligations}
                dueSoonCount={kpi.upcomingDeadlines}
                overdueCount={kpi.overdueObligations}
              />
            </div>
          </SectionCard>
        </div>

        {/* ── Row 2: Growth Timeline + Velocity ── */}
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <SectionCard title="Agreement Growth">
            <BarChartIsland
              data={mouByMonth.map((item) => ({
                label: item.month,
                value: item.count,
              }))}
              title=""
              height={160}
              primaryColor="#3b82f6"
              showValues
            />
          </SectionCard>

          <SectionCard title="Obligation Velocity">
            <BarChartIsland
              data={velocity.map((v) => ({
                label: v.month,
                value: v.created,
                secondaryValue: v.completed,
              }))}
              title=""
              height={160}
              primaryColor="#3b82f6"
              secondaryColor="#16a34a"
              primaryLabel="Created"
              secondaryLabel="Completed"
              showValues
            />
          </SectionCard>
        </div>

        {/* ── Row 3: Heatmap ── */}
        <div class="mb-8">
          <SectionCard title="Obligation Deadline Heatmap (Next 60 Days)">
            <HeatmapIsland data={heatmap} startDate={heatmapStart} />
          </SectionCard>
        </div>

        {/* ── Row 4: Upcoming Deadlines ── */}
        <div class="mb-8">
          <SectionCard title="Upcoming Deadlines (Next 30 Days)">
            {upcomingDeadlines.length === 0
              ? (
                <p class="text-muted-foreground italic text-center py-8">
                  No obligations due in the next 30 days.
                </p>
              )
              : (
                <div class="overflow-x-auto">
                  <table class="w-full text-sm">
                    <thead>
                      <tr class="border-b-2 border-foreground">
                        <th class="text-left py-3 px-2 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                          Obligation
                        </th>
                        <th class="text-left py-3 px-2 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                          Agreement
                        </th>
                        <th class="text-left py-3 px-2 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                          Type
                        </th>
                        <th class="text-right py-3 px-2 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                          Due
                        </th>
                        <th class="text-right py-3 px-2 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                          Days
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {upcomingDeadlines.map((d, i) => (
                        <tr
                          key={i}
                          class="border-b border-border/30 hover:bg-primary/5 transition-colors"
                        >
                          <td class="py-3 px-2 font-bold text-foreground truncate max-w-[200px]">
                            {d.title}
                          </td>
                          <td class="py-3 px-2 text-muted-foreground truncate max-w-[150px]">
                            {d.mou_title}
                          </td>
                          <td class="py-3 px-2">
                            <span class="px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest border border-border/50 rounded">
                              {d.obligation_type}
                            </span>
                          </td>
                          <td class="py-3 px-2 text-right font-mono text-xs text-muted-foreground">
                            {new Date(d.due_date).toLocaleDateString("en-GB", {
                              day: "2-digit",
                              month: "short",
                            })}
                          </td>
                          <td class="py-3 px-2 text-right">
                            <span
                              class={`font-mono text-xs font-bold ${
                                d.days_until <= 3
                                  ? "text-red-500"
                                  : d.days_until <= 7
                                  ? "text-amber-500"
                                  : "text-muted-foreground"
                              }`}
                            >
                              {d.days_until}d
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
          </SectionCard>
        </div>

        {/* ── Row 5: Top Parties + Risk + Department ── */}
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <SectionCard title="Party Activity">
            {topParties.length === 0
              ? (
                <p class="text-muted-foreground italic py-4">
                  No party data yet.
                </p>
              )
              : (
                <div class="space-y-4">
                  {topParties.map((party, idx) => {
                    const maxTotal = Math.max(
                      ...topParties.map((p) => p.total),
                      1,
                    );
                    const completionPct = party.total > 0
                      ? Math.round((party.completed / party.total) * 100)
                      : 0;
                    return (
                      <div key={party.name}>
                        <div class="flex justify-between items-center mb-1.5">
                          <div class="flex items-center gap-2">
                            <span class="text-[9px] font-bold text-muted-foreground/40 font-mono">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <span class="text-xs font-bold text-foreground truncate max-w-[140px]">
                              {party.name}
                            </span>
                          </div>
                          <span class="text-[10px] font-mono text-muted-foreground">
                            {party.completed}/{party.total}
                          </span>
                        </div>
                        <div class="flex gap-1 h-2">
                          <div
                            class="bg-green-500/60 rounded-l-full transition-all duration-700"
                            style={{
                              width: `${
                                party.total > 0
                                  ? (party.completed / maxTotal) * 100
                                  : 0
                              }%`,
                            }}
                          />
                          <div
                            class="bg-red-500/60 transition-all duration-700"
                            style={{
                              width: `${
                                party.total > 0
                                  ? (party.overdue / maxTotal) * 100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                        <div class="flex justify-between text-[9px] text-muted-foreground mt-1">
                          <span>{completionPct}% completion</span>
                          {party.overdue > 0 && (
                            <span class="text-red-500">
                              {party.overdue} overdue
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
          </SectionCard>

          <SectionCard title="Risk Simulation Breakdown">
            {riskBreakdown.length === 0
              ? (
                <div class="text-center py-8">
                  <p class="text-muted-foreground italic">
                    No simulations run yet.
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
                    const maxImpact = Math.max(
                      ...riskBreakdown.map((r) => Number(r.total_impact)),
                      1,
                    );
                    return (
                      <div key={level}>
                        <div class="flex items-center justify-between mb-2">
                          <div class="flex items-center gap-2">
                            <div
                              class="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: RISK_COLORS[level] }}
                            />
                            <span class="text-xs font-bold capitalize text-foreground">
                              {level}
                            </span>
                          </div>
                          <span class="text-[10px] font-mono text-muted-foreground">
                            {found.count} sims
                          </span>
                        </div>
                        <div class="h-2 bg-border/20 rounded-full overflow-hidden mb-1">
                          <div
                            class="h-full rounded-full transition-all duration-700"
                            style={{
                              width: `${
                                (Number(found.total_impact) / maxImpact) * 100
                              }%`,
                              backgroundColor: RISK_COLORS[level],
                            }}
                          />
                        </div>
                        <p class="text-[10px] font-mono text-muted-foreground">
                          Ksh {Number(found.total_impact).toLocaleString()}{" "}
                          exposure
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
          </SectionCard>

          <SectionCard title="Department Distribution">
            {departmentMOUs.length === 0
              ? (
                <p class="text-muted-foreground italic py-4">
                  No department data.
                </p>
              )
              : (
                <div class="space-y-3">
                  {departmentMOUs.map((dept, i) => {
                    const maxDept = Math.max(
                      ...departmentMOUs.map((d) => d.count),
                      1,
                    );
                    return (
                      <div key={dept.department}>
                        <div class="flex justify-between items-center mb-1.5">
                          <span class="text-xs font-bold text-foreground truncate max-w-[150px]">
                            {dept.department}
                          </span>
                          <span class="text-[10px] font-mono text-muted-foreground">
                            {dept.count}
                          </span>
                        </div>
                        <div class="h-2 bg-border/20 rounded-full overflow-hidden">
                          <div
                            class="h-full rounded-full transition-all duration-700"
                            style={{
                              width: `${(dept.count / maxDept) * 100}%`,
                              backgroundColor:
                                TYPE_PALETTE[i % TYPE_PALETTE.length],
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
          </SectionCard>
        </div>

        {/* ── Row 6: Obligation Types + Notification Delivery ── */}
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <SectionCard title="Obligation Types">
            {obligationsByType.length === 0
              ? (
                <p class="text-muted-foreground italic text-center py-8">
                  No obligation type data.
                </p>
              )
              : (
                <div class="grid grid-cols-2 gap-3">
                  {obligationsByType.map((t, i) => (
                    <div
                      key={t.obligation_type}
                      class="border-2 border-border/30 p-3 flex items-center gap-3"
                    >
                      <div
                        class="w-8 h-8 rounded flex items-center justify-center text-white text-xs font-black shrink-0"
                        style={{
                          backgroundColor:
                            TYPE_PALETTE[i % TYPE_PALETTE.length],
                        }}
                      >
                        {t.count}
                      </div>
                      <div>
                        <p class="text-xs font-bold text-foreground capitalize">
                          {t.obligation_type}
                        </p>
                        <p class="text-[9px] text-muted-foreground">
                          {kpi.totalObligations > 0
                            ? Math.round((t.count / kpi.totalObligations) * 100)
                            : 0}% of total
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
          </SectionCard>

          <SectionCard title="Notification Delivery">
            <div class="space-y-4">
              <div class="grid grid-cols-3 gap-4">
                <div class="text-center p-3 border-2 border-border/30">
                  <p className="text-2xl font-black text-foreground">
                    {reminderStats.total_sent}
                  </p>
                  <p class="text-[9px] uppercase tracking-widest text-muted-foreground mt-1">
                    Total Sent
                  </p>
                </div>
                <div className="text-center p-3 border-2 border-border/30">
                  <p className="text-2xl font-black text-emerald-700">
                    {reminderStats.total_sent - reminderStats.total_failed}
                  </p>
                  <p class="text-[9px] uppercase tracking-widest text-muted-foreground mt-1">
                    Delivered
                  </p>
                </div>
                <div className="text-center p-3 border-2 border-border/30">
                  <p className="text-2xl font-black text-red-500">
                    {reminderStats.total_failed}
                  </p>
                  <p class="text-[9px] uppercase tracking-widest text-muted-foreground mt-1">
                    Failed
                  </p>
                </div>
              </div>
              <div class="space-y-2">
                <ChannelBar
                  label="Email"
                  sent={reminderStats.email_sent}
                  total={reminderStats.total_sent}
                  color="#3b82f6"
                />
                <ChannelBar
                  label="SMS"
                  sent={reminderStats.sms_sent}
                  total={reminderStats.total_sent}
                  color="#16a34a"
                />
                <ChannelBar
                  label="In-App"
                  sent={reminderStats.in_app_sent}
                  total={reminderStats.total_sent}
                  color="#f59e0b"
                />
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </AppLayout>
  );
}

// ── Sub-Components ──────────────────────────────────────────────────────────

function KPICard(
  { label, value, sub, color, trend }: {
    label: string;
    value: string | number;
    sub: string;
    color: string;
    trend?: number;
  },
) {
  return (
    <div class="glass-card rounded-[1.5rem] p-5 border border-border/40 shadow-xl relative overflow-hidden group hover:border-primary/30 transition-all bg-background/50 backdrop-blur-xl">
      <p class="text-[9px] font-black uppercase tracking-[0.25em] text-muted-foreground mb-2">
        {label}
      </p>
      <div class="flex items-end gap-2">
        <div class={`text-2xl font-serif font-black ${color}`}>{value}</div>
        {trend !== undefined && trend !== 0 && (
          <span
            class={`text-[10px] font-bold mb-1 ${
              trend > 0 ? "text-emerald-700" : "text-red-600"
            }`}
          >
            {trend > 0 ? "↑" : "↓"}
            {Math.abs(trend)}
          </span>
        )}
      </div>
      <p class="text-[10px] text-muted-foreground mt-1">{sub}</p>
    </div>
  );
}

function SectionCard(
  { title, children }: {
    title: string;
    children: preact.ComponentChildren;
  },
) {
  return (
    <div class="glass-card rounded-[2rem] p-6 md:p-8 border border-border/40 shadow-2xl relative overflow-hidden group bg-background/50 backdrop-blur-xl">
      <h3 class="text-xs font-bold uppercase tracking-[0.35em] text-muted-foreground mb-6 pb-4 border-b border-border/20">
        {title}
      </h3>
      {children}
    </div>
  );
}

function ChannelBar(
  { label, sent, total, color }: {
    label: string;
    sent: number;
    total: number;
    color: string;
  },
) {
  const pct = total > 0 ? (sent / total) * 100 : 0;
  return (
    <div class="flex items-center gap-3">
      <span class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground w-12 shrink-0">
        {label}
      </span>
      <div class="flex-1 h-2 bg-border/20 rounded-full overflow-hidden">
        <div
          class="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <span class="text-[10px] font-mono text-muted-foreground w-8 text-right">
        {sent}
      </span>
    </div>
  );
}
