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
        {/* ── War Room Header ── */}
        <header class="mb-12 border-b border-border/50 pb-8">
          <div class="flex items-start justify-between flex-wrap gap-6">
            <div>
              <div class="flex items-center gap-3 mb-3">
                <div class="w-2 h-2 rounded-full bg-primary animate-ping"></div>
                <span class="text-xs font-bold uppercase tracking-widest text-primary">
                  AI Insights Mode
                </span>
              </div>
              <h1 class="text-4xl md:text-5xl font-serif font-bold text-foreground tracking-wide">
                AI Insights
              </h1>
              <p class="text-muted-foreground mt-2 text-lg max-w-2xl font-bold">
                Upload any agreement and our AI will extract key themes,
                obligations, and risks — explained in plain language.
              </p>
            </div>

            {/* AI Provider Badge */}
            <div class="flex flex-col items-end gap-2 shrink-0">
              <div class="flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
                <svg
                  class="w-4 h-4 text-primary"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width={2}
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
                <span class="text-sm font-semibold text-primary">
                  Gemini 1.5 Flash
                </span>
              </div>
              <p class="text-[10px] text-muted-foreground font-mono text-right">
                Zero PII transmitted · Local fallback enabled
              </p>
            </div>
          </div>

          {/* Key Capabilities Banner */}
          <div class="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                icon: "🔍",
                label: "Theme Extraction",
                desc: "Finds patterns across all active protocols",
              },
              {
                icon: "⚖️",
                label: "Legal Exposure Scan",
                desc: "Flags risks under Kenyan law",
              },
              {
                icon: "🎯",
                label: "Strategic Recommendations",
                desc: "C-suite ready action items",
              },
            ].map((item) => (
              <div
                key={item.label}
                class="glass-card p-4 flex items-start gap-3"
              >
                <span class="text-2xl">{item.icon}</span>
                <div>
                  <h3 class="text-sm font-bold text-foreground">
                    {item.label}
                  </h3>
                  <p class="text-xs text-muted-foreground font-bold mt-1">
                    {item.desc}
                  </p>
                </div>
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
