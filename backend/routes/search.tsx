import { PageProps } from "$fresh/server.ts";
import AppLayout from "../../frontend/components/AppLayout.tsx";
import SemanticSearch from "../../frontend/islands/SemanticSearch.tsx";

export default function SearchPage({ state }: PageProps) {
  return (
    <AppLayout
      user={state.user as { name: string; role: string } | undefined}
      active="search"
    >
      <div class="space-y-12 pb-20">
        {/* Hero Header */}
        <header class="animate-fade-in border-b-4 border-foreground pb-8 flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div>
            <h1 class="text-6xl md:text-8xl font-serif font-black tracking-tighter uppercase leading-none">
              Semantic<br />Search.
            </h1>
            <p class="text-xl md:text-2xl font-bold text-muted-foreground mt-6 uppercase tracking-widest max-w-2xl">
              Ask in plain language. Find in seconds.
            </p>
          </div>
          <div class="shrink-0 space-y-2 text-right">
            <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Powered by
            </p>
            <span class="text-xs font-black px-3 py-1.5 border-2 border-primary text-primary uppercase tracking-wider">
              Gemini Embeddings · text-embedding-004
            </span>
            <p class="text-[10px] text-muted-foreground font-mono block mt-1">
              Cosine similarity · Zero PII transmitted
            </p>
          </div>
        </header>

        {/* Search Island */}
        <section class="animate-slide-up" style={{ animationDelay: "100ms" }}>
          <SemanticSearch />
        </section>
      </div>
    </AppLayout>
  );
}
