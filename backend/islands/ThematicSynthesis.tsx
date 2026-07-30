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
  critical:
    "border-rose-500/40 bg-rose-500/10 text-rose-400 shadow-[inset_0_0_20px_rgba(244,63,94,0.05)]",
  warning:
    "border-amber-500/40 bg-amber-500/10 text-amber-400 shadow-[inset_0_0_20px_rgba(245,158,11,0.05)]",
  info:
    "border-primary/40 bg-primary/10 text-primary shadow-[inset_0_0_20px_rgba(var(--primary),0.05)]",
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
    <div class="space-y-10">
      {/* Loading State */}
      {isLoading && (
        <div class="flex flex-col items-center justify-center py-32 space-y-8 animate-fade-in">
          <div class="relative w-24 h-24">
            <div class="absolute inset-0 rounded-full border-2 border-primary/20" />
            <div class="absolute inset-0 rounded-full border-2 border-t-primary border-r-primary border-b-transparent border-l-transparent animate-spin" />
            <div class="absolute inset-3 rounded-full bg-primary/10 backdrop-blur-sm flex items-center justify-center">
              <span class="text-xl">🧠</span>
            </div>
          </div>
          <div class="text-center space-y-4">
            <p class="text-xl font-serif font-bold tracking-tight animate-pulse">
              {LOADING_STEPS[loadingStep]}
            </p>
            <div class="flex gap-2.5 justify-center">
              {LOADING_STEPS.map((_, i) => (
                <div
                  key={i}
                  class={`h-1 rounded-full transition-all duration-700 ${
                    i <= loadingStep ? "bg-primary w-6" : "bg-muted w-2"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && !isLoading && (
        <div class="bg-rose-500/10 backdrop-blur-xl rounded-[2rem] p-8 border border-rose-500/30 animate-fade-in">
          <p class="font-black uppercase tracking-widest text-sm text-rose-400 mb-2">
            Synthesis Failed
          </p>
          <p class="font-serif text-foreground mb-6">{error}</p>
          <button
            type="button"
            onClick={runSynthesis}
            class="px-6 py-2.5 rounded-full bg-rose-500/20 border border-rose-500/30 text-rose-400 hover:bg-rose-500/30 transition-colors text-xs font-black uppercase tracking-widest"
          >
            ↻ Retry
          </button>
        </div>
      )}

      {/* Report */}
      {report && !isLoading && (
        <div class="space-y-8 animate-fade-in">
          {/* Filter Toolbar */}
          <div class="flex flex-col sm:flex-row gap-4 p-4 rounded-3xl bg-background/40 backdrop-blur-xl border border-border/30">
            <input
              type="text"
              placeholder="Keyword..."
              class="px-4 py-2 bg-background/50 border border-border/50 rounded-xl text-sm focus:outline-none focus:border-primary/50 transition-colors flex-1"
              onChange={() => runSynthesis()}
            />
            <select
              class="px-4 py-2 bg-background/50 border border-border/50 rounded-xl text-sm focus:outline-none focus:border-primary/50 transition-colors"
              onChange={() => runSynthesis()}
            >
              <option value="all">All Types</option>
              <option value="commercial">Commercial</option>
              <option value="employment">Employment</option>
              <option value="nda">NDA</option>
            </select>
            <select
              class="px-4 py-2 bg-background/50 border border-border/50 rounded-xl text-sm focus:outline-none focus:border-primary/50 transition-colors"
              onChange={() => runSynthesis()}
            >
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="1y">Last Year</option>
              <option value="all">All Time</option>
            </select>
            <button
              type="button"
              class="px-6 py-2 rounded-xl bg-primary/10 text-primary font-bold text-xs uppercase tracking-wider hover:bg-primary/20 transition-colors"
              onClick={() => runSynthesis()}
            >
              Apply Filter
            </button>
          </div>

          {/* Header Row — Executive Summary + Health Score */}
          <div class="relative bg-background/40 backdrop-blur-2xl rounded-[2.5rem] border border-border/30 p-8 shadow-2xl overflow-hidden">
            <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-60 pointer-events-none" />
            <div class="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div class="flex-1">
                <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3">
                  {report.provider === "gemini"
                    ? "🤖 Gemini 1.5 Flash Analysis"
                    : "⚙️ Local Rule Engine"} · {report.mous_analysed} MOU(s) ·
                  {" "}
                  {new Date(report.generated_at).toLocaleString()}
                </p>
                <p class="font-serif text-lg leading-relaxed text-foreground max-w-3xl">
                  {report.executive_summary}
                </p>
              </div>
              {/* Health Score Ring */}
              <div class="shrink-0 flex flex-col items-center gap-2">
                <div class="relative w-28 h-28">
                  <svg viewBox="0 0 100 100" class="w-full h-full -rotate-90">
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      class="stroke-border/20"
                      stroke-width="8"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      class={`transition-all duration-1000 ${
                        report.network_health_score >= 80
                          ? "stroke-emerald-400"
                          : report.network_health_score >= 50
                          ? "stroke-amber-400"
                          : "stroke-rose-400"
                      }`}
                      stroke-width="8"
                      stroke-linecap="round"
                      stroke-dasharray={`${2 * Math.PI * 42}`}
                      stroke-dashoffset={`${
                        2 * Math.PI * 42 *
                        (1 - report.network_health_score / 100)
                      }`}
                    />
                  </svg>
                  <div class="absolute inset-0 flex flex-col items-center justify-center">
                    <span class={`text-3xl font-black ${healthColor}`}>
                      {report.network_health_score}
                    </span>
                  </div>
                </div>
                <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  Network Health
                </p>
              </div>
            </div>
          </div>

          {/* Dominant Themes */}
          <section class="space-y-4">
            <h3 class="text-[10px] font-black uppercase tracking-widest text-muted-foreground pl-1">
              Dominant Themes
            </h3>
            <div class="flex flex-wrap gap-3">
              {report.dominant_themes.map((theme) => (
                <span
                  key={theme}
                  class="px-5 py-2.5 rounded-full border border-primary/30 bg-primary/10 text-sm font-black text-primary backdrop-blur-md hover:bg-primary/20 hover:border-primary/50 transition-all cursor-default"
                >
                  {theme}
                </span>
              ))}
            </div>
          </section>

          {/* Two-column grid */}
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Legal Exposures */}
            <section class="space-y-4">
              <h3 class="text-[10px] font-black uppercase tracking-widest text-muted-foreground pb-3 border-b border-border/20">
                Legal Exposures ({report.legal_exposures.length})
              </h3>
              <div class="space-y-3">
                {report.legal_exposures.length === 0
                  ? (
                    <div class="bg-emerald-500/10 rounded-[1.5rem] p-6 border border-emerald-500/20 text-center">
                      <span class="text-2xl block mb-2">✅</span>
                      <p class="text-sm font-bold text-emerald-400">
                        No exposures detected. Network is clean.
                      </p>
                    </div>
                  )
                  : (
                    report.legal_exposures.map((exposure, i) => (
                      <div
                        key={i}
                        class={`p-5 rounded-[1.5rem] border backdrop-blur-md space-y-2 ${
                          severityStyles[exposure.severity]
                        }`}
                      >
                        <div class="flex justify-between items-start gap-3">
                          <h4 class="font-black uppercase tracking-wider text-sm">
                            {exposure.title}
                          </h4>
                          {exposure.affected_count !== undefined && (
                            <span class="text-2xl font-black font-sans shrink-0">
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
              <h3 class="text-[10px] font-black uppercase tracking-widest text-muted-foreground pb-3 border-b border-border/20">
                Strategic Recommendations ({report.strategic_recommendations
                  .length})
              </h3>
              <div class="space-y-3">
                {report.strategic_recommendations.length === 0
                  ? (
                    <div class="bg-primary/10 rounded-[1.5rem] p-6 border border-primary/20 text-center">
                      <p class="text-sm font-bold text-primary">
                        No recommendations at this time.
                      </p>
                    </div>
                  )
                  : (
                    report.strategic_recommendations.map((rec, i) => (
                      <div
                        key={i}
                        class={`p-5 rounded-[1.5rem] border backdrop-blur-md space-y-2 ${
                          severityStyles[rec.severity]
                        }`}
                      >
                        <h4 class="font-black uppercase tracking-wider text-sm">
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

          {/* Refresh */}
          <div class="pt-4 border-t border-border/10 text-right">
            <button
              type="button"
              onClick={runSynthesis}
              class="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-border/30 bg-background/40 backdrop-blur-md text-xs font-black uppercase tracking-widest text-muted-foreground hover:text-foreground hover:border-primary/40 hover:bg-primary/5 transition-all duration-300"
            >
              <span class="text-sm">↻</span> Regenerate Synthesis
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
