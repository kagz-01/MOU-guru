import { useEffect, useRef, useState } from "preact/hooks";

// ─── Types ───────────────────────────────────────────────────────────────────

type ThematicInsight = {
  title: string;
  description: string;
  severity: "info" | "warning" | "critical";
  affected_count?: number;
};

type AnalysedMOU = {
  mou_id: string;
  title: string;
  status: string;
  governing_law: string | null;
  confidentiality_level: string;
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
  analysed_mous?: AnalysedMOU[];
};

// ─── Style Maps ──────────────────────────────────────────────────────────────

const SEVERITY_STYLES: Record<
  string,
  { card: string; badge: string; dot: string }
> = {
  critical: {
    card: "border-rose-500/30 bg-rose-500/5",
    badge: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    dot: "bg-rose-500",
  },
  warning: {
    card: "border-amber-500/30 bg-amber-500/5",
    badge: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    dot: "bg-amber-400",
  },
  info: {
    card: "border-primary/30 bg-primary/5",
    badge: "bg-primary/15 text-primary border-primary/30",
    dot: "bg-primary",
  },
};

const STATUS_COLORS: Record<string, string> = {
  Active: "text-emerald-400",
  "Pending Approval": "text-amber-400",
};

const LOADING_STEPS = [
  "Aggregating MOU Network Data...",
  "Analysing Agreement Clauses...",
  "Identifying Legal Exposures...",
  "Synthesising Thematic Vectors...",
  "Generating Strategic Report...",
];

// ─── Sub-components ──────────────────────────────────────────────────────────

