import { useEffect, useState } from "preact/hooks";

interface Counts {
  total: number;
  active: number;
  draft: number;
  terminated: number;
}

export default function SummaryCardsIsland(
  { initial }: { initial: Counts },
) {
  const [counts, setCounts] = useState<Counts>(initial);

  useEffect(() => {
    let mounted = true;

    const fetchCounts = async () => {
      try {
        const res = await fetch("/api/mou/summary", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (mounted) {
          setCounts({
            total: data.total,
            active: data.active,
            draft: data.draft,
            terminated: data.terminated ?? 0,
          });
        }
      } catch (_) {
        // ignore transient errors
      }
    };

    // initial delayed fetch to pick up any rapid server-side changes
    const id = setInterval(fetchCounts, 5000);
    // also run one immediately
    fetchCounts();

    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, []);

  return (
    <div class="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
      <div class="relative bg-background/40 backdrop-blur-xl rounded-[2.5rem] border border-border/30 p-7 shadow-lg hover:border-primary/40 hover:bg-background/60 hover:-translate-y-1 hover:shadow-2xl transition-all duration-500 overflow-visible group">
        <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
        <div class="relative z-10">
          <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4 group-hover:text-foreground transition-colors">
            Total agreements
          </p>
          <p class="text-4xl sm:text-6xl font-serif font-black tracking-tighter text-foreground">
            {counts.total}
          </p>
        </div>
      </div>

      <div class="relative bg-background/40 backdrop-blur-xl rounded-2xl sm:rounded-[2.5rem] border border-border/30 p-4 sm:p-7 shadow-lg hover:border-primary/40 hover:bg-background/60 hover:-translate-y-1 hover:shadow-2xl transition-all duration-500 overflow-visible group">
        <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
        <div class="relative z-10">
          <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4 group-hover:text-foreground transition-colors">
            Active protocols
          </p>
          <p class="text-4xl sm:text-6xl font-serif font-black tracking-tighter text-primary">
            {counts.active}
          </p>
        </div>
      </div>

      <div class="relative bg-background/40 backdrop-blur-xl rounded-2xl sm:rounded-[2.5rem] border border-border/30 p-4 sm:p-7 shadow-lg hover:border-primary/40 hover:bg-background/60 hover:-translate-y-1 hover:shadow-2xl transition-all duration-500 overflow-visible group">
        <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
        <div class="relative z-10">
          <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4 group-hover:text-foreground transition-colors">
            In draft
          </p>
          <p class="text-4xl sm:text-6xl font-serif font-black tracking-tighter text-amber-400">
            {counts.draft}
          </p>
        </div>
      </div>

      <div class="relative bg-background/40 backdrop-blur-xl rounded-2xl sm:rounded-[2.5rem] border border-border/30 p-4 sm:p-7 shadow-lg hover:border-primary/40 hover:bg-background/60 hover:-translate-y-1 hover:shadow-2xl transition-all duration-500 overflow-visible group">
        <div class="absolute inset-0 bg-gradient-to-br from-rose-500/5 via-transparent to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
        <div class="relative z-10">
          <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4 group-hover:text-foreground transition-colors">
            Terminated
          </p>
          <p class="text-4xl sm:text-6xl font-serif font-black tracking-tighter text-rose-400">
            {counts.terminated}
          </p>
        </div>
      </div>
    </div>
  );
}
