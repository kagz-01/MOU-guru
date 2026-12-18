import { useState } from "preact/hooks";

interface MOU {
  mou_id: string;
  reference_no: string;
  title: string;
  status: string;
  start_date?: string | Date;
  end_date: string | Date;
  blockchain_tx_hash?: string;
  is_finalized: boolean;
  stamp_status?: string;
  created_at?: string | Date;
  updated_at?: string | Date;
}

interface MOUStats {
  mou_id: string;
  total_obligations: number;
  completed_obligations: number;
  reminder_count: number;
}

type FilterTab =
  | "All"
  | "Active"
  | "Draft"
  | "Pending Approval"
  | "Expired"
  | "Terminated"
  | "Renewed";
type SortKey = "expiry" | "updated" | "alpha";

const STATUS_STYLE: Record<string, string> = {
  "Active": "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  "Draft": "bg-amber-500/10 text-amber-400 border-amber-500/20",
  "Pending Approval": "bg-amber-500/10 text-amber-400 border-amber-500/20",
  "Expired": "bg-rose-500/10 text-rose-400 border-rose-500/20",
  "Terminated": "bg-rose-500/10 text-rose-400 border-rose-500/20",
  "Renewed": "bg-primary/10 text-primary border-primary/20",
};

function daysUntil(date: string | Date): number {
  return Math.ceil((new Date(date).getTime() - Date.now()) / 86_400_000);
}

