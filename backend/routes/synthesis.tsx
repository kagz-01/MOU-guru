// routes/synthesis.tsx - Post-SaaS War Room
import { PageProps } from "$fresh/server.ts";
import AppLayout from "../components/AppLayout.tsx";
import ThematicSynthesis from "../islands/ThematicSynthesis.tsx";

export default function SynthesisWarRoom({ state }: PageProps) {
  return (
    <AppLayout
      user={state.user as { name: string; role: string } | undefined}
      active="synthesis"
    >
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8">
        <header class="mb-12 space-y-8">
          <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-border/50 pb-8">
            <div>
              <p class="text-sm uppercase tracking-[0.35em] text-primary font-bold mb-3">
                AI-Powered Risk Room
              </p>
              <h1 class="text-4xl md:text-5xl font-serif font-black tracking-tight">
                Thematic Synthesis
              </h1>
              <p class="mt-4 max-w-2xl text-lg text-muted-foreground leading-relaxed">
                The AI engine extracts cross-cutting themes, legal risks, and
                strategic opportunities from your agreement portfolio. Submit
                documents for instant analysis and recommendations.
              </p>
            </div>

            <div class="rounded-3xl border border-primary/20 bg-primary/5 px-5 py-4 shadow-sm">
              <p class="text-sm uppercase tracking-[0.35em] text-muted-foreground mb-2">
                Powered by
              </p>
              <p class="text-lg font-bold text-primary">Gemini 1.5 Flash</p>
              <p class="text-xs text-muted-foreground mt-2 font-mono">
                Zero PII · Local fallback
              </p>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                icon: "🔍",
                label: "Theme Extraction",
                desc: "Finds patterns across all active protocols",
              },
              {
                icon: "⚖️",
                label: "Legal Exposure Scan",
                desc: "Flags risks and compliance gaps",
              },
              {
                icon: "🎯",
                label: "Strategic Recommendations",
                desc: "C-suite ready action items",
              },
            ].map((item) => (
              <div
                key={item.label}
                class="rounded-[2rem] border border-border/40 bg-background/90 p-6 shadow-sm"
              >
                <p class="text-3xl mb-3">{item.icon}</p>
                <h3 class="text-lg font-semibold text-foreground mb-2">
                  {item.label}
                </h3>
                <p class="text-sm text-muted-foreground leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </header>

        {/* ── Synthesis Island ── */}
        <ThematicSynthesis />
      </div>
    </AppLayout>
  );
}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
