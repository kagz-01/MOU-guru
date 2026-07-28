import { useEffect, useState } from "preact/hooks";

type ThematicInsight = {
  title: string;
  description: string;
  severity: "info" | "warning" | "critical";
  affected_count?: number;
};

type SynthesisReport = {
  executive_summary: string;
  dominant_themes: string[];
  legal_exposures: ThematicInsight[];
  strategic_recommendations: ThematicInsight[];
  network_health_score: number;
  generated_at: string;
  mous_analysed: number;
  provider: "gemini" | "local";
};

const severityStyles: Record<string, string> = {
  critical: "border-rose-500 bg-rose-500/10 text-rose-400",
  warning: "border-amber-500 bg-amber-500/10 text-amber-400",
  info: "border-primary bg-primary/10 text-primary",
};

const LOADING_STEPS = [
  "Aggregating Network Data...",
  "Analysing MOU Clauses...",
  "Identifying Legal Exposures...",
  "Synthesising Thematic Vectors...",
  "Generating Strategic Report...",
];

export default function ThematicSynthesis() {
  const [report, setReport] = useState<SynthesisReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);

  const runSynthesis = async () => {
    setIsLoading(true);
    setReport(null);
    setError(null);
    setLoadingStep(0);

    // Cycle through loading steps to create a cinematic effect
    const stepInterval = setInterval(() => {
      setLoadingStep((prev) => Math.min(prev + 1, LOADING_STEPS.length - 1));
    }, 900);

    try {
      const res = await fetch("/api/synthesis");
      if (!res.ok) throw new Error("Failed to fetch synthesis report.");
      const data: SynthesisReport = await res.json();
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      clearInterval(stepInterval);
      setIsLoading(false);
    }
  };

  // Auto-run on mount
  useEffect(() => {
    runSynthesis();
  }, []);

  const healthColor = report
    ? report.network_health_score >= 80
      ? "text-emerald-400"
      : report.network_health_score >= 50
      ? "text-amber-400"
      : "text-rose-400"
    : "text-muted-foreground";

  return (
    <div class="space-y-12">
      {/* Loading State */}
      {isLoading && (
        <div class="flex flex-col items-center justify-center py-32 space-y-8 animate-fade-in">
          <div class="w-20 h-20 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <div class="text-center space-y-2">
            <p class="text-xl font-serif font-bold tracking-tight">
              {LOADING_STEPS[loadingStep]}
            </p>
            <div class="flex gap-2 justify-center">
              {LOADING_STEPS.map((_, i) => (
                <div
                  key={i}
                  class={`w-2 h-2 rounded-full transition-all duration-500 ${
                    i <= loadingStep ? "bg-primary" : "bg-muted"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && !isLoading && (
        <div class="glass-card p-8 border-rose-500 text-rose-400 animate-fade-in">
          <p class="font-bold uppercase tracking-widest text-sm mb-2">
            Synthesis Failed
          </p>
          <p class="font-serif">{error}</p>
          <button type="button" onClick={runSynthesis} class="btn mt-4 text-xs">
            Retry
          </button>
        </div>
      )}

      {/* Report */}
      {report && !isLoading && (
        <div class="space-y-10 animate-fade-in">
          {/* Header Row */}
          <div class="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b-2 border-border pb-6">
            <div>
              <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2">
                {report.provider === "gemini"
                  ? "🤖 Gemini 1.5 Flash Analysis"
                  : "⚙️ Local Rule Engine"} · {report.mous_analysed}{" "}
                MOU(s) Analysed ·{" "}
                {new Date(report.generated_at).toLocaleString()}
              </p>
              <p class="font-serif text-lg leading-relaxed max-w-3xl text-foreground">
                {report.executive_summary}
              </p>
            </div>
            <div class="shrink-0 text-center">
              <div class={`text-6xl font-black font-sans ${healthColor}`}>
                {report.network_health_score}
              </div>
              <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mt-1">
                Health Score
              </p>
            </div>
          </div>

          {/* Dominant Themes */}
          <section class="space-y-4">
            <h3 class="text-xs font-black uppercase tracking-widest text-muted-foreground">
              Dominant Themes
            </h3>
            <div class="flex flex-wrap gap-3">
              {report.dominant_themes.map((theme) => (
                <span
                  key={theme}
                  class="px-4 py-2 border-2 border-primary text-sm font-bold uppercase tracking-wider text-primary"
                >
                  {theme}
                </span>
              ))}
            </div>
          </section>

          {/* Two-column grid */}
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Legal Exposures */}
            <section class="space-y-4">
              <h3 class="text-xs font-black uppercase tracking-widest text-muted-foreground border-b border-border pb-2">
                Legal Exposures ({report.legal_exposures.length})
              </h3>
              <div class="space-y-4">
                {report.legal_exposures.length === 0
                  ? (
                    <p class="text-sm italic text-muted-foreground">
                      No exposures detected. Network is clean.
                    </p>
                  )
                  : (
                    report.legal_exposures.map((exposure, i) => (
                      <div
                        key={i}
                        class={`p-5 border-l-4 border-2 space-y-2 ${
                          severityStyles[exposure.severity]
                        }`}
                      >
                        <div class="flex justify-between items-start">
                          <h4 class="font-bold uppercase tracking-wider text-sm">
                            {exposure.title}
                          </h4>
                          {exposure.affected_count !== undefined && (
                            <span class="text-2xl font-black font-sans">
                              {exposure.affected_count}
                            </span>
                          )}
                        </div>
                        <p class="text-xs leading-relaxed opacity-80">
                          {exposure.description}
                        </p>
                      </div>
                    ))
                  )}
              </div>
            </section>

            {/* Strategic Recommendations */}
            <section class="space-y-4">
              <h3 class="text-xs font-black uppercase tracking-widest text-muted-foreground border-b border-border pb-2">
                Strategic Recommendations ({report.strategic_recommendations
                  .length})
              </h3>
              <div class="space-y-4">
                {report.strategic_recommendations.length === 0
                  ? (
                    <p class="text-sm italic text-muted-foreground">
                      No recommendations at this time.
                    </p>
                  )
                  : (
                    report.strategic_recommendations.map((rec, i) => (
                      <div
                        key={i}
                        class={`p-5 border-l-4 border-2 space-y-2 ${
                          severityStyles[rec.severity]
                        }`}
                      >
                        <h4 class="font-bold uppercase tracking-wider text-sm">
                          {rec.title}
                        </h4>
                        <p class="text-xs leading-relaxed opacity-80">
                          {rec.description}
                        </p>
                      </div>
                    ))
                  )}
              </div>
            </section>
          </div>

          {/* Refresh button */}
          <div class="pt-4 border-t border-border text-right">
            <button
              type="button"
              onClick={runSynthesis}
              class="btn-outline text-xs py-3 px-6"
            >
              ↻ Regenerate Synthesis
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

{/* aria-label */}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
