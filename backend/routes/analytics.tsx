import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../islands/AppLayout.tsx";
import { queryObject } from "../../database/connection.ts";
import AnalyticsRefreshIsland from "../islands/AnalyticsRefreshIsland.tsx";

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

    const tid = tenantId ? [tenantId] : [];
    const tenantJoin = tenantId ? "JOIN mous m ON o.mou_id = m.mou_id" : "";
    const tenantJoinAlt = tenantId ? "JOIN mous m ON s.mou_id = m.mou_id" : "";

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
         GROUP BY o.status ORDER BY count DESC`,
        tid,
      ),

      // 4. Obligations by type
      queryObject<ObligationByType>(
        `SELECT COALESCE(o.obligation_type, 'General') as obligation_type, COUNT(*)::int as count
         FROM obligations o ${tenantJoin}
         GROUP BY obligation_type ORDER BY count DESC LIMIT 8`,
        tid,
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
         GROUP BY p.party_id, p.name
         ORDER BY total DESC LIMIT 10`,
        tid,
      ),

      // 6. Risk breakdown
      queryObject<RiskData>(
        `SELECT s.legal_risk_level, COUNT(*)::int as count,
                COALESCE(SUM(s.estimated_impact_financial), 0)::numeric as total_impact
         FROM dispute_simulations s ${tenantJoinAlt}
         GROUP BY s.legal_risk_level`,
        tid,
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
         ORDER BY o.due_date ASC LIMIT 15`,
        tid,
      ),

      // 8. Obligation velocity (created vs completed per month)
      queryObject<ObligationVelocity>(
        `SELECT TO_CHAR(created_at, 'Mon') as month,
                COUNT(*)::int as created,
                COUNT(CASE WHEN status = 'Completed' THEN 1 END)::int as completed
         FROM obligations o ${tenantJoin}
         GROUP BY month, DATE_TRUNC('month', created_at)
         ORDER BY DATE_TRUNC('month', created_at) DESC LIMIT 8`,
        tid,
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
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin}) as "totalObligations",
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin} WHERE o.status = 'Completed') as "completedObligations",
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin} WHERE o.status = 'Overdue') as "overdueObligations",
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin} WHERE o.due_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '14 days' AND o.status != 'Completed') as "upcomingDeadlines",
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
         GROUP BY o.due_date ORDER BY o.due_date`,
        tid,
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
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin} AND o.created_at >= DATE_TRUNC('month', CURRENT_DATE)) as obls_this,
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin} AND o.created_at >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month') AND o.created_at < DATE_TRUNC('month', CURRENT_DATE)) as obls_last,
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin} AND o.status = 'Completed' AND o.completion_date >= DATE_TRUNC('month', CURRENT_DATE)) as completed_this,
           (SELECT COUNT(*)::int FROM obligations o ${tenantJoin} AND o.status = 'Completed' AND o.completion_date >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month') AND o.completion_date < DATE_TRUNC('month', CURRENT_DATE)) as completed_last`,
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

// ── SVG Donut Chart ─────────────────────────────────────────────────────────

function DonutChart(
  { data, colors, size = 200, strokeWidth = 28 }: {
    data: { label: string; value: number }[];
    colors: string[];
    size?: number;
    strokeWidth?: number;
  },
) {
  const total = data.reduce((a, d) => a + d.value, 0);
  if (total === 0) {
    return (
      <div
        style={{ width: `${size}px`, height: `${size}px` }}
        class="rounded-full border-4 border-border/30 flex items-center justify-center"
      >
        <span class="text-xs text-muted-foreground">No data</span>
      </div>
    );
  }

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercent = 0;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {data.map((item, i) => {
        const percent = item.value / total;
        const strokeDasharray = `${circumference * percent} ${
          circumference * (1 - percent)
        }`;
        const rotation = cumulativePercent * 360 - 90;
        cumulativePercent += percent;

        return (
          <circle
            key={item.label}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={colors[i % colors.length]}
            stroke-width={strokeWidth}
            stroke-dasharray={strokeDasharray}
            transform={`rotate(${rotation} ${size / 2} ${size / 2})`}
            class="transition-all duration-700"
          />
        );
      })}
      <text
        x="50%"
        y="46%"
        text-anchor="middle"
        class="fill-foreground font-serif font-black"
        font-size="28"
      >
        {total}
      </text>
      <text
        x="50%"
        y="62%"
        text-anchor="middle"
        class="fill-muted-foreground"
        font-size="10"
        letter-spacing="0.15em"
      >
        TOTAL
      </text>
    </svg>
  );
}

// ── SVG Progress Ring ───────────────────────────────────────────────────────

