import { PageProps } from "$fresh/server.ts";
import AppLayout from "../islands/AppLayout.tsx";
import SemanticSearch from "../islands/SemanticSearch.tsx";

export default function SearchPage({ state }: PageProps) {
  const user = state.user as { name: string; role: string } | undefined;

  return (
    <AppLayout user={user} active="search">
      <div class="relative">
        {/* Ambient orbs */}

        <div class="max-w-4xl mx-auto space-y-8 pb-20 animate-fade-in">
          {/* Page header */}
          <div>
            <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest mb-4">
              <span class="relative flex h-1.5 w-1.5">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                <span class="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary" />
              </span>
              AI Semantic Search
            </div>
            <h1 class="type-display font-serif font-black tracking-tight">
              Search Centre
            </h1>
            <p class="type-body text-muted-foreground mt-3 max-w-2xl">
              Ask any question about your agreements in plain language. The
              engine finds relevant clauses, obligations, and provisions using
              semantic embeddings.
            </p>
            <div class="flex items-center gap-4 mt-4">
              <div class="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border/30 bg-background/40 text-[10px] font-mono text-muted-foreground">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                text-embedding-004
              </div>
              <div class="text-[10px] font-mono text-muted-foreground/50">
                Cosine similarity · Zero PII
              </div>
              <div class="text-[10px] text-muted-foreground/50">
                Also accessible via{" "}
                <kbd class="px-1.5 py-0.5 rounded border border-border/40 bg-border/20 font-mono">
                  ⌘K
                </kbd>{" "}
                from anywhere
              </div>
            </div>
          </div>

          {/* Full search component in inline mode */}
          <SemanticSearch inline />
        </div>
      </div>
    </AppLayout>
  );
}
