import { useEffect, useState } from "preact/hooks";

interface AnalyticsSnapshot {
  totalMOUs: number;
  activeMOUs: number;
  totalObligations: number;
  completedObligations: number;
  overdueObligations: number;
  completionRate: number;
  upcomingDeadlines: number;
  complianceScore: number;
}

interface ActivityEvent {
  id: string;
  type:
    | "mou_created"
    | "mou_signed"
    | "obligation_completed"
    | "obligation_overdue"
    | "reminder_sent"
    | "milestone_reached";
  title: string;
  detail: string;
  timestamp: string;
  entity_type: string;
  entity_id: string;
}

const ACTIVITY_ICONS: Record<string, string> = {
  mou_created: "📋",
  mou_signed: "✍️",
  obligation_completed: "✅",
  obligation_overdue: "🚨",
  reminder_sent: "🔔",
  milestone_reached: "🎯",
};

const ACTIVITY_COLORS: Record<string, string> = {
  mou_created: "border-l-blue-500",
  mou_signed: "border-l-green-500",
  obligation_completed: "border-l-green-500",
  obligation_overdue: "border-l-red-500",
  reminder_sent: "border-l-amber-500",
  milestone_reached: "border-l-purple-500",
};

export default function AnalyticsRefreshIsland({
  initialKpi,
  refreshInterval = 60000,
}: {
  initialKpi: AnalyticsSnapshot;
  refreshInterval?: number;
}) {
  const [_kpi, setKpi] = useState(initialKpi);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [showActivity, setShowActivity] = useState(false);

  // Auto-refresh KPI data
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        setIsRefreshing(true);
        const res = await fetch("/api/analytics/kpi");
        if (res.ok) {
          const data = await res.json();
          setKpi(data.kpi);
          setLastRefresh(new Date());
        }
      } catch {
        // silently fail
      } finally {
        setIsRefreshing(false);
      }
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [refreshInterval]);

  // Fetch recent activity
  useEffect(() => {
    fetchActivity();
    const interval = setInterval(fetchActivity, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchActivity = async () => {
    try {
      const res = await fetch("/api/analytics/activity");
      if (res.ok) {
        const data = await res.json();
        setActivity(data.events || []);
      }
    } catch {
      // silently fail
    }
  };

  const refreshNow = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/analytics/kpi");
      if (res.ok) {
        const data = await res.json();
        setKpi(data.kpi);
        setLastRefresh(new Date());
      }
    } catch {
      // silently fail
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div class="space-y-6">
      {/* ── Live Status Bar ── */}
      <div class="flex items-center justify-between border-2 border-border/30 px-4 py-2">
        <div class="flex items-center gap-3">
          <div
            class={`w-2 h-2 rounded-full ${
              isRefreshing ? "bg-amber-400 animate-pulse" : "bg-green-500"
            }`}
          />
          <span class="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
            {isRefreshing ? "Refreshing..." : "Live"}
          </span>
          <span class="text-[9px] font-mono text-muted-foreground/60">
            Updated {lastRefresh.toLocaleTimeString("en-GB", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>
        <div class="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowActivity(!showActivity)}
            class="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground transition-colors"
          >
            {showActivity ? "Hide Feed" : "Live Feed"}
            {activity.length > 0 && (
              <span class="ml-1.5 px-1.5 py-0.5 bg-primary/20 text-primary text-[8px] font-black rounded-full">
                {activity.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={refreshNow}
            disabled={isRefreshing}
            class="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* ── Live Activity Feed ── */}
      {showActivity && (
        <div class="border-4 border-foreground bg-background p-6 shadow-[12px_12px_0px_0px_currentColor] shadow-foreground">
          <h3 class="text-xs font-black uppercase tracking-[0.35em] text-muted-foreground mb-4 pb-3 border-b-2 border-foreground">
            Live Activity Feed
          </h3>
          {activity.length === 0
            ? (
              <p class="text-muted-foreground italic text-center py-4 text-sm">
                No recent activity. Events appear here in real time.
              </p>
            )
            : (
              <div class="space-y-2 max-h-[300px] overflow-y-auto">
                {activity.map((event) => (
                  <div
                    key={event.id}
                    class={`flex items-start gap-3 p-3 border-l-4 bg-primary/5 hover:bg-primary/10 transition-colors ${
                      ACTIVITY_COLORS[event.type] || "border-l-border"
                    }`}
                  >
                    <span class="text-lg shrink-0 mt-0.5">
                      {ACTIVITY_ICONS[event.type] || "📌"}
                    </span>
                    <div class="flex-1 min-w-0">
                      <p class="text-sm font-bold text-foreground truncate">
                        {event.title}
                      </p>
                      <p class="text-xs text-muted-foreground truncate">
                        {event.detail}
                      </p>
                    </div>
                    <span class="text-[9px] font-mono text-muted-foreground/60 shrink-0 mt-1">
                      {formatRelativeTime(event.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            )}
        </div>
      )}
    </div>
  );
}

function formatRelativeTime(timestamp: string): string {
  const now = Date.now();
  const then = new Date(timestamp).getTime();
  const diffMs = now - then;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}
