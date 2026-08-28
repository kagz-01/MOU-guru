import { useState } from "preact/hooks";

interface ReportBreachModalProps {
  mouId: string;
  isOpen: boolean;
  onClose: () => void;
  parties: { party_id: string; name: string }[];
}

export default function ReportBreachModal(
  { mouId, isOpen, onClose, parties }: ReportBreachModalProps,
) {
  const [scenarioTitle, setScenarioTitle] = useState("");
  const [scenarioDescription, setScenarioDescription] = useState("");
  const [breachPartyId, setBreachPartyId] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    if (!scenarioTitle.trim() || !scenarioDescription.trim()) {
      setError("Please fill out both title and description.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/mou/${mouId}/breach`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenario_title: scenarioTitle,
          scenario_description: scenarioDescription,
          breach_party_id: breachPartyId > 0 ? breachPartyId : null,
          breach_scenario: "Dispute Simulation Triggered",
        }),
      });

      if (res.ok) {
        onClose();
        // Redirect to a disputes page or show success
        alert("Breach reported. AI Dispute Simulation has been triggered.");
      } else {
        const errText = await res.text();
        setError(`Failed to report breach: ${errText}`);
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div class="fixed inset-0 bg-foreground/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div class="bg-background border border-red-500/20 rounded-xl shadow-[0_0_50px_rgba(239,68,68,0.1)] w-full max-w-lg overflow-hidden animate-slide-in-up">
        <div class="p-6 border-b border-red-500/20 bg-red-500/5 flex justify-between items-center">
          <div>
            <h3 class="text-xl font-serif font-black text-red-500 flex items-center gap-2">
              <span>⚠️</span> Report Breach / Dispute
            </h3>
            <p class="text-sm text-red-500/70 mt-1">
              Flag a violation and trigger AI analysis.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            class="text-muted-foreground hover:text-foreground"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} class="p-6 space-y-4">
          {error && (
            <div class="bg-red-500/10 border border-red-500/50 text-red-500 text-sm p-3 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label class="block text-sm font-medium text-foreground mb-1">
              Issue Title
            </label>
            <input
              type="text"
              value={scenarioTitle}
              onInput={(e) =>
                setScenarioTitle((e.target as HTMLInputElement).value)}
              placeholder="e.g., Missed Payment Milestone 2"
              class="w-full bg-foreground/40 border border-border/10 rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:border-red-500/50 transition-colors"
              disabled={isSubmitting}
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-foreground mb-1">
              Offending Party
            </label>
            <select
              value={breachPartyId}
              onChange={(e) =>
                setBreachPartyId(Number((e.target as HTMLSelectElement).value))}
              class="w-full bg-foreground/40 border border-border/10 rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:border-red-500/50 transition-colors"
              disabled={isSubmitting}
            >
              <option value={0}>Select Party (Optional)</option>
              {parties.map((p) => (
                <option key={p.party_id} value={p.party_id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-foreground mb-1">
              Detailed Description
            </label>
            <textarea
              value={scenarioDescription}
              onInput={(e) =>
                setScenarioDescription((e.target as HTMLTextAreaElement).value)}
              placeholder="Describe what clause was breached and the exact circumstances..."
              rows={4}
              class="w-full bg-foreground/40 border border-border/10 rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:border-red-500/50 transition-colors resize-none"
              disabled={isSubmitting}
            />
          </div>

          <div class="pt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              class="px-4 py-2 text-sm text-foreground bg-background/5 hover:bg-background/10 rounded-lg transition-colors border border-border/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              class="px-4 py-2 text-sm text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors shadow-lg shadow-red-600/20 disabled:opacity-50"
            >
              {isSubmitting ? "Logging..." : "Log Breach"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
