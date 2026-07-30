// routes/synthesis.tsx - AI Insights War Room
import { PageProps } from "$fresh/server.ts";
import AppLayout from "../islands/AppLayout.tsx";
import ThematicSynthesis from "../islands/ThematicSynthesis.tsx";

export default function SynthesisWarRoom({ state }: PageProps) {
  const user = state.user as { name: string; role: string } | undefined;

  return (
    <AppLayout user={user} active="synthesis">
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8 relative">
        {/* Ambient orbs */}
        <div class="fixed top-0 left-1/4 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[130px] pointer-events-none" />
        <div class="fixed bottom-0 right-0 w-[450px] h-[450px] bg-accent/5 rounded-full blur-[110px] pointer-events-none" />
        <div class="fixed top-1/2 left-0 w-[300px] h-[300px] bg-rose-500/3 rounded-full blur-[90px] pointer-events-none" />

        <div class="relative z-10 max-w-6xl mx-auto space-y-10 pb-20">
          <header class="animate-fade-in">
            {/* Hero Panel */}
            <div class="relative overflow-hidden p-8 md:p-12 rounded-[2.5rem] bg-background/40 backdrop-blur-2xl border border-border/30 shadow-2xl flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between group mb-8">
              <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-50 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />

              <div class="relative z-10">
                <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest mb-5">
                  <div class="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  AI-Powered Risk Room
                </div>
                <h1 class="text-2xl sm:text-3xl md:text-4xl font-serif font-black tracking-tight mb-4">
                  Thematic Synthesis
                </h1>
                <p class="max-w-2xl text-lg text-muted-foreground leading-relaxed">
                  The AI engine extracts cross-cutting themes, legal risks, and
                  strategic opportunities from your agreement portfolio.
                </p>
              </div>

              <div class="relative z-10 rounded-3xl border border-border/30 bg-background/50 backdrop-blur-xl px-6 py-5 shadow-inner whitespace-nowrap group-hover:border-primary/40 transition-colors shrink-0">
                <p class="text-[10px] uppercase tracking-widest text-muted-foreground mb-2 font-black">
                  Powered by
                </p>
                <p class="text-base font-black text-primary font-mono tracking-tight">
                  Gemini 1.5 Flash
                </p>
                <p class="text-[10px] text-muted-foreground mt-2 font-mono tracking-wide">
                  Zero PII · Local fallback
                </p>
              </div>
            </div>

            {/* Feature Cards */}
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  icon: "🔍",
                  label: "Theme Extraction",
                  desc: "Finds patterns across all active protocols",
                  color: "from-primary/10 to-transparent",
                },
                {
                  icon: "⚖️",
                  label: "Legal Exposure Scan",
                  desc: "Flags risks and compliance gaps in real time",
                  color: "from-amber-500/10 to-transparent",
                },
                {
                  icon: "🎯",
                  label: "Strategic Recommendations",
                  desc: "C-suite ready action items with priority scores",
                  color: "from-emerald-500/10 to-transparent",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  class="relative rounded-[2rem] border border-border/30 bg-background/40 backdrop-blur-xl p-6 shadow-lg hover:border-primary/30 hover:-translate-y-0.5 hover:shadow-2xl transition-all duration-300 overflow-hidden group"
                >
                  <div
                    class={`absolute inset-0 bg-gradient-to-br ${item.color} opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none`}
                  />
                  <div class="relative z-10">
                    <div class="w-12 h-12 rounded-2xl bg-background/60 border border-border/30 flex items-center justify-center text-2xl mb-4 shadow-inner">
                      {item.icon}
                    </div>
                    <h3 class="text-base font-black text-foreground mb-2 tracking-tight">
                      {item.label}
                    </h3>
                    <p class="text-sm text-muted-foreground leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </header>

          {/* ── Synthesis Island ── */}
          <section class="animate-slide-up" style={{ animationDelay: "100ms" }}>
            <ThematicSynthesis />
          </section>
        </div>
      </div>
    </AppLayout>
  );
}
