import { useState } from "preact/hooks";

type CredibilityEvidence = {
  title: string;
  status: string;
  detail: string;
  source: string;
  link?: string;
};

type CredibilitySummary = {
  score: number;
  evidence: CredibilityEvidence[];
  sources: string[];
  last_checked: string;
  recommended_actions: string[];
};

interface Props {
  partyId: number;
}

export default function PartnerCredibility({ partyId }: Props) {
  const [summary, setSummary] = useState<CredibilitySummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = async () => {
    setError(null);
    setLoading(true);
    try {
      const response = await fetch(
        `/api/credibility/partner?party_id=${partyId}`,
      );
      const data = await response.json();

      if (!response.ok || data.error) {
        setError(data.message || "Unable to load credibility summary.");
        setSummary(null);
      } else {
        setSummary(data.summary);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to fetch partner credibility summary.",
      );
      setSummary(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div class="mt-4 rounded-xl border border-border bg-card p-4">
      <button
        type="button"
        class="btn rounded-full px-4 py-2 text-sm"
        disabled={loading}
        onClick={loadSummary}
      >
        {loading ? "Loading credibility..." : "Load credibility summary"}
      </button>

      {error && <p class="mt-3 text-sm text-rose-600">{error}</p>}

      {summary && (
        <div class="mt-4 space-y-3">
          <div class="flex items-center justify-between gap-4 rounded-xl bg-secondary p-3">
            <div>
              <p class="text-sm font-semibold text-foreground">
                Partner Credibility
              </p>
              <p class="text-xs text-muted-foreground">
                Last checked {new Date(summary.last_checked).toLocaleString()}
              </p>
            </div>
            <div
              class={`px-3 py-1 text-sm font-semibold ${
                summary.score >= 70
                  ? "bg-primary/20 text-primary"
                  : summary.score >= 40
                  ? "bg-amber-500/20 text-amber-400"
                  : "bg-rose-500/20 text-rose-400"
              }`}
            >
              {summary.score}%
            </div>
          </div>
          <div class="grid gap-3">
            {summary.evidence.map((item) => (
              <div
                class="rounded-xl border border-border p-3"
                key={item.title}
              >
                <div class="flex items-center justify-between gap-2 mb-2">
                  <p class="text-sm font-semibold text-foreground">
                    {item.title}
                  </p>
                  <span
                    class={`text-[11px] uppercase tracking-[0.24em] font-bold ${
                      item.status === "verified"
                        ? "text-primary"
                        : item.status === "warning"
                        ? "text-amber-400"
                        : "text-muted-foreground"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <p class="text-sm text-muted-foreground">{item.detail}</p>
                {item.link && (
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noreferrer"
                    class="text-sm font-medium text-primary hover:underline"
                  >
                    View source
                  </a>
                )}
              </div>
            ))}
          </div>
          {summary.recommended_actions &&
            summary.recommended_actions.length > 0 && (
            <div class="rounded-xl bg-primary/5 border border-primary/20 p-4">
              <p class="text-xs font-bold uppercase tracking-widest text-primary mb-3">
                Recommended Actions
              </p>
              <ul class="space-y-2">
                {summary.recommended_actions.map((action) => (
                  <li
                    key={action}
                    class="flex items-start gap-2 text-sm text-foreground/80"
                  >
                    <span class="text-primary mt-0.5">→</span>
                    {action}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {summary.sources && summary.sources.length > 0 && (
            <div class="rounded-xl bg-foreground/5 p-4">
              <p class="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">
                Data Sources
              </p>
              <div class="flex flex-wrap gap-2">
                {summary.sources.map((source) => (
                  <span
                    key={source}
                    class="text-[10px] font-mono bg-background/50 px-2 py-1 border border-border"
                  >
                    {source}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
