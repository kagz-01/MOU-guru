import { useEffect, useState } from "preact/hooks";
import { AlignLeft, BarChart2, HelpCircle, MessageSquare } from "lucide-preact";

type ClauseMetric = {
  clause_reference: string;
  message_count: number;
  unique_senders: number;
  avg_response_seconds: number | null;
};

type UserMetric = {
  user_id: string;
  full_name: string;
  messages_sent: number;
  messages_received: number;
  avg_response_time_seconds: number | null;
  engagement_score: number | null;
  last_active_at: string | null;
};

type MetricsData = {
  mou_id: string;
  total_messages: number;
  total_threads: number;
  unresolved_count: number;
  last_message_at: string | null;
  most_active_clause: string | null;
  average_thread_depth: number;
  per_clause: ClauseMetric[];
  users: UserMetric[];
};

export default function ChatMetricsDashboard(
  { mouId }: { mouId: string },
) {
  const [metrics, setMetrics] = useState<MetricsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/mou/${mouId}/chat-metrics`)
      .then((res) => res.json())
      .then((data: MetricsData) => {
        setMetrics(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [mouId]);

  if (loading) {
    return (
      <div class="bg-background rounded-[2rem] border border-border/30 backdrop-blur-xl bg-background/40 p-6 shadow-2xl mt-8">
        <h3 class="text-lg font-black uppercase tracking-tighter mb-4">
          Chat Metrics
        </h3>
        <p class="text-xs text-muted-foreground animate-pulse">
          Loading metrics...
        </p>
      </div>
    );
  }

  if (!metrics) {
    return null;
  }

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return "—";
    if (seconds < 60) return `${Math.round(seconds)}s`;
    if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
    return `${Math.round(seconds / 3600)}h`;
  };

  return (
    <div class="bg-background rounded-[2rem] border border-border/30 backdrop-blur-xl bg-background/40 p-6 shadow-2xl mt-8">
      <h3 class="text-lg font-black font-serif uppercase tracking-tighter mb-4 border-b-2 border-border pb-2">
        Chat Engagement Metrics
      </h3>

      {/* ── KPI Cards ─────────────────────────────────────── */}
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          {
            label: "Messages",
            value: metrics.total_messages,
            icon: <MessageSquare class="w-5 h-5 text-primary" />,
          },
          {
            label: "Threads",
            value: metrics.total_threads,
            icon: <AlignLeft class="w-5 h-5 text-emerald-400" />,
          },
          {
            label: "Unresolved",
            value: metrics.unresolved_count,
            icon: <HelpCircle class="w-5 h-5 text-amber-400" />,
          },
          {
            label: "Avg Depth",
            value: `${metrics.average_thread_depth.toFixed(1)}`,
            icon: <BarChart2 class="w-5 h-5 text-amber-accent" />,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            class="p-4 border-2 border-border bg-muted/20 text-center"
          >
            <div class="text-2xl mb-1">{kpi.icon}</div>
            <div class="text-2xl font-black">{kpi.value}</div>
            <div class="text-[10px] uppercase tracking-widest text-muted-foreground">
              {kpi.label}
            </div>
          </div>
        ))}
      </div>

      {/* ── Per-clause breakdown ──────────────────────────── */}
      {metrics.per_clause.length > 0 && (
        <div class="mb-6">
          <h4 class="text-xs font-black uppercase tracking-widest mb-3">
            Messages by Clause
          </h4>
          <div class="space-y-2">
            {metrics.per_clause.map((clause) => (
              <div
                key={clause.clause_reference}
                class="flex items-center gap-3 text-sm"
              >
                <span class="w-32 truncate text-xs font-mono">
                  {clause.clause_reference}
                </span>
                <div class="flex-1 h-2 bg-border rounded-full overflow-hidden">
                  <div
                    class="h-full bg-primary"
                    style={{
                      width: `${
                        Math.min(
                          100,
                          (clause.message_count /
                            Math.max(
                              1,
                              ...metrics.per_clause.map((c) => c.message_count),
                            )) *
                            100,
                        )
                      }%`,
                    }}
                  />
                </div>
                <span class="text-[10px] text-muted-foreground w-16 text-right">
                  {clause.message_count} msgs
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── User engagement table ─────────────────────────── */}
      {metrics.users.length > 0 && (
        <div>
          <h4 class="text-xs font-black uppercase tracking-widest mb-3">
            User Engagement
          </h4>
          <div class="overflow-x-auto">
            <table class="w-full text-xs">
              <thead>
                <tr class="border-b-2 border-border">
                  <th class="text-left p-2 uppercase font-mono">User</th>
                  <th class="text-right p-2 uppercase font-mono">
                    Sent
                  </th>
                  <th class="text-right p-2 uppercase font-mono">
                    Received
                  </th>
                  <th class="text-right p-2 uppercase font-mono">
                    Avg Response
                  </th>
                  <th class="text-right p-2 uppercase font-mono">
                    Score
                  </th>
                </tr>
              </thead>
              <tbody>
                {metrics.users.map((u) => (
                  <tr key={u.user_id} class="border-b border-border/50">
                    <td class="p-2 font-bold">{u.full_name}</td>
                    <td class="p-2 text-right">{u.messages_sent}</td>
                    <td class="p-2 text-right">{u.messages_received}</td>
                    <td class="p-2 text-right">
                      {formatDuration(u.avg_response_time_seconds)}
                    </td>
                    <td class="p-2 text-right">
                      {u.engagement_score?.toFixed(1) || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {metrics.last_message_at && (
        <div class="mt-4 text-[10px] text-muted-foreground text-right">
          Last activity: {new Date(metrics.last_message_at).toLocaleString()}
        </div>
      )}
    </div>
  );
}
