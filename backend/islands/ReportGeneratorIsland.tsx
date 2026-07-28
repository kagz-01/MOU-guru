import { useState } from "preact/hooks";

type ReportFormat = "json" | "csv" | "md" | "txt" | "html";

const FORMATS: ReportFormat[] = ["json", "csv", "md", "txt", "html"];

export default function ReportGeneratorIsland() {
  const [format, setFormat] = useState<ReportFormat>("json");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<
    { path: string; filename: string; format: string } | null
  >(null);
  const [error, setError] = useState<string | null>(null);

  const generateReport = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const response = await fetch(
        `/api/reports/generate?format=${encodeURIComponent(format)}`,
        {
          method: "POST",
        },
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Failed to generate report");
      }
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div class="rounded-[2rem] border border-border/50 bg-foreground/5 p-6 shadow-sm">
      <div class="flex flex-col gap-4">
        <div class="flex items-center justify-between gap-4">
          <div>
            <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground">
              Report exports
            </p>
            <h2 class="text-xl font-semibold text-foreground mt-2">
              Generate downloadable MOU report
            </h2>
          </div>
        </div>

        <div class="grid gap-3 md:grid-cols-[1fr_auto] items-center">
          <label class="block text-sm text-muted-foreground">
            Select format
            <select
              value={format}
              onChange={(event) =>
                setFormat(event.currentTarget.value as ReportFormat)}
              class="mt-2 w-full rounded-3xl border border-border/50 bg-background/80 px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
            >
              {FORMATS.map((option) => (
                <option value={option} key={option}>
                  {option.toUpperCase()}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={generateReport}
            class="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold uppercase tracking-[0.28em] text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
            disabled={loading}
          >
            {loading ? "Generating..." : "Generate report"}
          </button>
        </div>

        {error && (
          <div class="rounded-3xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        {result && (
          <div class="rounded-3xl border border-accent/20 bg-accent/5 p-4 text-sm text-foreground">
            <p class="font-semibold">Report ready:</p>
            <p class="mt-2 text-sm text-muted-foreground">
              Format: {result.format.toUpperCase()}
            </p>
            <a
              href={result.path}
              class="mt-3 inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-4 py-2 text-sm font-semibold text-accent transition hover:bg-accent/20"
              target="_blank"
              rel="noreferrer noopener"
            >
              Download report
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
