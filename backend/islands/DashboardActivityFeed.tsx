import { useEffect, useState } from "preact/hooks";

interface ActivityEvent {
  id: string;
  type: string;
  title: string;
  detail: string;
  timestamp: string;
  entity_type: string;
  entity_id: string;
}

const EVENT_ICONS: Record<string, string> = {
  mou_created: "📋",
  mou_signed: "✍️",
  obligation_completed: "✅",
  obligation_overdue: "🚨",
  reminder_sent: "🔔",
  milestone_reached: "🎯",
};

const EVENT_COLORS: Record<string, string> = {
  mou_created: "border-l-amber-accent bg-amber-accent/5",
  mou_signed: "border-l-green-500 bg-green-500/5",
  obligation_completed: "border-l-green-500 bg-green-500/5",
  obligation_overdue: "border-l-red-500 bg-red-500/5",
  reminder_sent: "border-l-amber-500 bg-amber-500/5",
  milestone_reached: "border-l-teal-accent bg-teal-accent/5",
};

export default function DashboardActivityFeed() {
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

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
        setEvents(data.events || []);
      }
    } catch {
      // silently fail
    } finally {
      setIsLoading(false);
    }
  };

  const formatRelativeTime = (timestamp: string): string => {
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
  };

  if (isLoading) {
    return (
      <div class="space-y-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            class="animate-pulse flex items-start gap-3 p-3 rounded-xl bg-background/30"
          >
            <div class="w-8 h-8 rounded-full bg-border/20 shrink-0" />
            <div class="flex-1 space-y-2">
              <div class="h-3 bg-border/20 rounded w-3/4" />
              <div class="h-2 bg-border/10 rounded w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div class="text-center py-8">
        <div class="w-12 h-12 rounded-full bg-border/10 flex items-center justify-center mx-auto mb-3">
          <span class="text-xl">📡</span>
        </div>
        <p class="text-sm text-muted-foreground">No recent activity</p>
        <p class="text-xs text-muted-foreground/60 mt-1">
          Events will appear here as they happen
        </p>
      </div>
    );
  }

  return (
    <div class="space-y-2.5 sm:space-y-3 sm:max-h-[400px] sm:overflow-y-auto pr-0 sm:pr-1 custom-scrollbar">
      {events.slice(0, 8).map((event, idx) => (
        <div
          key={event.id || idx}
          class={`flex items-start gap-3 p-3 rounded-xl border-l-2 transition-colors hover:bg-background/40 ${
            EVENT_COLORS[event.type] || "border-l-border bg-background/20"
          }`}
          style={{ animationDelay: `${idx * 50}ms` }}
        >
          <div class="w-9 h-9 sm:w-8 sm:h-8 rounded-full bg-background/80 flex items-center justify-center shrink-0 text-sm shadow-sm">
            {EVENT_ICONS[event.type] || "📌"}
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-sm sm:text-xs font-bold text-foreground line-clamp-2 sm:truncate">
              {event.title}
            </p>
            <p class="text-xs sm:text-[11px] text-muted-foreground line-clamp-2 sm:truncate mt-0.5">
              {event.detail}
            </p>
          </div>
          <span class="text-[9px] font-mono text-muted-foreground/60 shrink-0 mt-0.5 hidden sm:inline">
            {formatRelativeTime(event.timestamp)}
          </span>
        </div>
      ))}
    </div>
  );
}
