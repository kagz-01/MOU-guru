// routes/synthesis.tsx
import { PageProps } from "$fresh/server.ts";
import AppLayout from "../../frontend/components/AppLayout.tsx";
import ThematicSynthesis from "../../frontend/islands/ThematicSynthesis.tsx";

export default function SynthesisPage({ state }: PageProps) {
  return (
    <AppLayout
      user={state.user as { name: string; role: string } | undefined}
      active="synthesis"
    >
      <div class="space-y-12 pb-20">
        {/* Typographic Hero Header */}
        <header class="animate-fade-in border-b-4 border-foreground pb-8 flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div>
            <h1 class="text-6xl md:text-8xl font-serif font-black tracking-tighter uppercase leading-none">
              Network<br />Synthesis.
            </h1>
            <p class="text-xl md:text-2xl font-bold text-muted-foreground mt-6 uppercase tracking-widest max-w-2xl">
              Cross-Protocol Intelligence Layer
            </p>
          </div>
          <div class="shrink-0 space-y-2 text-right">
            <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Powered by
            </p>
            <div class="flex items-center gap-3 justify-end">
              <span class="text-xs font-black px-3 py-1.5 border-2 border-primary text-primary uppercase tracking-wider">
                Gemini 1.5 Flash
              </span>
              <span class="text-xs font-black px-3 py-1.5 border-2 border-border text-muted-foreground uppercase tracking-wider">
                Local Rule Engine
              </span>
            </div>
            <p class="text-[10px] text-muted-foreground font-mono">
              Zero PII transmitted to any AI provider
            </p>
          </div>
        </header>

        {/* Synthesis Island */}
        <section class="animate-slide-up" style={{ animationDelay: "100ms" }}>
          <ThematicSynthesis />
        </section>
      </div>
    </AppLayout>
  );
}
