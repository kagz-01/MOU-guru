import { useState } from "preact/hooks";

type ReportFormat = "json" | "csv" | "md" | "txt" | "html" | "pdf";
type ReportType = "agreements" | "partners" | "expiring" | "risk";

interface ReportFile {
  filename: string;
  format: ReportFormat;
  generatedAt: Date | null;
  size: number;
  downloadPath: string;
}

interface Props {
  initialReports: ReportFile[];
}

const FORMATS: { value: ReportFormat; label: string; icon: string }[] = [
  {
    value: "pdf",
    label: "PDF",
    icon:
      "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  },
  {
    value: "csv",
    label: "CSV",
    icon: "M3 10h18M3 14h18M10 10v8M14 10v8M3 6l9-4 9 4",
  },
  { value: "json", label: "JSON", icon: "M4 6h16M4 12h16M4 18h7" },
  {
    value: "md",
    label: "Markdown",
    icon:
      "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
  },
  {
    value: "html",
    label: "HTML",
    icon: "M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4",
  },
  { value: "txt", label: "Text", icon: "M4 6h16M4 10h16M4 14h8" },
];

const REPORT_TYPES: { value: ReportType; label: string; desc: string }[] = [
  { value: "agreements", label: "Agreements", desc: "All MOUs & protocols" },
  { value: "partners", label: "Partners", desc: "Partner directory & stats" },
  {
    value: "expiring",
    label: "Expiring Soon",
    desc: "MOUs expiring in 90 days",
  },
  { value: "risk", label: "Risk Summary", desc: "High-risk & flagged items" },
];

const STATUS_OPTIONS = [
  "Draft",
  "Pending Signatures",
  "Active",
  "Finalized",
  "Expired",
  "Terminated",
];

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ReportGeneratorIsland({ initialReports }: Props) {
  const [format, setFormat] = useState<ReportFormat>("pdf");
  const [reportType, setReportType] = useState<ReportType>("agreements");
  const [status, setStatus] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<
    { path: string; filename: string; format: string } | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [reports, setReports] = useState<ReportFile[]>(initialReports);
  const [deletingFile, setDeletingFile] = useState<string | null>(null);

  const generateReport = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const params = new URLSearchParams({ format, reportType });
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
      // Add to local list
      setReports((prev) =>
        [{
          filename: data.filename,
          format: format,
          generatedAt: new Date(),
          size: 0,
          downloadPath: data.path,
        }, ...prev].slice(0, 10)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const deleteReport = async (filename: string) => {
    setDeletingFile(filename);
    try {
      const res = await fetch(
        `/api/reports/delete?filename=${encodeURIComponent(filename)}`,
        { method: "DELETE" },
      );
      if (res.ok) {
        setReports((prev) => prev.filter((r) => r.filename !== filename));
      }
    } catch {
      /* silent */
    } finally {
      setDeletingFile(null);
    }
  };

  return (
    <div class="space-y-8">
      {/* Generator Panel */}
      <div class="bg-background/40 backdrop-blur-2xl rounded-[2.5rem] border border-border/30 overflow-hidden shadow-2xl relative">
        <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-50 pointer-events-none" />
        <div class="relative z-10 p-8 border-b border-border/20">
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest mb-3">
            <svg
              class="w-3 h-3"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.5"
                d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            Report Generator
          </div>
          <h2 class="text-2xl font-serif font-black text-foreground">
            Generate Export
          </h2>
          <p class="text-sm text-muted-foreground mt-1">
            Choose a report type, format and optional filters then export.
          </p>
        </div>

        <div class="relative z-10 p-8 space-y-8">
          {/* Report Type */}
          <div>
            <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3 pl-1">
              Report Type
            </p>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-2">
              {REPORT_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setReportType(t.value)}
                  class={`p-4 rounded-[1.5rem] border text-left transition-all duration-300 ${
                    reportType === t.value
                      ? "bg-primary/10 border-primary/40 text-foreground shadow-lg shadow-primary/5"
                      : "bg-background/30 border-border/30 text-muted-foreground hover:border-border hover:text-foreground hover:bg-background/50"
                  }`}
                >
                  <p
                    class={`text-xs font-black uppercase tracking-wider ${
                      reportType === t.value ? "text-primary" : ""
                    }`}
                  >
                    {t.label}
                  </p>
                  <p class="text-[10px] mt-0.5 leading-tight">{t.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Format Pills */}
          <div>
            <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3 pl-1">
              Output Format
            </p>
            <div class="flex flex-wrap gap-2">
              {FORMATS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setFormat(f.value)}
                  class={`flex items-center justify-center gap-1.5 px-5 py-3 rounded-[1.5rem] border text-xs font-black uppercase tracking-wider transition-all duration-300 flex-1 md:flex-none ${
                    format === f.value
                      ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20"
                      : "bg-background/30 border-border/30 text-muted-foreground hover:border-border hover:text-foreground hover:bg-background/50"
                  }`}
                >
                  <svg
                    class="w-3 h-3"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d={f.icon}
                    />
                  </svg>
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Filters */}
          <div>
            <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3 pl-1">
              Filters <span class="text-muted-foreground/50">(optional)</span>
            </p>
            <div class="grid gap-3 md:grid-cols-3">
              <div class="relative">
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus((e.target as HTMLSelectElement).value)}
                  class="w-full px-4 py-3 rounded-full bg-background/40 border border-border/30 text-foreground text-sm font-bold focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 appearance-none shadow-inner transition-all"
                >
                  <option value="">All Statuses</option>
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <div class="pointer-events-none absolute inset-y-0 right-4 flex items-center text-muted-foreground">
                  <svg
                    class="w-3.5 h-3.5"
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
              <input
                type="date"
                value={startDate}
                onChange={(e) =>
                  setStartDate((e.target as HTMLInputElement).value)}
                class="px-4 py-3 rounded-full bg-background/40 border border-border/30 text-foreground text-sm font-bold focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 shadow-inner transition-all"
                title="Start date from"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) =>
                  setEndDate((e.target as HTMLInputElement).value)}
                class="px-4 py-3 rounded-full bg-background/40 border border-border/30 text-foreground text-sm font-bold focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 shadow-inner transition-all"
                title="End date to"
              />
            </div>
          </div>

          {error && (
            <div class="flex items-center gap-3 bg-red-500/10 border border-red-500/30 text-red-400 px-5 py-4 rounded-2xl text-sm font-bold">
              <svg
                class="w-4 h-4 flex-shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              {error}
            </div>
          )}

          {result && (
            <div class="flex items-center justify-between gap-4 bg-emerald-500/10 border border-emerald-500/30 p-5 rounded-2xl">
              <div>
                <p class="text-sm font-black text-emerald-400">Report ready</p>
                <p class="text-xs text-muted-foreground mt-0.5">
                  {result.filename}
                </p>
              </div>
              <a
                href={result.path}
                target="_blank"
                rel="noreferrer noopener"
                class="flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm font-black hover:bg-emerald-500/20 transition-colors"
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
          )}

          <button
            type="button"
            onClick={generateReport}
            disabled={loading}
            class="w-full py-4 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-black text-sm uppercase tracking-wider shadow-lg shadow-primary/20 transition-all hover:shadow-xl hover:shadow-primary/30 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading
              ? (
                <>
                  <svg
                    class="w-4 h-4 animate-spin"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                  </svg>
                  Generating Report...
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
                      d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  Generate{" "}
                  {REPORT_TYPES.find((t) => t.value === reportType)?.label}{" "}
                  Report ({format.toUpperCase()})
                </>
              )}
          </button>
        </div>
      </div>

      {/* Report History */}
      <div class="backdrop-blur-xl rounded-[2rem] border border-border/30 overflow-hidden shadow-xl">
        <div class="p-6 border-b border-border/20 flex items-center justify-between">
          <div>
            <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
              Export History
            </p>
            <h2 class="text-xl font-serif font-black text-foreground">
              Recent Reports
            </h2>
          </div>
          <span class="text-xs font-bold text-muted-foreground">
            {reports.length} file{reports.length !== 1 ? "s" : ""}
          </span>
        </div>

        {reports.length === 0
          ? (
            <div class="p-12 text-center">
              <div class="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
                <svg
                  class="w-6 h-6 text-muted-foreground"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="1.5"
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <p class="text-sm text-muted-foreground font-bold">
                No reports generated yet.
              </p>
              <p class="text-xs text-muted-foreground mt-1">
                Generate a report above to see it listed here.
              </p>
            </div>
          )
          : (
            <div class="divide-y divide-border/20">
              {reports.map((report) => (
                <div
                  key={report.filename}
                  class="flex items-center gap-4 p-5 hover:bg-foreground/[0.02] transition-colors"
                >
                  <div class="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
                    <span class="text-[9px] font-black text-primary uppercase">
                      {report.format}
                    </span>
                  </div>

                  <div class="flex-1 min-w-0">
                    <p class="text-sm font-bold text-foreground truncate">
                      {report.filename}
                    </p>
                    <p class="text-xs text-muted-foreground mt-0.5">
                      {report.generatedAt
                        ? new Date(report.generatedAt).toLocaleString()
                        : "Unknown time"}
                      {report.size > 0 && ` · ${formatBytes(report.size)}`}
                    </p>
                  </div>

                  <div class="flex items-center gap-2 flex-shrink-0">
                    {report.format === "html" && (
                      <a
                        href={report.downloadPath}
                        target="_blank"
                        rel="noreferrer noopener"
                        class="px-3 py-1.5 rounded-full border border-border/30 text-xs font-bold text-muted-foreground hover:text-foreground hover:border-border transition-colors"
                        title="Preview"
                      >
                        Preview
                      </a>
                    )}
                    <a
                      href={report.downloadPath}
                      target="_blank"
                      rel="noreferrer noopener"
                      class="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold hover:bg-primary/20 transition-colors"
                    >
                      <svg
                        class="w-3 h-3"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2.5"
                          d="M12 10v6m0 0l-3-3m3 3l3-3"
                        />
                      </svg>
                      Download
                    </a>
                    <button
                      type="button"
                      onClick={() => deleteReport(report.filename)}
                      disabled={deletingFile === report.filename}
                      class="w-8 h-8 rounded-full border border-border/30 flex items-center justify-center text-muted-foreground hover:text-rose-400 hover:border-rose-500/30 transition-colors disabled:opacity-40"
                      title="Delete report"
                    >
                      {deletingFile === report.filename
                        ? (
                          <svg
                            class="w-3 h-3 animate-spin"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2"
                          >
                            <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                          </svg>
                        )
                        : (
                          <svg
                            class="w-3 h-3"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              stroke-width="2"
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
      </div>
    </div>
  );
}