function InsightCard({
  item,
  index,
}: {
  item: ThematicInsight;
  index: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const style = SEVERITY_STYLES[item.severity] || SEVERITY_STYLES.info;

  const askFollowUp = async () => {
    if (!question.trim()) return;
    setAsking(true);
    setAnswer(null);
    try {
      const res = await fetch("/api/synthesis/followup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          context: `${item.title}: ${item.description}`,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setAnswer(data.answer || "No answer returned.");
      } else {
        setAnswer("Could not reach the AI at this time. Please try again.");
      }
    } catch {
      setAnswer("Network error. Please check your connection and try again.");
    } finally {
      setAsking(false);
    }
  };

  return (
    <div
      class={`rounded-[1.5rem] border backdrop-blur-md transition-all duration-300 overflow-hidden ${style.card}`}
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div class="p-5 space-y-3">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-start gap-3 flex-1 min-w-0">
            <div
              class={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${style.dot}`}
            />
            <div class="flex-1 min-w-0">
              <h4 class="font-black uppercase tracking-wider text-sm text-foreground leading-tight">
                {item.title}
              </h4>
              <p class="text-xs leading-relaxed mt-1.5 text-muted-foreground">
                {item.description}
              </p>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            {item.affected_count !== undefined && (
              <span
                class={`px-2.5 py-1 rounded-full text-xs font-black border ${style.badge}`}
              >
                {item.affected_count} MOU{item.affected_count !== 1 ? "s" : ""}
              </span>
            )}
            <span
              class={`px-2.5 py-1 rounded-full text-[10px] font-black border uppercase tracking-widest ${style.badge}`}
            >
              {item.severity}
            </span>
          </div>
        </div>

        {/* Ask AI toggle */}
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          class="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors"
        >
          <svg
            class={`w-3 h-3 transition-transform ${
              expanded ? "rotate-180" : ""
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2.5"
              d="M19 9l-7 7-7-7"
            />
          </svg>
          Ask AI about this
        </button>
      </div>

      {expanded && (
        <div class="border-t border-border/20 px-5 pb-5 pt-4 space-y-3 bg-background/20">
          <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
            Follow-up Question
          </p>
          <div class="flex gap-3">
            <input
              type="text"
              value={question}
              onInput={(e) => setQuestion((e.target as HTMLInputElement).value)}
              onKeyDown={(e) => e.key === "Enter" && askFollowUp()}
              placeholder="e.g. How do I remediate this exposure?"
              class="flex-1 px-4 py-2.5 rounded-xl bg-background/60 border border-border/40 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors"
            />
            <button
              type="button"
              onClick={askFollowUp}
              disabled={asking || !question.trim()}
              class="px-4 py-2.5 rounded-xl bg-primary/15 border border-primary/30 text-primary text-xs font-black uppercase tracking-wider hover:bg-primary/25 transition-colors disabled:opacity-50"
            >
              {asking ? "..." : "Ask"}
            </button>
          </div>
          {answer && (
            <div class="bg-background/50 rounded-xl p-4 border border-border/20">
              <p class="text-xs leading-relaxed text-foreground">{answer}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Island ─────────────────────────────────────────────────────────────

export default function ThematicSynthesis() {
  const [report, setReport] = useState<SynthesisReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [showMOUList, setShowMOUList] = useState(false);

  // Filters — always visible, set BEFORE running
  const [range, setRange] = useState("all");
  const [type, setType] = useState("all");

  const hasRun = useRef(false);

  const runSynthesis = async (r = range, t = type) => {
    setIsLoading(true);
    setReport(null);
    setError(null);
    setLoadingStep(0);
    setShowMOUList(false);

    const stepInterval = setInterval(() => {
      setLoadingStep((prev) => Math.min(prev + 1, LOADING_STEPS.length - 1));
    }, 900);

    try {
      const params = new URLSearchParams({ range: r, type: t });
      const res = await fetch(`/api/synthesis?${params.toString()}`);
      if (!res.ok) {
        throw new Error("Synthesis request failed. Please try again.");
      }
      const data: SynthesisReport = await res.json();
      if ("error" in data) throw new Error((data as { error: string }).error);
      setReport(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred.",
      );
    } finally {
      clearInterval(stepInterval);
      setIsLoading(false);
    }
  };

  // Auto-run once on mount
  useEffect(() => {
    if (!hasRun.current) {
      hasRun.current = true;
      runSynthesis();
    }
  }, []);

  const healthColor = report
    ? report.network_health_score >= 80
      ? "text-emerald-400"
      : report.network_health_score >= 50
      ? "text-amber-400"
      : "text-rose-400"
    : "text-muted-foreground";

  const healthStroke = report
    ? report.network_health_score >= 80
      ? "stroke-emerald-400"
      : report.network_health_score >= 50
      ? "stroke-amber-400"
      : "stroke-rose-400"
    : "stroke-border/30";

  const isLocal = report?.provider === "local";

  return (
    <div class="space-y-8">
      {/* ── Control Panel (always visible) ── */}
      <div class="bg-background/40 backdrop-blur-xl rounded-[2rem] border border-border/30 p-6 shadow-lg">
        <div class="flex flex-col sm:flex-row sm:items-end gap-4">
          <div class="flex-1 space-y-1.5">
            <label class="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Date Range
            </label>
            <div class="relative">
              <select
                value={range}
                onChange={(e) =>
                  setRange((e.target as HTMLSelectElement).value)}
                class="w-full px-4 py-3 rounded-xl bg-background/60 border border-border/30 text-sm font-bold text-foreground focus:outline-none focus:border-primary/50 appearance-none transition-colors"
              >
                <option value="all">All Time</option>
                <option value="30d">Last 30 Days</option>
                <option value="90d">Last 90 Days</option>
                <option value="1y">Last Year</option>
              </select>
              <div class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted-foreground">
                <svg
                  class="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </div>
            </div>
          </div>

          <div class="flex-1 space-y-1.5">
            <label class="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Agreement Type
            </label>
            <div class="relative">
              <select
                value={type}
                onChange={(e) => setType((e.target as HTMLSelectElement).value)}
                class="w-full px-4 py-3 rounded-xl bg-background/60 border border-border/30 text-sm font-bold text-foreground focus:outline-none focus:border-primary/50 appearance-none transition-colors"
              >
                <option value="all">All Types</option>
                <option value="commercial">Commercial</option>
                <option value="employment">Employment</option>
                <option value="nda">NDA</option>
                <option value="partnership">Partnership</option>
                <option value="data">Data Sharing</option>
              </select>
              <div class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted-foreground">
                <svg
                  class="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => runSynthesis(range, type)}
            class="sm:self-end px-8 py-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-black text-sm uppercase tracking-wider shadow-lg shadow-primary/20 transition-all hover:shadow-xl hover:shadow-primary/30 disabled:opacity-50 whitespace-nowrap flex items-center gap-2"
          >
            {isLoading
              ? (
                <>
                  <div class="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                  Analysing...
                </>
              )
              : (
                <>
                  <svg
                    class="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2.5"
                      d="M13 10V3L4 14h7v7l9-11h-7z"
                    />
                  </svg>
                  Run Synthesis
                </>
              )}
          </button>
        </div>
      </div>

      {/* ── Loading State ── */}
      {isLoading && (
        <div class="flex flex-col items-center justify-center py-28 space-y-8 animate-fade-in">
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
            <div class="flex gap-2 justify-center">
              {LOADING_STEPS.map((_, i) => (
                <div
                  key={i}
                  class={`h-1 rounded-full transition-all duration-700 ${
                    i <= loadingStep ? "bg-primary w-6" : "bg-muted w-2"
                  }`}
                />
              ))}
            </div>
            <p class="text-xs text-muted-foreground">
              Scanning {range === "all" ? "all active" : `last ${range}`}{" "}
              {type !== "all" ? type : ""} agreements...
            </p>
          </div>
        </div>
      )}

      {/* ── Error State ── */}
      {error && !isLoading && (
        <div class="bg-rose-500/10 backdrop-blur-xl rounded-[2rem] p-8 border border-rose-500/30 animate-fade-in text-center">
          <div class="w-14 h-14 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-2xl mx-auto mb-4">
            ⚠️
          </div>
          <p class="font-black uppercase tracking-widest text-sm text-rose-400 mb-2">
            Synthesis Failed
          </p>
          <p class="text-foreground mb-6 max-w-md mx-auto">{error}</p>
          <button
            type="button"
            onClick={() => runSynthesis()}
            class="px-8 py-3 rounded-full bg-rose-500/20 border border-rose-500/30 text-rose-400 hover:bg-rose-500/30 transition-colors text-xs font-black uppercase tracking-widest"
          >
            ↻ Try Again
          </button>
        </div>
      )}

      {/* ── Report ── */}
      {report && !isLoading && (
        <div class="space-y-8 animate-fade-in">
          {/* AI Provider notice (friendly copy) */}
          {isLocal && (
            <div class="flex items-start gap-3 bg-amber-500/5 border border-amber-500/20 rounded-[1.5rem] p-5">
              <span class="text-xl shrink-0">⚙️</span>
              <div>
                <p class="text-sm font-black text-amber-400 mb-1">
                  Running on Local Rule Engine
                </p>
                <p class="text-xs text-muted-foreground leading-relaxed">
                  This report was generated using built-in heuristic rules. For
                  richer, Gemini-powered insights that understand clause
                  language and legal context, ask your administrator to
                  configure the AI integration under Settings.
                </p>
              </div>
            </div>
          )}

          {/* ── Executive Summary + Health Score ── */}
          <div class="relative bg-background/40 backdrop-blur-2xl rounded-[2.5rem] border border-border/30 p-8 shadow-2xl overflow-hidden">
            <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-60 pointer-events-none" />
            <div class="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
              <div class="flex-1">
                <div class="flex items-center gap-3 mb-4">
                  <span class="px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-[10px] font-black uppercase tracking-widest text-primary">
                    {report.provider === "gemini"
                      ? "🤖 Gemini AI"
                      : "⚙️ Local Engine"}
                  </span>
                  <span class="text-[10px] text-muted-foreground font-mono">
                    {report.mous_analysed}{" "}
                    agreement{report.mous_analysed !== 1 ? "s" : ""} analysed ·
                    {" "}
                    {new Date(report.generated_at).toLocaleString("en-GB", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </div>
                <h2 class="text-lg font-serif font-black text-foreground mb-2">
                  Executive Summary
                </h2>
                <p class="text-muted-foreground leading-relaxed max-w-2xl">
                  {report.executive_summary}
                </p>
              </div>

              {/* Health Score Ring */}
              <div class="shrink-0 flex flex-col items-center gap-2">
                <div class="relative w-32 h-32">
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
                      class={`transition-all duration-1000 ${healthStroke}`}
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
                    <span
                      class={`text-4xl font-serif font-black ${healthColor}`}
                    >
                      {report.network_health_score}
                    </span>
                    <span class="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mt-0.5">
                      /100
                    </span>
                  </div>
                </div>
                <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  Network Health
                </p>
              </div>
            </div>
          </div>

          {/* ── Dominant Themes ── */}
          {report.dominant_themes.length > 0 && (
            <section class="space-y-3">
              <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground pl-1">
                Dominant Themes ({report.dominant_themes.length})
              </p>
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
          )}

          {/* ── Legal Exposures + Strategic Recommendations ── */}
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Legal Exposures */}
            <section class="space-y-4">
              <h3 class="text-[10px] font-black uppercase tracking-widest text-muted-foreground pb-3 border-b border-border/20 flex items-center justify-between">
                <span>Legal Exposures</span>
                <span class="font-mono text-foreground">
                  {report.legal_exposures.length}
                </span>
              </h3>
              <div class="space-y-3">
                {report.legal_exposures.length === 0
                  ? (
                    <div class="bg-emerald-500/10 rounded-[1.5rem] p-6 border border-emerald-500/20 text-center">
                      <span class="text-3xl block mb-3">✅</span>
                      <p class="text-sm font-black text-emerald-400">
                        No exposures detected.
                      </p>
                      <p class="text-xs text-muted-foreground mt-1">
                        Your active MOU network appears legally sound.
                      </p>
                    </div>
                  )
                  : (
                    report.legal_exposures.map((item, i) => (
                      <InsightCard key={i} item={item} index={i} />
                    ))
                  )}
              </div>
            </section>

            {/* Strategic Recommendations */}
            <section class="space-y-4">
              <h3 class="text-[10px] font-black uppercase tracking-widest text-muted-foreground pb-3 border-b border-border/20 flex items-center justify-between">
                <span>Strategic Recommendations</span>
                <span class="font-mono text-foreground">
                  {report.strategic_recommendations.length}
                </span>
              </h3>
              <div class="space-y-3">
                {report.strategic_recommendations.length === 0
                  ? (
                    <div class="bg-primary/10 rounded-[1.5rem] p-6 border border-primary/20 text-center">
                      <span class="text-3xl block mb-3">🎯</span>
                      <p class="text-sm font-black text-primary">
                        No recommendations at this time.
                      </p>
                      <p class="text-xs text-muted-foreground mt-1">
                        Your network is in good strategic standing.
                      </p>
                    </div>
                  )
                  : (
                    report.strategic_recommendations.map((item, i) => (
                      <InsightCard key={i} item={item} index={i} />
                    ))
                  )}
              </div>
            </section>
          </div>

          {/* ── Analysed MOUs Accordion ── */}
          {report.analysed_mous && report.analysed_mous.length > 0 && (
            <div class="bg-background/30 border border-border/20 rounded-[2rem] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowMOUList(!showMOUList)}
                class="w-full px-8 py-5 flex items-center justify-between text-left hover:bg-foreground/[0.02] transition-colors"
              >
                <div class="flex items-center gap-3">
                  <svg
                    class="w-5 h-5 text-muted-foreground"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  <p class="text-sm font-black text-foreground">
                    View Analysed Agreements
                  </p>
                  <span class="px-2 py-0.5 bg-primary/10 border border-primary/20 rounded-full text-[10px] font-black text-primary">
                    {report.analysed_mous.length}
                  </span>
                </div>
                <svg
                  class={`w-5 h-5 text-muted-foreground transition-transform duration-300 ${
                    showMOUList ? "rotate-180" : ""
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {showMOUList && (
                <div class="border-t border-border/20 divide-y divide-border/10">
                  {report.analysed_mous.map((mou) => (
                    <a
                      key={mou.mou_id}
                      href={`/mou/${mou.mou_id}`}
                      class="flex items-center justify-between px-8 py-4 hover:bg-foreground/[0.03] transition-colors group"
                    >
                      <div class="flex items-center gap-4 min-w-0">
                        <div class="w-10 h-10 rounded-[0.75rem] bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                          <svg
                            class="w-5 h-5 text-primary"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              stroke-width="2"
                              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                            />
                          </svg>
                        </div>
                        <div class="min-w-0 flex-1">
                          <p class="text-sm font-bold text-foreground group-hover:text-primary transition-colors truncate">
                            {mou.title}
                          </p>
                          <p class="text-xs text-muted-foreground mt-0.5">
                            {mou.governing_law
                              ? `Governed by ${mou.governing_law}`
                              : "No governing law specified"} ·{" "}
                            <span class="capitalize">
                              {mou.confidentiality_level}
                            </span>
                          </p>
                        </div>
                      </div>
                      <span
                        class={`text-xs font-bold shrink-0 ${
                          STATUS_COLORS[mou.status] || "text-muted-foreground"
                        }`}
                      >
                        {mou.status}
                      </span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Footer actions ── */}
          <div class="pt-4 border-t border-border/10 flex items-center justify-between">
            <p class="text-[10px] font-mono text-muted-foreground">
              Synthesis generated at{" "}
              {new Date(report.generated_at).toLocaleTimeString("en-GB")}
            </p>
            <button
              type="button"
              onClick={() => runSynthesis()}
              class="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-border/30 bg-background/40 backdrop-blur-md text-xs font-black uppercase tracking-widest text-muted-foreground hover:text-foreground hover:border-primary/40 hover:bg-primary/5 transition-all duration-300"
            >
              <span class="text-sm">↻</span> Regenerate
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
