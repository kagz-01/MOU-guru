import { useState } from "preact/hooks";

interface DisputeSimulatorProps {
  mouId: string;
  parties: { party_id: string; name: string; role: string }[];
  isOpen: boolean;
  onClose: () => void;
  onComplete: (simulation: {
    simulation_id: string;
    scenario_title: string;
    legal_risk_level: string;
    ai_analysis: string;
    recommended_remedies: string;
    estimated_impact_text: string;
    estimated_impact_financial: number | null;
  }) => void;
}

export default function DisputeSimulator(
  { mouId, parties, isOpen, onClose, onComplete }: DisputeSimulatorProps,
) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [breachPartyId, setBreachPartyId] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError("Title and description are required.");
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      const res = await fetch("/api/mou/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mou_id: mouId,
          scenario_title: title,
          scenario_description: description,
          breach_party_id: breachPartyId || null,
          breach_scenario: description,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Simulation failed.");
        return;
      }

      onComplete({
        simulation_id: data.simulation_id,
        scenario_title: data.scenario_title,
        legal_risk_level: data.legal_risk_level,
        ai_analysis: data.ai_analysis,
        recommended_remedies: data.recommended_remedies,
        estimated_impact_text: data.estimated_impact_text,
        estimated_impact_financial: data.estimated_impact_financial,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const riskPresets = [
    {
      title: "Missed Payment Deadline",
      desc:
        "Party fails to make a scheduled payment by the agreed deadline. Payment is overdue by more than 30 days.",
      tag: "Financial",
    },
    {
      title: "Deliverable Non-Completion",
      desc:
        "Party fails to deliver a milestone deliverable by the agreed date, impacting downstream obligations.",
      tag: "Performance",
    },
    {
      title: "Confidentiality Breach",
      desc:
        "Party discloses confidential information to an unauthorized third party, violating NDA clauses.",
      tag: "Compliance",
    },
    {
      title: "Early Termination Attempt",
      desc:
        "Party attempts to terminate the agreement without following the prescribed termination procedure.",
      tag: "Legal",
    },
  ];

  return (
    <div class="fixed inset-0 bg-foreground/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div class="bg-background border border-border/20 rounded-[1.5rem] shadow-[0_0_80px_rgba(0,0,0,0.3)] w-full max-w-2xl overflow-hidden animate-slide-in-up">
        {/* Header */}
        <div class="p-6 border-b border-border/10 bg-gradient-to-r from-primary/5 via-transparent to-amber-500/5">
          <div class="flex justify-between items-start">
            <div>
              <h3 class="text-lg font-bold uppercase tracking-widest text-foreground flex items-center gap-2">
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
                    d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                  />
                </svg>
                What-If Dispute Simulation
              </h3>
              <p class="text-sm text-muted-foreground mt-1">
                Model a breach scenario and get AI-powered legal risk analysis.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isAnalyzing}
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
        </div>

        {/* Quick Presets */}
        <div class="px-6 pt-4">
          <p class="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-2">
            Quick Scenario Templates
          </p>
          <div class="grid grid-cols-2 gap-2">
            {riskPresets.map((preset) => (
              <button
                type="button"
                key={preset.title}
                onClick={() => {
                  setTitle(preset.title);
                  setDescription(preset.desc);
                }}
                disabled={isAnalyzing}
                class="text-left p-3 rounded-xl border border-border/10 bg-foreground/40 hover:bg-foreground/60 transition-colors group"
              >
                <div class="flex items-center gap-2 mb-1">
                  <span class="text-[9px] font-bold uppercase tracking-widest text-primary/70">
                    {preset.tag}
                  </span>
                </div>
                <p class="text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                  {preset.title}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} class="p-6 space-y-4">
          {error && (
            <div class="bg-red-500/10 border border-red-500/30 text-red-400 text-xs p-3 rounded-xl font-medium">
              {error}
            </div>
          )}

          <div>
            <label class="block text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1.5">
              Scenario Title
            </label>
            <input
              type="text"
              value={title}
              onInput={(e) => setTitle((e.target as HTMLInputElement).value)}
              placeholder="e.g., Missed Payment Milestone 2"
              class="w-full bg-foreground/40 border border-border/10 rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50 transition-colors"
              disabled={isAnalyzing}
            />
          </div>

          <div>
            <label class="block text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1.5">
              Breaching Party
              <span class="text-muted-foreground/50 ml-1">(optional)</span>
            </label>
            <select
              value={breachPartyId}
              onChange={(e) =>
                setBreachPartyId((e.target as HTMLSelectElement).value)}
              class="w-full bg-foreground/40 border border-border/10 rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors"
              disabled={isAnalyzing}
            >
              <option value="">Select party (optional)</option>
              {parties.map((p) => (
                <option key={p.party_id} value={p.party_id}>
                  {p.name} ({p.role})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label class="block text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1.5">
              Scenario Description
            </label>
            <textarea
              value={description}
              onInput={(e) =>
                setDescription((e.target as HTMLTextAreaElement).value)}
              placeholder="Describe the breach scenario: what happened, which clauses are affected, and the circumstances..."
              rows={4}
              class="w-full bg-foreground/40 border border-border/10 rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50 transition-colors resize-none"
              disabled={isAnalyzing}
            />
          </div>

          <div class="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isAnalyzing}
              class="px-5 py-2.5 text-xs font-bold uppercase tracking-widest text-muted-foreground bg-foreground/5 hover:bg-foreground/10 rounded-xl transition-colors border border-border/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isAnalyzing || !title.trim() || !description.trim()}
              class="px-5 py-2.5 text-xs font-bold uppercase tracking-widest text-white bg-primary hover:bg-primary/90 rounded-xl transition-colors shadow-lg shadow-primary/20 disabled:opacity-50 flex items-center gap-2"
            >
              {isAnalyzing
                ? (
                  <>
                    <svg
                      class="w-4 h-4 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        class="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        stroke-width="4"
                      />
                      <path
                        class="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Analyzing Risk...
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
                        stroke-width="2"
                        d="M13 10V3L4 14h7v7l9-11h-7z"
                      />
                    </svg>
                    Run Simulation
                  </>
                )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
