interface DisputeResultsProps {
  simulation: {
    simulation_id: string;
    scenario_title: string;
    legal_risk_level: string;
    ai_analysis: string;
    recommended_remedies: string;
    estimated_impact_text: string;
    estimated_impact_financial: number | null;
  };
  onClose: () => void;
}

const RISK_CONFIG = {
  low: {
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20",
    glow: "shadow-[0_0_30px_rgba(16,185,129,0.1)]",
    barWidth: "25%",
    label: "LOW",
  },
  medium: {
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
    glow: "shadow-[0_0_30px_rgba(245,158,11,0.1)]",
    barWidth: "50%",
    label: "MEDIUM",
  },
  high: {
    color: "text-orange-400",
    bg: "bg-orange-500/10",
    border: "border-orange-500/20",
    glow: "shadow-[0_0_30px_rgba(249,115,22,0.15)]",
    barWidth: "75%",
    label: "HIGH",
  },
  critical: {
    color: "text-red-500",
    bg: "bg-red-500/10",
    border: "border-red-500/20",
    glow: "shadow-[0_0_30px_rgba(239,68,68,0.2)]",
    barWidth: "100%",
    label: "CRITICAL",
  },
};

export default function DisputeResults(
  { simulation, onClose }: DisputeResultsProps,
) {
  const risk = RISK_CONFIG[
    simulation.legal_risk_level as keyof typeof RISK_CONFIG
  ] || RISK_CONFIG.medium;

  const formatCurrency = (amount: number | null) => {
    if (!amount) return "N/A";
    return `KES ${amount.toLocaleString()}`;
  };

  return (
    <div class="fixed inset-0 bg-foreground/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div
        class={`bg-background border border-border/20 rounded-[1.5rem] shadow-[0_0_80px_rgba(0,0,0,0.3)] w-full max-w-2xl max-h-[85vh] overflow-hidden animate-slide-in-up ${risk.glow}`}
      >
        {/* Header with Risk Badge */}
        <div
          class={`p-6 border-b ${risk.border} ${risk.bg} flex justify-between items-start`}
        >
          <div class="flex-1">
            <div class="flex items-center gap-3 mb-2">
              <span
                class={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-lg border ${risk.color} ${risk.bg} ${risk.border}`}
              >
                {risk.label} RISK
              </span>
              <span class="text-[10px] font-mono text-muted-foreground">
                {new Date().toLocaleDateString()}
              </span>
            </div>
            <h3 class="text-lg font-bold uppercase tracking-widest text-foreground">
              {simulation.scenario_title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            class="text-muted-foreground hover:text-foreground p-1"
          >
            <svg
              class="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div class="p-6 overflow-y-auto max-h-[calc(85vh-120px)] space-y-6">
          {/* Risk Meter */}
          <div class="bg-foreground/20 rounded-xl p-4 border border-border/5">
            <div class="flex justify-between items-center mb-2">
              <p class="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                Risk Severity
              </p>
              <span class={`text-xs font-bold ${risk.color}`}>
                {risk.label}
              </span>
            </div>
            <div class="h-3 w-full overflow-hidden rounded-full bg-background/10">
              <div
                class={`h-full rounded-full transition-all duration-1000 ${
                  simulation.legal_risk_level === "critical"
                    ? "bg-gradient-to-r from-red-600 to-red-400"
                    : simulation.legal_risk_level === "high"
                    ? "bg-gradient-to-r from-orange-600 to-orange-400"
                    : simulation.legal_risk_level === "medium"
                    ? "bg-gradient-to-r from-amber-600 to-amber-400"
                    : "bg-gradient-to-r from-emerald-600 to-emerald-400"
                }`}
                style={{ width: risk.barWidth }}
              />
            </div>
          </div>

          {/* Financial Impact */}
          {simulation.estimated_impact_financial && (
            <div class="bg-foreground/20 rounded-xl p-4 border border-border/5">
              <p class="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                Estimated Financial Exposure
              </p>
              <p class="text-2xl font-serif font-black text-foreground">
                {formatCurrency(simulation.estimated_impact_financial)}
              </p>
              {simulation.estimated_impact_text && (
                <p class="text-xs text-muted-foreground mt-2 leading-relaxed">
                  {simulation.estimated_impact_text}
                </p>
              )}
            </div>
          )}

          {/* AI Analysis */}
          <div class="bg-foreground/20 rounded-xl p-5 border border-border/5">
            <p class="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-3">
              AI Legal Analysis
            </p>
            <div class="text-sm text-foreground/80 leading-relaxed whitespace-pre-line font-serif">
              {simulation.ai_analysis}
            </div>
          </div>

          {/* Recommended Remedies */}
          <div class="bg-primary/5 rounded-xl p-5 border border-primary/10">
            <p class="text-[9px] font-bold uppercase tracking-widest text-primary mb-3">
              Recommended Remedies
            </p>
            <div class="text-sm text-foreground/80 leading-relaxed whitespace-pre-line">
              {simulation.recommended_remedies}
            </div>
          </div>

          {/* Action Buttons */}
          <div class="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              class="px-5 py-2.5 text-xs font-bold uppercase tracking-widest text-muted-foreground bg-foreground/5 hover:bg-foreground/10 rounded-xl transition-colors border border-border/10"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                const text =
                  `Dispute Simulation: ${simulation.scenario_title}\n\nRisk Level: ${simulation.legal_risk_level}\n\nAI Analysis:\n${simulation.ai_analysis}\n\nRecommended Remedies:\n${simulation.recommended_remedies}\n\nEstimated Financial Impact: ${
                    formatCurrency(simulation.estimated_impact_financial)
                  }`;
                navigator.clipboard.writeText(text);
              }}
              class="px-5 py-2.5 text-xs font-bold uppercase tracking-widest text-foreground bg-foreground/10 hover:bg-foreground/20 rounded-xl transition-colors border border-border/10 flex items-center gap-2"
            >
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
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
              Copy Report
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