function ProgressRing(
  { value, max, size = 80, strokeWidth = 8, color = "#16a34a", label }: {
    value: number;
    max: number;
    size?: number;
    strokeWidth?: number;
    color?: string;
    label?: string;
  },
) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const percent = max > 0 ? value / max : 0;
  const offset = circumference * (1 - percent);

  return (
    <div class="flex flex-col items-center gap-2">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          stroke-width={strokeWidth}
          class="text-border/30"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          stroke-width={strokeWidth}
          stroke-dasharray={circumference}
          stroke-dashoffset={offset}
          stroke-linecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          class="transition-all duration-1000"
        />
        <text
          x="50%"
          y="50%"
          text-anchor="middle"
          dominant-baseline="central"
          class="fill-foreground font-mono font-bold"
          font-size={size * 0.22}
        >
          {Math.round(percent * 100)}%
        </text>
      </svg>
      {label && (
        <span class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
          {label}
        </span>
      )}
    </div>
  );
}

// ── Heatmap Grid ────────────────────────────────────────────────────────────

function HeatmapGrid(
  { data, startDate }: { data: HeatmapDay[]; startDate: Date },
) {
  const weeks: HeatmapDay[][] = [];
  const lookup = new Map(data.map((d) => [d.date, d]));

  // Build 8 weeks of grid
  for (let w = 0; w < 8; w++) {
    const week: HeatmapDay[] = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + w * 7 + d);
      const key = date.toISOString().slice(0, 10);
      week.push(
        lookup.get(key) || { date: key, count: 0, overdue: 0 },
      );
    }
    weeks.push(week);
  }

  const maxCount = Math.max(...data.map((d) => d.count), 1);

  return (
    <div class="overflow-x-auto">
      <div class="flex gap-1">
        {weeks.map((week, wi) => (
          <div key={wi} class="flex flex-col gap-1">
            {week.map((day) => {
              const intensity = day.count / maxCount;
              const bg = day.overdue > 0
                ? `rgba(220, 38, 38, ${Math.max(intensity * 0.8, 0.15)})`
                : day.count > 0
                ? `rgba(22, 163, 74, ${Math.max(intensity * 0.7, 0.1)})`
                : "rgba(148, 163, 184, 0.05)";
              return (
                <div
                  key={day.date}
                  class="w-5 h-5 rounded-sm transition-colors relative group cursor-default"
                  style={{ backgroundColor: bg }}
                >
                  <div class="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-foreground text-background text-[9px] rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                    {day.date.slice(5)}: {day.count} due
                    {day.overdue > 0 ? ` (${day.overdue} overdue)` : ""}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div class="flex items-center gap-4 mt-3 text-[9px] text-muted-foreground">
        <div class="flex items-center gap-1">
          <div class="w-3 h-3 rounded-sm bg-border/10" /> No obligations
        </div>
        <div class="flex items-center gap-1">
          <div class="w-3 h-3 rounded-sm bg-primary/30" /> Due
        </div>
        <div class="flex items-center gap-1">
          <div class="w-3 h-3 rounded-sm bg-red-500/50" /> Overdue
        </div>
      </div>
    </div>
  );
}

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
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8">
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
              ? "text-green-500"
              : "text-amber-500"}
            trend={trends.completedThisMonth - trends.completedLastMonth}
          />
          <KPICard
            label="Overdue"
            value={kpi.overdueObligations}
            sub="need attention"
            color={kpi.overdueObligations > 0
              ? "text-red-500"
              : "text-green-500"}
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
            <div class="flex items-center gap-6">
              <DonutChart
                data={mouByStatus.map((s) => ({
                  label: s.status,
                  value: s.count,
                }))}
                colors={mouStatusColors}
                size={160}
              />
              <div class="flex-1 space-y-2">
                {mouByStatus.map((s, i) => (
                  <div key={s.status} class="flex items-center gap-2 text-xs">
                    <div
                      class="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: mouStatusColors[i] }}
                    />
                    <span class="font-bold text-foreground">{s.status}</span>
                    <span class="ml-auto font-mono text-muted-foreground">
                      {s.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </SectionCard>

          {/* Obligation Status Donut */}
          <SectionCard title="Obligation Health">
            <div class="flex items-center gap-6">
              <DonutChart
                data={obligationsByStatus.map((s) => ({
                  label: s.status,
                  value: s.count,
                }))}
                colors={obligationStatusColors}
                size={160}
              />
              <div class="flex-1 space-y-2">
                {obligationsByStatus.map((s, i) => (
                  <div key={s.status} class="flex items-center gap-2 text-xs">
                    <div
                      class="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: obligationStatusColors[i] }}
                    />
                    <span class="font-bold text-foreground">{s.status}</span>
                    <span class="ml-auto font-mono text-muted-foreground">
                      {s.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </SectionCard>

          {/* Compliance Score */}
          <SectionCard title="Compliance Score">
            <div class="flex flex-col items-center justify-center py-4 gap-6">
              <ProgressRing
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
              />
              <div class="grid grid-cols-3 gap-4 w-full">
                <div class="text-center">
                  <p class="text-lg font-black text-green-500">
                    {kpi.completedObligations}
                  </p>
                  <p class="text-[9px] uppercase tracking-widest text-muted-foreground">
                    Done
                  </p>
                </div>
                <div class="text-center">
                  <p class="text-lg font-black text-amber-500">
                    {kpi.upcomingDeadlines}
                  </p>
                  <p class="text-[9px] uppercase tracking-widest text-muted-foreground">
                    Due Soon
                  </p>
                </div>
                <div class="text-center">
                  <p class="text-lg font-black text-red-500">
                    {kpi.overdueObligations}
                  </p>
                  <p class="text-[9px] uppercase tracking-widest text-muted-foreground">
                    Overdue
                  </p>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* ── Row 2: Growth Timeline + Velocity ── */}
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <SectionCard title="Agreement Growth">
            {mouByMonth.length === 0
              ? (
                <p class="text-muted-foreground italic text-center py-8">
                  Not enough data yet.
                </p>
              )
              : (
                <div class="flex items-end gap-1.5 h-40 pt-2">
                  {mouByMonth.map((item) => {
                    const maxCount = Math.max(
                      ...mouByMonth.map((m) => m.count),
                      1,
                    );
                    const heightPct = (item.count / maxCount) * 100;
                    return (
                      <div
                        key={item.month + item.date}
                        class="flex-1 flex flex-col items-center gap-1 group"
                      >
                        <div class="relative flex-1 w-full flex flex-col justify-end">
                          <span class="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-mono text-foreground opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                            {item.count}
                          </span>
                          <div
                            class="bg-primary/60 hover:bg-primary transition-colors rounded-t-sm w-full border border-primary/20"
                            style={{ height: `${Math.max(heightPct, 3)}%` }}
                          />
                        </div>
                        <span class="text-[8px] font-mono text-muted-foreground uppercase">
                          {item.month}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
          </SectionCard>

          <SectionCard title="Obligation Velocity">
            {velocity.length === 0
              ? (
                <p class="text-muted-foreground italic text-center py-8">
                  No obligation data yet.
                </p>
              )
              : (
                <div class="space-y-3">
                  {velocity.map((v) => {
                    const maxV = Math.max(
                      ...velocity.map((x) => Math.max(x.created, x.completed)),
                      1,
                    );
                    return (
                      <div key={v.month} class="flex items-center gap-3">
                        <span class="text-[10px] font-mono text-muted-foreground w-8 shrink-0">
                          {v.month}
                        </span>
                        <div class="flex-1 space-y-1">
                          <div class="flex items-center gap-2">
                            <div class="h-2 bg-border/20 rounded-full flex-1 overflow-hidden">
                              <div
                                class="h-full bg-primary/60 rounded-full transition-all duration-700"
                                style={{
                                  width: `${(v.created / maxV) * 100}%`,
                                }}
                              />
                            </div>
                            <span class="text-[9px] font-mono text-muted-foreground w-6 text-right">
                              {v.created}
                            </span>
                          </div>
                          <div class="flex items-center gap-2">
                            <div class="h-2 bg-border/20 rounded-full flex-1 overflow-hidden">
                              <div
                                class="h-full bg-green-500/60 rounded-full transition-all duration-700"
                                style={{
                                  width: `${(v.completed / maxV) * 100}%`,
                                }}
                              />
                            </div>
                            <span class="text-[9px] font-mono text-muted-foreground w-6 text-right">
                              {v.completed}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div class="flex items-center gap-4 text-[9px] text-muted-foreground pt-2">
                    <div class="flex items-center gap-1">
                      <div class="w-3 h-2 bg-primary/60 rounded" /> Created
                    </div>
                    <div class="flex items-center gap-1">
                      <div class="w-3 h-2 bg-green-500/60 rounded" /> Completed
                    </div>
                  </div>
                </div>
              )}
          </SectionCard>
        </div>

        {/* ── Row 3: Heatmap ── */}
        <div class="mb-8">
          <SectionCard title="Obligation Deadline Heatmap (Next 60 Days)">
            <HeatmapGrid data={heatmap} startDate={heatmapStart} />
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
                  <p className="text-2xl font-black text-green-500">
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
              trend > 0 ? "text-green-500" : "text-red-500"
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
