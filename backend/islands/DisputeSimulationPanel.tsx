import { useState } from "preact/hooks";
import DisputeSimulator from "./DisputeSimulator.tsx";
import DisputeResults from "./DisputeResults.tsx";

interface Simulation {
  simulation_id: string;
  scenario_title: string;
  legal_risk_level: string;
  ai_analysis: string;
  recommended_remedies: string;
  estimated_impact_text: string;
  estimated_impact_financial: number | null;
  created_at: string;
}

interface DisputeSimulationPanelProps {
  mouId: string;
  parties: { party_id: string; name: string; role: string }[];
  simulations: Simulation[];
  isFinalized: boolean;
}

const RISK_COLORS: Record<
  string,
  { text: string; bg: string; border: string }
> = {
  low: {
    text: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20",
  },
  medium: {
    text: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
  },
  high: {
    text: "text-orange-400",
    bg: "bg-orange-500/10",
    border: "border-orange-500/20",
  },
  critical: {
    text: "text-red-500",
    bg: "bg-red-500/10",
    border: "border-red-500/20",
  },
};

export default function DisputeSimulationPanel(
  { mouId, parties, simulations, isFinalized }: DisputeSimulationPanelProps,
) {
  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [activeResult, setActiveResult] = useState<Simulation | null>(null);
  const [localSims, setLocalSims] = useState(simulations);

  const handleComplete = (sim: {
    simulation_id: string;
    scenario_title: string;
    legal_risk_level: string;
    ai_analysis: string;
    recommended_remedies: string;
    estimated_impact_text: string;
    estimated_impact_financial: number | null;
  }) => {
    setSimulatorOpen(false);
    const newSim: Simulation = { ...sim, created_at: new Date().toISOString() };
    setLocalSims((prev) => [newSim, ...prev]);
    setActiveResult(newSim);
  };

  return (
    <>
      {/* Button */}
      <div class="flex items-center gap-3 mb-6">
        <button
          type="button"
          onClick={() => setSimulatorOpen(true)}
          disabled={!isFinalized}
          class="px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white bg-primary hover:bg-primary/90 rounded-xl transition-colors shadow-lg shadow-primary/20 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
          title={!isFinalized
            ? "Finalize the MOU first"
            : "Run a what-if dispute simulation"}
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
              d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
            />
          </svg>
          Simulate Dispute
        </button>
        {!isFinalized && (
          <span class="text-[10px] text-muted-foreground font-medium">
            Finalize agreement first
          </span>
        )}
      </div>

      {/* Simulation List */}
      {localSims.length === 0
        ? (
          <div class="bg-foreground/20 border border-border/5 rounded-xl p-5 text-center">
            <p class="text-sm text-muted-foreground font-medium leading-relaxed">
              Zero critical risks or deviations detected. Run a simulation to
              stress-test this agreement.
            </p>
          </div>
        )
        : (
          <div class="space-y-3">
            {localSims.map((sim) => {
              const colors = RISK_COLORS[sim.legal_risk_level] ||
                RISK_COLORS.medium;
              return (
                <button
                  type="button"
                  key={sim.simulation_id}
                  onClick={() => setActiveResult(sim)}
                  class="w-full text-left p-4 rounded-xl border border-border/10 bg-foreground/40 hover:bg-foreground/60 transition-all group"
                >
                  <div class="flex justify-between items-start mb-2">
                    <span
                      class={`text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border ${colors.text} ${colors.bg} ${colors.border}`}
                    >
                      {sim.legal_risk_level} RISK
                    </span>
                    <span class="text-[10px] font-mono text-muted-foreground">
                      {new Date(sim.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <h4 class="font-bold text-sm text-foreground mb-1 group-hover:text-primary transition-colors">
                    {sim.scenario_title}
                  </h4>
                  <p class="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                    {sim.ai_analysis?.slice(0, 120)}...
                  </p>
                  {sim.estimated_impact_financial && (
                    <p class="text-[10px] font-mono text-amber-400 mt-2">
                      Exposure: KES{" "}
                      {sim.estimated_impact_financial.toLocaleString()}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        )}

      {/* Modals */}
      <DisputeSimulator
        mouId={mouId}
        parties={parties}
        isOpen={simulatorOpen}
        onClose={() => setSimulatorOpen(false)}
        onComplete={handleComplete}
      />
      {activeResult && (
        <DisputeResults
          simulation={activeResult}
          onClose={() => setActiveResult(null)}
        />
      )}
    </>
  );
}
