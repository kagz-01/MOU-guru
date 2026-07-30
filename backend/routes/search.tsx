import { PageProps } from "$fresh/server.ts";
import AppLayout from "../islands/AppLayout.tsx";
import SemanticSearch from "../islands/SemanticSearch.tsx";

export default function SearchPage({ state }: PageProps) {
  const user = state.user as { name: string; role: string } | undefined;

  return (
    <AppLayout user={user} active="search">
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8 relative">
        {/* Ambient orbs */}
        <div class="fixed top-0 right-1/4 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />
        <div class="fixed bottom-0 left-1/4 w-[400px] h-[400px] bg-accent/5 rounded-full blur-[100px] pointer-events-none" />

        <div class="relative z-10 max-w-6xl mx-auto space-y-10 pb-20">
          <header class="animate-fade-in space-y-6">
            <div class="relative overflow-hidden p-8 md:p-12 rounded-[2.5rem] bg-background/40 backdrop-blur-2xl border border-border/30 shadow-2xl flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between group">
              <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-50 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />

              <div class="relative z-10 w-full flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest mb-4">
                    Semantic Discovery
                  </div>
                  <h1 class="text-2xl sm:text-3xl md:text-4xl font-serif font-black tracking-tight">
                    Command Center
                  </h1>
                  <p class="mt-4 max-w-2xl text-lg text-muted-foreground leading-relaxed">
                    Ask any question about your agreements in plain language.
                    The search engine finds relevant clauses, obligations, and
                    provisions instantly using semantic embeddings.
                  </p>
                </div>

                <div class="rounded-3xl border border-border/30 bg-background/50 backdrop-blur-xl px-6 py-5 shadow-inner whitespace-nowrap relative group-hover:border-primary/40 transition-colors">
                  <p class="text-[10px] uppercase tracking-widest text-muted-foreground mb-2 font-black">
                    Powered by
                  </p>
                  <p class="text-sm font-black text-primary font-mono tracking-tight">
                    text-embedding-004
                  </p>
                  <p class="text-[10px] text-muted-foreground mt-2 font-mono tracking-wide">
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
      </div>
    </AppLayout>
  );
}
