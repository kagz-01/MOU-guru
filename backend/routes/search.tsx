import { PageProps } from "$fresh/server.ts";
import AppLayout from "../islands/AppLayout.tsx";
import SemanticSearch from "../islands/SemanticSearch.tsx";

export default function SearchPage({ state }: PageProps) {
  return (
    <AppLayout
      user={state.user as { name: string; role: string } | undefined}
      active="search"
    >
      <div class="space-y-12 pb-20">
        <header class="animate-fade-in space-y-6">
          <div class="relative overflow-hidden p-8 md:p-12 rounded-[2rem] glass-card border border-border/40 shadow-2xl flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div class="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent opacity-60">
            </div>
            <div class="absolute -bottom-32 -left-32 w-80 h-80 bg-primary/10 rounded-full blur-[80px] pointer-events-none">
            </div>
            <div class="relative z-10 w-full flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p class="text-sm uppercase tracking-[0.35em] text-primary font-bold mb-3">
                  Semantic Discovery
                </p>
                <h1 class="text-4xl md:text-5xl font-serif font-black tracking-tight">
                  Smart Search
                </h1>
                <p class="mt-4 max-w-2xl text-lg text-muted-foreground leading-relaxed">
                  Ask any question about your agreements in plain language. The
                  search engine finds relevant clauses, obligations, and
                  provisions instantly using semantic embeddings.
                </p>
              </div>

              <div class="rounded-3xl border border-border/30 bg-background/50 backdrop-blur-xl px-6 py-5 shadow-2xl whitespace-nowrap relative group hover:border-primary/40 transition-colors">
                <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground mb-2">
                  Powered by
                </p>
                <p class="text-sm font-bold text-primary font-mono">
                  text-embedding-004
                </p>
                <p class="text-xs text-muted-foreground mt-2 font-mono">
                  Cosine similarity · Zero PII
                </p>
              </div>
            </div>
          </div>
        </header>

        <section class="animate-slide-up" style={{ animationDelay: "100ms" }}>
          <SemanticSearch />
        </section>
      </div>
    </AppLayout>
  );
}
