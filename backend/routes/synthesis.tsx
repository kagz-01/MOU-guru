// routes/synthesis.tsx - AI Insights War Room
import { PageProps } from "$fresh/server.ts";
import AppLayout from "../islands/AppLayout.tsx";
import ThematicSynthesis from "../islands/ThematicSynthesis.tsx";

export default function SynthesisWarRoom({ state }: PageProps) {
  const user = state.user as { name: string; role: string } | undefined;

  return (
    <AppLayout user={user} active="synthesis">
      <div class="bg-background text-foreground p-4 md:p-8 relative">
        {/* Ambient glow */}
        <div class="fixed top-1/3 left-0 w-[400px] h-[400px] bg-primary/3 rounded-full blur-[120px] pointer-events-none" />
        <div class="fixed bottom-1/4 right-0 w-[300px] h-[300px] bg-rose-500/3 rounded-full blur-[100px] pointer-events-none" />

        <div class="relative z-10 max-w-6xl mx-auto space-y-10 pb-20">
          {/* ── Hero Header ── */}
          <header class="relative overflow-hidden p-8 md:p-12 rounded-[2.5rem] bg-background/40 backdrop-blur-2xl border border-border/30 shadow-2xl">
            <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-primary/15 via-transparent to-transparent pointer-events-none" />
            <div class="relative z-10 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
              <div>
                <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest mb-4">
                  <div class="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  AI-Powered
                </div>
                <h1 class="text-4xl sm:text-5xl font-serif font-black tracking-tighter uppercase leading-none mb-4">
                  Agreement Intelligence
                </h1>
                <p class="max-w-xl text-base text-muted-foreground leading-relaxed">
                  A cross-portfolio analysis engine that reads all your active
                  agreements simultaneously — detecting legal exposures,
                  extracting patterns, and generating strategic recommendations
                  you can act on immediately.
                </p>
              </div>

              {/* Capability cards */}
              <div class="grid grid-cols-3 gap-3 lg:w-auto w-full">
                {[
                  {
                    icon: "🔍",
                    label: "Theme Extraction",
                    desc: "Patterns across protocols",
                    color: "from-primary/10",
                  },
                  {
                    icon: "⚖️",
                    label: "Risk Scan",
                    desc: "Legal exposure flags",
                    color: "from-[hsl(var(--accent-amber))]/10",
                  },
                  {
                    icon: "🎯",
                    label: "Recommendations",
                    desc: "Prioritised action items",
                    color: "from-[hsl(var(--accent-emerald))]/10",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    class={`relative rounded-[1.5rem] border border-border/30 bg-gradient-to-br ${item.color} to-transparent p-4 text-center overflow-hidden`}
                  >
                    <div class="text-2xl mb-2">{item.icon}</div>
                    <p class="text-[10px] font-black uppercase tracking-widest text-foreground leading-tight">
                      {item.label}
                    </p>
                    <p class="text-[9px] text-muted-foreground mt-1 leading-tight">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </header>

          {/* ── Synthesis Island ── */}
          <section>
            <ThematicSynthesis />
          </section>
        </div>
      </div>
    </AppLayout>
  );
}