function ExpiryChip({ date, status }: { date: string | Date; status: string }) {
  const days = daysUntil(date);
  if (status === "Expired" || status === "Terminated") {
    return <span class="text-[10px] font-mono text-rose-400/70">Ended</span>;
  }
  if (days < 0) {
    return <span class="text-[10px] font-mono text-rose-400">Expired</span>;
  }
  if (days <= 7) {
    return (
      <span class="text-[10px] font-bold text-rose-400 animate-pulse">
        ⚠ {days}d left
      </span>
    );
  }
  if (days <= 30) {
    return (
      <span class="text-[10px] font-bold text-amber-400">{days}d left</span>
    );
  }
  return (
    <span class="text-[10px] font-mono text-muted-foreground">
      {new Date(date).toLocaleDateString("en-KE", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}
    </span>
  );
}

function ProgressBar(
  { total, completed }: { total: number; completed: number },
) {
  if (total === 0) {
    return (
      <span class="text-[10px] text-muted-foreground/40 italic">
        No obligations
      </span>
    );
  }
  const pct = Math.round((completed / total) * 100);
  const color = pct === 100
    ? "bg-emerald-500"
    : pct >= 50
    ? "bg-primary"
    : "bg-amber-400";
  return (
    <div>
      <div class="flex justify-between items-center mb-1">
        <span class="text-[10px] text-muted-foreground">
          {completed}/{total} obligations
        </span>
        <span class="text-[10px] font-bold text-foreground">{pct}%</span>
      </div>
      <div class="h-1.5 rounded-full bg-border/30 overflow-hidden">
        <div
          class={`h-full rounded-full ${color} transition-all duration-700`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function MouTableIsland(
  { mous, mouStats = {} }: { mous: MOU[]; mouStats: Record<string, MOUStats> },
) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterTab>("All");
  const [sort, setSort] = useState<SortKey>("expiry");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const tabs: FilterTab[] = [
    "All",
    "Active",
    "Draft",
    "Pending Approval",
    "Expired",
    "Terminated",
    "Renewed",
  ];

  let visible = mous.filter((m) => {
    const matchSearch = m.title.toLowerCase().includes(search.toLowerCase()) ||
      m.reference_no.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "All" || m.status === filter;
    return matchSearch && matchFilter;
  });

  visible = [...visible].sort((a, b) => {
    if (sort === "expiry") {
      return new Date(a.end_date).getTime() - new Date(b.end_date).getTime();
    }
    if (sort === "updated") {
      return new Date(b.updated_at || b.created_at || 0).getTime() -
        new Date(a.updated_at || a.created_at || 0).getTime();
    }
    if (sort === "alpha") return a.title.localeCompare(b.title);
    return 0;
  });

  const handleDelete = async (mouId: string) => {
    setDeletingId(mouId);
    try {
      const res = await fetch(`/api/mou/${mouId}/delete`, {
        method: "DELETE",
      });
      if (res.ok) {
        globalThis.location.reload();
      } else {
        const data = await res.json();
        alert(data.message || data.error || "Failed to delete agreement");
      }
    } catch {
      alert("Failed to delete agreement");
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  return (
    <div class="space-y-6">
      {/* Controls Bar */}
      <div class="sticky top-14 md:static z-20 -mx-3 sm:mx-0 px-3 sm:px-0 py-2 sm:py-0 flex flex-col md:flex-row gap-3 md:gap-4 items-start md:items-center justify-between bg-background/95 md:bg-transparent backdrop-blur-xl md:backdrop-blur-none border-b border-border/20 md:border-0">
        {/* Filter Tabs */}
        <div class="flex gap-1.5 overflow-x-auto w-full pb-1 sm:flex-wrap sm:overflow-visible">
          {tabs.map((tab) => {
            const count = tab === "All"
              ? mous.length
              : mous.filter((m) => m.status === tab).length;
            return (
              <button
                type="button"
                key={tab}
                onClick={() => setFilter(tab)}
                class={`shrink-0 px-3 sm:px-4 py-2.5 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all border ${
                  filter === tab
                    ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20"
                    : "text-muted-foreground border-border/30 hover:border-primary/40 hover:text-foreground bg-background/40"
                }`}
              >
                {tab}
                {count > 0 && (
                  <span
                    class={`ml-1.5 ${
                      filter === tab ? "opacity-70" : "opacity-50"
                    }`}
                  >
                    ({count})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div class="flex gap-3 w-full md:w-auto">
          {/* Search */}
          <div class="relative flex-1 md:w-64">
            <svg
              class="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              placeholder="Search agreements..."
              value={search}
              onInput={(e) => setSearch(e.currentTarget.value)}
              class="w-full bg-background/40 border border-border/30 rounded-full py-2.5 pl-9 pr-4 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-all placeholder:text-muted-foreground/40"
            />
          </div>

          {/* Sort */}
          <select
            value={sort}
            onChange={(e) =>
              setSort((e.target as HTMLSelectElement).value as SortKey)}
            class="bg-background/40 border border-border/30 rounded-full px-4 py-2.5 text-xs text-muted-foreground focus:outline-none focus:border-primary/50 transition-all"
          >
            <option value="expiry">Sort: Expiry</option>
            <option value="updated">Sort: Recent</option>
            <option value="alpha">Sort: A–Z</option>
          </select>
        </div>
      </div>

      {/* Empty State */}
      {visible.length === 0 && (
        <div class="py-24 flex flex-col items-center justify-center border border-dashed border-border/30 rounded-[2rem] text-center bg-background/20 backdrop-blur-md">
          <div class="w-20 h-20 rounded-[1.5rem] bg-primary/10 border border-primary/20 flex items-center justify-center text-4xl mb-6 rotate-3">
            📄
          </div>
          <h3 class="text-xl font-serif font-black text-foreground mb-3">
            {search ? "No matches found" : "No agreements yet"}
          </h3>
          <p class="text-muted-foreground text-sm mb-8 max-w-sm">
            {search
              ? "Try adjusting your search or filter."
              : "Create your first MOU to start tracking obligations and partnerships."}
          </p>
          {!search && (
            <a
              href="/mou/new"
              class="px-8 py-3 rounded-full bg-primary text-primary-foreground font-black text-xs uppercase tracking-widest hover:bg-primary/90 hover:scale-105 transition-all shadow-lg shadow-primary/20"
            >
              + Create First Agreement
            </a>
          )}
        </div>
      )}

      {/* Card Grid */}
      {visible.length > 0 && (
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {visible.map((mou) => {
            const stats = mouStats[mou.mou_id] ??
              {
                total_obligations: 0,
                completed_obligations: 0,
                reminder_count: 0,
              };
            const hasNoReminders = stats.total_obligations > 0 &&
              stats.reminder_count === 0 && mou.status === "Active";
            const days = daysUntil(mou.end_date);
            const isUrgent = days > 0 && days <= 30 && mou.status === "Active";

            return (
              <div
                key={mou.mou_id}
                class={`group relative bg-background/40 backdrop-blur-xl rounded-[1.75rem] border shadow-lg hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col ${
                  isUrgent
                    ? "border-amber-500/30 hover:border-amber-500/50"
                    : "border-border/30 hover:border-primary/30"
                }`}
              >
                {/* Urgency glow */}
                {isUrgent && (
                  <div class="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent pointer-events-none" />
                )}
                <div class="absolute inset-0 bg-gradient-to-br from-primary/3 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                <div class="relative z-10 p-6 flex flex-col flex-1">
                  {/* Header */}
                  <div class="flex items-start justify-between gap-3 mb-4">
                    <div class="flex-1 min-w-0">
                      <p class="text-[10px] font-mono text-muted-foreground/60 mb-1 truncate">
                        {mou.reference_no}
                      </p>
                      <h3 class="font-bold text-foreground text-sm leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                        {mou.title}
                      </h3>
                    </div>
                    <span
                      class={`shrink-0 text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border ${
                        STATUS_STYLE[mou.status] ??
                          "bg-border/20 text-muted-foreground border-border/20"
                      }`}
                    >
                      {mou.status}
                    </span>
                  </div>

                  {/* Obligation Progress */}
                  <div class="mb-4">
                    <ProgressBar
                      total={stats.total_obligations}
                      completed={stats.completed_obligations}
                    />
                  </div>

                  {/* Meta row */}
                  <div class="flex items-center gap-3 mb-4 flex-wrap">
                    {mou.blockchain_tx_hash && (
                      <span class="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20">
                        ⛓ Anchored
                      </span>
                    )}
                    {mou.is_finalized && (
                      <span class="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        🔒 Sealed
                      </span>
                    )}
                    {mou.stamp_status === "verified" && (
                      <span class="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                        🏛 E-Stamp
                      </span>
                    )}
                  </div>

                  {/* Footer */}
                  <div class="mt-auto pt-4 border-t border-border/15 flex items-center justify-between">
                    <div class="flex items-center gap-3">
                      <ExpiryChip date={mou.end_date} status={mou.status} />
                      {hasNoReminders && (
                        <a
                          href={`/mou/${mou.mou_id}?section=obligations`}
                          class="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 hover:bg-amber-500/20 transition-colors"
                          title="No active reminders — click to set"
                        >
                          ⚠ No Reminders
                        </a>
                      )}
                    </div>
                    <div class="flex items-center gap-2">
                      {mou.status === "Draft" && (
                        <>
                          {confirmDeleteId === mou.mou_id
                            ? (
                              <div class="flex items-center gap-1.5">
                                <span class="text-[9px] text-rose-400 font-bold">
                                  Delete?
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(mou.mou_id)}
                                  disabled={deletingId === mou.mou_id}
                                  class="text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded-full bg-rose-500 text-white hover:bg-rose-600 transition-colors disabled:opacity-50"
                                >
                                  {deletingId === mou.mou_id ? "..." : "Yes"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  class="text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded-full bg-border/30 text-muted-foreground hover:bg-border/50 transition-colors"
                                >
                                  No
                                </button>
                              </div>
                            )
                            : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(mou.mou_id)}
                                class="text-[10px] font-bold uppercase tracking-wider px-3 py-2 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white hover:shadow-lg hover:shadow-rose-500/20 transition-all"
                                title="Delete draft agreement"
                              >
                                🗑
                              </button>
                            )}
                        </>
                      )}
                      <a
                        href={`/mou/${mou.mou_id}`}
                        class="text-[10px] font-bold uppercase tracking-wider px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary hover:bg-primary hover:text-primary-foreground hover:shadow-lg hover:shadow-primary/20 transition-all"
                      >
                        View →
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Result count footer */}
      {visible.length > 0 && (
        <p class="text-center text-[11px] text-muted-foreground/40 pt-2">
          Showing {visible.length} of {mous.length} agreements
        </p>
      )}
    </div>
  );
}
