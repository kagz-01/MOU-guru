import { useState } from "preact/hooks";

type ReportFormat = "json" | "csv" | "md" | "txt" | "html" | "pdf";

const FORMATS: { value: ReportFormat; label: string }[] = [
  { value: "pdf", label: "PDF" },
  { value: "csv", label: "CSV" },
  { value: "json", label: "JSON" },
  { value: "md", label: "Markdown" },
  { value: "html", label: "HTML" },
  { value: "txt", label: "Plain Text" },
];

const STATUS_OPTIONS = [
  "Draft",
  "Pending Signatures",
  "Active",
  "Finalized",
  "Expired",
  "Terminated",
];

export default function ReportGeneratorIsland() {
  const [format, setFormat] = useState<ReportFormat>("pdf");
  const [status, setStatus] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<
    { path: string; filename: string; format: string; filtered: boolean } | null
  >(null);
  const [error, setError] = useState<string | null>(null);

  const generateReport = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const params = new URLSearchParams({ format });
      if (status) params.set("status", status);
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);

      const response = await fetch(
        `/api/reports/generate?${params.toString()}`,
        { method: "POST" },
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

  const hasFilters = status || startDate || endDate;

  return (
    <div class="rounded-[2rem] border border-border/50 bg-foreground/5 p-6 shadow-sm">
      <div class="flex flex-col gap-5">
        <div>
          <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground">
            Report exports
          </p>
          <h2 class="text-xl font-semibold text-foreground mt-2">
            Generate downloadable agreement report
          </h2>
        </div>

        {/* Filters */}
        <div class="grid gap-4 md:grid-cols-3 p-4 bg-foreground/10 rounded-xl border border-border/10">
          <div>
            <label class="block text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1.5">
              Status Filter
            </label>
            <select
              value={status}
              onChange={(e) => setStatus((e.target as HTMLSelectElement).value)}
              class="w-full rounded-xl border border-border/50 bg-background/80 px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary"
            >
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}
              </option>)}
            </select>
          </div>
          <div>
            <label class="block text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1.5">
              Start Date From
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) =>
                setStartDate((e.target as HTMLInputElement).value)}
              class="w-full rounded-xl border border-border/50 bg-background/80 px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary"
            />
          </div>
          <div>
            <label class="block text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1.5">
              End Date To
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate((e.target as HTMLInputElement).value)}
              class="w-full rounded-xl border border-border/50 bg-background/80 px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary"
            />
          </div>
        </div>

        {/* Format + Generate */}
        <div class="grid gap-3 md:grid-cols-[1fr_auto] items-end">
          <label class="block text-sm text-muted-foreground">
            Output Format
            <select
              value={format}
              onChange={(e) => setFormat(e.currentTarget.value as ReportFormat)}
              class="mt-2 w-full rounded-xl border border-border/50 bg-background/80 px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
            >
              {FORMATS.map((opt) => (
                <option value={opt.value} key={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={generateReport}
            class="inline-flex items-center justify-center rounded-xl bg-primary px-6 py-3 text-sm font-semibold uppercase tracking-[0.28em] text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
            disabled={loading}
          >
            {loading
              ? "Generating..."
              : hasFilters
              ? "Generate Filtered Report"
              : "Generate Report"}
          </button>
        </div>

        {error && (
          <div class="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </div>
        )}

        {result && (
          <div class="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-foreground">
            <div class="flex items-center justify-between">
              <div>
                <p class="font-semibold">Report ready</p>
                <p class="text-xs text-muted-foreground mt-1">
                  {result.format.toUpperCase()}
                  {result.filtered ? " (filtered)" : " (all agreements)"}
                </p>
              </div>
              <a
                href={result.path}
                class="inline-flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary transition hover:bg-primary/20"
                target="_blank"
                rel="noreferrer noopener"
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
                    d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                Download
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
