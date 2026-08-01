import { useEffect, useState } from "preact/hooks";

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

  // Preview State
  const [previewData, setPreviewData] = useState<
    { count: number; activeCount: number; summary: string } | null
  >(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);

  // Scheduling State
  const [isScheduled, setIsScheduled] = useState(false);
  const [frequency, setFrequency] = useState("weekly");
  const [recipients, setRecipients] = useState("");

  useEffect(() => {
    const fetchPreview = async () => {
      setIsLoadingPreview(true);
      try {
        const params = new URLSearchParams({ reportType });
        if (status) params.set("status", status);
        if (startDate) params.set("startDate", startDate);
        if (endDate) params.set("endDate", endDate);

        const res = await fetch(`/api/reports/preview?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          setPreviewData(data);
        }
      } catch (e) {
        console.error("Failed to fetch preview", e);
      } finally {
        setIsLoadingPreview(false);
      }
    };

    const debounceId = setTimeout(() => {
      fetchPreview();
    }, 400); // 400ms debounce

    return () => clearTimeout(debounceId);
  }, [reportType, status, startDate, endDate]);

  const generateReport = async () => {
    if (isScheduled) {
      if (!recipients) {
        setError("Please provide at least one recipient email for scheduling.");
        return;
      }
      // Mock Scheduling
      setLoading(true);
      await new Promise((r) => setTimeout(r, 1000));
      setResult({
        path: "#",
        filename: `Scheduled (${frequency}) to ${recipients}`,
        format: "mock",
      });
      setLoading(false);
      return;
    }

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
      {/* Split Pane Generator Layout */}
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Pane: Config */}
        <div class="lg:col-span-8 bg-background/40 backdrop-blur-2xl rounded-[2.5rem] border border-border/30 overflow-hidden shadow-2xl relative">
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
              Report Configuration
            </div>
            <h2 class="text-2xl font-serif font-black text-foreground">
              Define Your Export
            </h2>
            <p class="text-sm text-muted-foreground mt-1">
              Select the data scope, apply filters, and choose the output
              format.
            </p>
          </div>

          <div class="relative z-10 p-8 space-y-8">
            {/* Report Type */}
            <div>
              <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3 pl-1">
                Data Scope
              </p>
              <div class="grid grid-cols-2 md:grid-cols-2 gap-3">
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
                      class={`text-sm font-black tracking-wider ${
                        reportType === t.value ? "text-primary" : ""
                      }`}
                    >
                      {t.label}
                    </p>
                    <p class="text-[11px] mt-1 text-muted-foreground/80 leading-tight">
                      {t.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Filters */}
            <div>
              <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3 pl-1">
                Filters & Parameters
              </p>
              <div class="grid gap-4 md:grid-cols-3">
                <div class="relative">
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus((e.target as HTMLSelectElement).value)}
                    class="w-full px-5 py-3.5 rounded-[1.25rem] bg-background/60 border border-border/30 text-foreground text-sm font-bold focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 appearance-none shadow-sm transition-all"
                  >
                    <option value="">Any Status</option>
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <div class="pointer-events-none absolute inset-y-0 right-4 flex items-center text-muted-foreground">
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
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) =>
                    setStartDate((e.target as HTMLInputElement).value)}
                  class="px-5 py-3.5 rounded-[1.25rem] bg-background/60 border border-border/30 text-foreground text-sm font-bold focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 shadow-sm transition-all"
                  title="Start date from"
                />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) =>
                    setEndDate((e.target as HTMLInputElement).value)}
                  class="px-5 py-3.5 rounded-[1.25rem] bg-background/60 border border-border/30 text-foreground text-sm font-bold focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 shadow-sm transition-all"
                  title="End date to"
                />
              </div>
            </div>

            {/* Output Format */}
            <div>
              <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3 pl-1">
                Output Format
              </p>
              <div class="flex flex-wrap gap-3">
                {FORMATS.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setFormat(f.value)}
                    class={`flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-bold transition-all duration-300 ${
                      format === f.value
                        ? "bg-foreground text-background border-foreground shadow-lg shadow-foreground/20"
                        : "bg-background/30 border-border/30 text-muted-foreground hover:border-border hover:text-foreground hover:bg-background/50"
                    }`}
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
                        d={f.icon}
                      />
                    </svg>
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Pane: Actions & Previews */}
        <div class="lg:col-span-4 flex flex-col gap-8">
          {/* Live Snapshot */}
          <div class="bg-primary/5 border border-primary/20 rounded-[2.5rem] p-8 relative overflow-hidden flex flex-col h-full shadow-lg shadow-primary/5">
            <div class="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent pointer-events-none" />
            <div class="relative z-10 flex-1">
              <h3 class="text-sm font-black uppercase tracking-widest text-primary mb-6">
                Live Snapshot
              </h3>

              {isLoadingPreview
                ? (
                  <div class="flex flex-col items-center justify-center py-12 gap-4">
                    <div class="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                    <p class="text-xs font-bold text-muted-foreground uppercase tracking-widest animate-pulse">
                      Calculating...
                    </p>
                  </div>
                )
                : previewData
                ? (
                  <div class="space-y-6">
                    <div class="bg-background/60 rounded-[1.5rem] p-6 border border-primary/10 shadow-inner">
                      <p class="text-xs text-muted-foreground font-black uppercase tracking-widest mb-1">
                        Total Records
                      </p>
                      <p class="text-4xl font-serif font-black text-foreground">
                        {previewData.count}
                      </p>
                      <p class="text-sm text-muted-foreground mt-2">
                        {previewData.summary}
                      </p>
                    </div>

                    <div class="grid grid-cols-2 gap-3">
                      <div class="bg-background/40 rounded-[1rem] p-4 border border-border/20">
                        <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                          Active
                        </p>
                        <p class="text-xl font-bold text-emerald-400 mt-1">
                          {previewData.activeCount}
                        </p>
                      </div>
                      <div class="bg-background/40 rounded-[1rem] p-4 border border-border/20">
                        <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                          File Est.
                        </p>
                        <p class="text-xl font-bold text-foreground mt-1">
                          {formatBytes(
                            previewData.count * (format === "pdf"
                              ? 25000
                              : format === "json"
                              ? 2000
                              : 1000),
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                )
                : (
                  <div class="text-muted-foreground text-sm">
                    Update filters to see snapshot.
                  </div>
                )}
            </div>
          </div>

          {/* Action Card */}
          <div class="bg-background/40 backdrop-blur-xl border border-border/30 rounded-[2.5rem] p-8 shadow-2xl flex flex-col gap-6">
            {/* Automation Toggle */}
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm font-black text-foreground">
                  Automate Report
                </p>
                <p class="text-xs text-muted-foreground">
                  Send this export automatically
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsScheduled(!isScheduled)}
                class={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  isScheduled ? "bg-primary" : "bg-muted-foreground/30"
                }`}
              >
                <span
                  class={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    isScheduled ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            {isScheduled && (
              <div class="space-y-4 animate-fade-in border-t border-border/20 pt-4">
                <div class="space-y-1">
                  <label class="text-xs font-black uppercase tracking-widest text-muted-foreground">
                    Frequency
                  </label>
                  <select
                    value={frequency}
                    onChange={(e) =>
                      setFrequency((e.target as HTMLSelectElement).value)}
                    class="w-full px-4 py-2.5 rounded-xl bg-background border border-border/40 text-sm font-bold focus:outline-none focus:ring-1 focus:ring-primary/50"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly (Monday)</option>
                    <option value="monthly">Monthly (1st)</option>
                  </select>
                </div>
                <div class="space-y-1">
                  <label class="text-xs font-black uppercase tracking-widest text-muted-foreground">
                    Recipients
                  </label>
                  <input
                    type="email"
                    placeholder="email@example.com"
                    value={recipients}
                    onChange={(e) =>
                      setRecipients((e.target as HTMLInputElement).value)}
                    class="w-full px-4 py-2.5 rounded-xl bg-background border border-border/40 text-sm font-bold focus:outline-none focus:ring-1 focus:ring-primary/50"
                  />
                </div>
              </div>
            )}

            {error && (
              <div class="bg-rose-500/10 border border-rose-500/30 text-rose-400 p-3 rounded-xl text-xs font-bold flex items-start gap-2">
                <span>⚠</span>
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              onClick={generateReport}
              disabled={loading || (previewData?.count === 0 && !isScheduled)}
              class="w-full py-4 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-black text-sm uppercase tracking-wider shadow-lg shadow-primary/20 transition-all hover:shadow-xl hover:shadow-primary/30 disabled:opacity-50 flex items-center justify-center gap-2 mt-auto"
            >
              {loading
                ? (
                  <span class="animate-pulse">
                    {isScheduled ? "Scheduling..." : "Generating..."}
                  </span>
                )
                : isScheduled
                ? (
                  "Schedule Delivery"
                )
                : (
                  `Export ${FORMATS.find((f) => f.value === format)?.label}`
                )}
            </button>

            {result && !isScheduled && (
              <div class="flex items-center justify-between gap-3 bg-emerald-500/10 border border-emerald-500/30 p-3 rounded-2xl animate-fade-in mt-2">
                <div class="flex-1 min-w-0">
                  <p class="text-xs font-black text-emerald-400 truncate">
                    {result.filename}
                  </p>
                </div>
                <a
                  href={result.path}
                  target="_blank"
                  rel="noreferrer noopener"
                  class="px-3 py-1.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-black hover:bg-emerald-500/30 transition-colors flex-shrink-0"
                >
                  Download
                </a>
              </div>
            )}

            {result && isScheduled && (
              <div class="bg-emerald-500/10 border border-emerald-500/30 p-3 rounded-2xl animate-fade-in mt-2">
                <p class="text-xs font-black text-emerald-400 text-center">
                  Report delivery scheduled successfully.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Premium Report History Grid */}
      <div class="mt-12 space-y-4">
        <div class="flex items-end justify-between px-2">
          <div>
            <h2 class="text-2xl font-serif font-black text-foreground">
              Recent Exports
            </h2>
            <p class="text-sm text-muted-foreground mt-1">
              Access and download your previously generated reports.
            </p>
          </div>
        </div>

        <div class="bg-background/40 backdrop-blur-xl rounded-[2.5rem] border border-border/30 overflow-hidden shadow-xl">
          {reports.length === 0
            ? (
              <div class="p-16 text-center flex flex-col items-center justify-center border-t border-border/10">
                <div class="w-16 h-16 rounded-full bg-muted/30 flex items-center justify-center mb-4 text-3xl opacity-50">
                  🗂️
                </div>
                <p class="text-base text-muted-foreground font-black">
                  Your report vault is empty.
                </p>
                <p class="text-sm text-muted-foreground mt-2 max-w-sm">
                  Generate a report above and it will be stored here for future
                  access.
                </p>
              </div>
            )
            : (
              <div class="divide-y divide-border/10">
                <div class="grid grid-cols-12 gap-4 px-8 py-4 bg-muted/20 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  <div class="col-span-6 md:col-span-5">File</div>
                  <div class="col-span-3 hidden md:block">Generated</div>
                  <div class="col-span-3 hidden md:block text-right">Size</div>
                  <div class="col-span-6 md:col-span-1 text-right">Actions</div>
                </div>

                {reports.map((report) => (
                  <div
                    key={report.filename}
                    class="grid grid-cols-12 gap-4 px-8 py-5 items-center hover:bg-foreground/[0.02] transition-colors group"
                  >
                    <div class="col-span-8 md:col-span-5 flex items-center gap-4 min-w-0">
                      <div
                        class={`w-12 h-12 rounded-[1rem] flex flex-col items-center justify-center flex-shrink-0 shadow-sm border ${
                          report.format === "pdf"
                            ? "bg-rose-500/10 border-rose-500/20 text-rose-500"
                            : report.format === "csv"
                            ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500"
                            : report.format === "json"
                            ? "bg-amber-500/10 border-amber-500/20 text-amber-500"
                            : "bg-primary/10 border-primary/20 text-primary"
                        }`}
                      >
                        <span class="text-xs font-black uppercase">
                          {report.format}
                        </span>
                      </div>
                      <div class="min-w-0 flex-1">
                        <p class="text-sm font-bold text-foreground truncate group-hover:text-primary transition-colors">
                          {report.filename}
                        </p>
                      </div>
                    </div>

                    <div class="col-span-3 hidden md:block">
                      <p class="text-xs font-medium text-muted-foreground">
                        {report.generatedAt
                          ? new Date(report.generatedAt).toLocaleString(
                            undefined,
                            {
                              month: "short",
                              day: "numeric",
                              hour: "numeric",
                              minute: "2-digit",
                            },
                          )
                          : "Unknown time"}
                      </p>
                    </div>

                    <div class="col-span-3 hidden md:block text-right">
                      <p class="text-xs font-medium text-muted-foreground">
                        {report.size > 0 ? formatBytes(report.size) : "--"}
                      </p>
                    </div>

                    <div class="col-span-4 md:col-span-1 flex items-center justify-end gap-2">
                      <a
                        href={report.downloadPath}
                        target="_blank"
                        rel="noreferrer noopener"
                        class="w-10 h-10 flex items-center justify-center rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                        title="Download"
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
                            stroke-width="2.5"
                            d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                          />
                        </svg>
                      </a>
                      <button
                        type="button"
                        onClick={() => deleteReport(report.filename)}
                        disabled={deletingFile === report.filename}
                        class="w-10 h-10 flex items-center justify-center rounded-full text-muted-foreground hover:bg-rose-500/10 hover:text-rose-500 transition-colors disabled:opacity-40"
                        title="Delete"
                      >
                        {deletingFile === report.filename
                          ? (
                            <div class="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                          )
                          : (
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
    </div>
  );
}
