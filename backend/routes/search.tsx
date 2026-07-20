import { PageProps } from "$fresh/server.ts";
import AppLayout from "../components/AppLayout.tsx";
import SemanticSearch from "../islands/SemanticSearch.tsx";

export default function SearchPage({ state }: PageProps) {
  return (
    <AppLayout
      user={state.user as { name: string; role: string } | undefined}
      active="search"
    >
      <div class="space-y-12 pb-20">
        <header class="animate-fade-in space-y-6">
          <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-border/50 pb-8">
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

            <div class="rounded-3xl border border-primary/20 bg-primary/5 px-5 py-4 shadow-sm whitespace-nowrap">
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
        </header>

        <section class="animate-slide-up" style={{ animationDelay: "100ms" }}>
          <SemanticSearch />
        </section>
      </div>
    </AppLayout>
  );
}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
