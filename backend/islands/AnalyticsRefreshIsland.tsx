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
      <div class="flex items-center justify-between bg-background/50 backdrop-blur-xl border border-border/30 rounded-2xl px-5 py-3 shadow-lg">
        <div class="flex items-center gap-3">
          <div
            class={`w-2.5 h-2.5 rounded-full shadow-[0_0_8px_rgba(0,0,0,0.5)] ${
              isRefreshing
                ? "bg-amber-400 animate-pulse shadow-amber-400/50"
                : "bg-emerald-500 shadow-emerald-500/50"
            }`}
          />
          <span class="text-[10px] font-bold uppercase tracking-[0.2em] text-foreground">
            {isRefreshing ? "Syncing..." : "Live Connection"}
          </span>
          <span class="text-[10px] font-mono text-muted-foreground ml-2 border-l border-border/30 pl-3">
            Last update: {lastRefresh.toLocaleTimeString("en-GB", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })}
          </span>
        </div>
        <div class="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setShowActivity(!showActivity)}
            class="group flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground hover:text-foreground transition-colors"
          >
            {showActivity ? "Hide Stream" : "View Stream"}
            {activity.length > 0 && (
              <span class="px-2 py-0.5 bg-primary/20 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors text-[9px] font-black rounded-full">
                {activity.length}
              </span>
            )}
          </button>
          <div class="w-px h-4 bg-border/40" />
          <button
            type="button"
            onClick={refreshNow}
            disabled={isRefreshing}
            class="text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
          >
            Manual Sync
          </button>
        </div>
      </div>

      {/* ── Live Activity Feed ── */}
      {showActivity && (
        <div class="bg-background/40 backdrop-blur-2xl rounded-[2rem] p-6 border border-border/30 shadow-2xl animate-fade-in relative overflow-hidden">
          <div class="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent opacity-50 pointer-events-none" />
          <h3 class="text-xs font-bold uppercase tracking-[0.35em] text-muted-foreground mb-6 pb-4 border-b border-border/10 relative z-10">
            Real-Time Activity Stream
          </h3>
          <div class="relative z-10">
            {activity.length === 0
              ? (
                <div class="text-center py-8">
                  <div class="w-12 h-12 rounded-full bg-border/20 flex items-center justify-center mx-auto mb-3">
                    <span class="text-xl">📡</span>
                  </div>
                  <p class="text-muted-foreground text-sm">
                    Listening for incoming events...
                  </p>
                </div>
              )
              : (
                <div class="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                  {activity.map((event) => (
                    <div
                      key={event.id}
                      class={`flex items-start gap-4 p-4 rounded-xl border border-border/20 bg-background/50 backdrop-blur-md hover:bg-background/80 transition-all ${
                        ACTIVITY_COLORS[event.type] || "border-l-border"
                      }`}
                    >
                      <div class="w-10 h-10 rounded-full bg-background flex items-center justify-center shadow-inner shrink-0 text-lg">
                        {ACTIVITY_ICONS[event.type] || "📌"}
                      </div>
                      <div class="flex-1 min-w-0 pt-0.5">
                        <p class="text-sm font-bold text-foreground mb-0.5">
                          {event.title}
                        </p>
                        <p class="text-xs text-muted-foreground leading-relaxed">
                          {event.detail}
                        </p>
                      </div>
                      <div class="shrink-0 text-right">
                        <span class="text-[10px] font-mono text-muted-foreground bg-border/20 px-2 py-1 rounded-md">
                          {formatRelativeTime(event.timestamp)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
          </div>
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
