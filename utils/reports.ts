// utils/reports.ts
import { getAllMOUs, type MOU } from "../database/models/mou.ts";
import { getTenantStats } from "../database/models/engine_views.ts";

export const REPORTS_DIR = "reports";
export type ReportFormat = "json" | "csv" | "md" | "txt" | "html";
export const REPORT_FORMATS: ReportFormat[] = [
  "json",
  "csv",
  "md",
  "txt",
  "html",
];

export async function ensureReportsDir(path = REPORTS_DIR) {
  try {
    await Deno.mkdir(path, { recursive: true });
  } catch (_) {
    // ignore if exists
  }
  return path;
}

export function tenantReportsDir(tenantId: string) {
  return `${REPORTS_DIR}/${tenantId}`;
}

export function reportDownloadPath(tenantId: string, filename: string) {
  return `/reports/${encodeURIComponent(tenantId)}/${
    encodeURIComponent(filename)
  }`;
}

export function timestampForFilename(d = new Date()) {
  // use ISO-like timestamp with timezone (Z for UTC)
  return d.toISOString().replace(/:/g, "-");
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatValue(value: unknown) {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function renderSummaryHeader(
  format: ReportFormat,
  stats: Record<string, unknown>,
) {
  if (format === "csv") {
    const lines = ["__summary"];
    for (const [key, value] of Object.entries(stats)) {
      lines.push(`${key},${JSON.stringify(formatValue(value))}`);
    }
    lines.push("");
    return lines.join("\n");
  }

  if (format === "md") {
    return [
      "## Tenant Summary",
      ...Object.entries(stats).map((entry) =>
        `- **${escapeHtml(entry[0])}**: ${escapeHtml(formatValue(entry[1]))}`
      ),
      "",
    ].join("\n");
  }

  if (format === "html") {
    return `
      <section class="report-summary">
        <h2>Tenant Summary</h2>
        <ul>
          ${
      Object.entries(stats).map((entry) =>
        `<li><strong>${escapeHtml(entry[0])}:</strong> ${
          escapeHtml(formatValue(entry[1]))
        }</li>`
      ).join("\n")
    }
        </ul>
      </section>
    `;
  }

  return [
    "Tenant Summary:",
    ...Object.entries(stats).map((entry) =>
      `${entry[0]}: ${formatValue(entry[1])}`
    ),
    "",
  ].join("\n");
}

function renderReport(
  format: ReportFormat,
  mous: MOU[],
  stats: Record<string, unknown> | null,
) {
  if (format === "json") {
    return JSON.stringify({ stats, mous }, null, 2);
  }

  const summaryHeader = stats ? renderSummaryHeader(format, stats) : "";

  if (format === "csv") {
    const headers = [
      "mou_id",
      "reference_no",
      "title",
      "start_date",
      "end_date",
      "status",
      "created_at",
    ];
    const rows = mous.map((m) =>
      headers.map((h) =>
        JSON.stringify(formatValue((m as Record<string, unknown>)[h]))
      ).join(",")
    );
    return [summaryHeader, headers.join(","), ...rows].filter(Boolean).join(
      "\n",
    );
  }

  if (format === "md") {
    return [
      summaryHeader,
      ...mous.map((m, index) => {
        return [
          `## MOU ${index + 1}: ${escapeHtml(formatValue(m.title))}`,
          `- Reference: ${escapeHtml(formatValue(m.reference_no))}`,
          `- Status: ${escapeHtml(formatValue(m.status))}`,
          `- Start date: ${escapeHtml(formatValue(m.start_date))}`,
          `- End date: ${escapeHtml(formatValue(m.end_date))}`,
          `- Created at: ${escapeHtml(formatValue(m.created_at))}`,
          `- Summary: ${escapeHtml(formatValue(m.description ?? ""))}`,
          "",
        ].join("\n");
      }),
    ].filter(Boolean).join("\n");
  }

  if (format === "html") {
    const rows = mous.map((m) => {
      return [
        "<tr>",
        `  <td>${escapeHtml(formatValue(m.mou_id))}</td>`,
        `  <td>${escapeHtml(formatValue(m.reference_no))}</td>`,
        `  <td>${escapeHtml(formatValue(m.title))}</td>`,
        `  <td>${escapeHtml(formatValue(m.start_date))}</td>`,
        `  <td>${escapeHtml(formatValue(m.end_date))}</td>`,
        `  <td>${escapeHtml(formatValue(m.status))}</td>`,
        `  <td>${escapeHtml(formatValue(m.created_at))}</td>`,
        "</tr>",
      ].join("\n");
    }).join("\n");

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>MOU Report</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 2rem; background: #0f172a; color: #e2e8f0; }
    table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
    th, td { border: 1px solid rgba(255,255,255,0.12); padding: 0.75rem; text-align: left; }
    th { background: rgba(255,255,255,0.06); }
    tr:nth-child(even) { background: rgba(255,255,255,0.04); }
    .report-summary { margin-top: 1rem; padding: 1rem; background: rgba(255,255,255,0.05); border-radius: 1rem; }
    .report-summary h2 { margin-bottom: 0.75rem; }
    .report-summary ul { list-style: none; padding: 0; margin: 0; }
    .report-summary li { margin-bottom: 0.4rem; }
  </style>
</head>
<body>
  <h1>MOU Report</h1>
  <p>Generated on ${escapeHtml(timestampForFilename(new Date()))}</p>
  ${summaryHeader}
  <table>
    <thead>
      <tr>
        <th>MOU ID</th>
        <th>Reference</th>
        <th>Title</th>
        <th>Start</th>
        <th>End</th>
        <th>Status</th>
        <th>Created</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
</body>
</html>`;
  }

  // plain text
  const body = mous.map((m, index) => {
    return [
      `MOU ${index + 1}: ${formatValue(m.title)}`,
      `Reference: ${formatValue(m.reference_no)}`,
      `Status: ${formatValue(m.status)}`,
      `Start date: ${formatValue(m.start_date)}`,
      `End date: ${formatValue(m.end_date)}`,
      `Created at: ${formatValue(m.created_at)}`,
      `Summary: ${formatValue(m.description ?? "")}`,
      "------------------------------------------------------------",
    ].join("\n");
  }).join("\n\n");

  return [summaryHeader, body].filter(Boolean).join("\n\n");
}

export async function saveMOUReport(
  opts: { format?: ReportFormat; tenantId: string; path?: string },
) {
  const format: ReportFormat = (opts.format ?? "json") as ReportFormat;
  if (!REPORT_FORMATS.includes(format)) {
    throw new Error(`Unsupported report format: ${format}`);
  }

  const dir = await ensureReportsDir(
    opts.path ?? tenantReportsDir(opts.tenantId),
  );
  const mous = await getAllMOUs(opts.tenantId);
  const stats = await getTenantStats(opts.tenantId);
  const ts = timestampForFilename(new Date());
  const filename = `mou-report-${ts}.${format}`;
  const fullpath = `${dir}/${filename}`;

  const content = renderReport(format, mous, stats ? { ...stats } : null);
  await Deno.writeTextFile(fullpath, content);

  return { fullpath, filename, format };
}

export type TenantReportFile = {
  filename: string;
  format: ReportFormat;
  generatedAt: Date | null;
  size: number;
  downloadPath: string;
};

export async function getTenantReports(
  tenantId: string,
  limit = 10,
): Promise<TenantReportFile[]> {
  const dir = tenantReportsDir(tenantId);
  const reports: TenantReportFile[] = [];

  try {
    for await (const entry of Deno.readDir(dir)) {
      if (!entry.isFile) continue;
      const filename = entry.name;
      const filePath = `${dir}/${filename}`;
      const stat = await Deno.stat(filePath);
      const format = filename.split(".").pop()?.toLowerCase() as ReportFormat;
      reports.push({
        filename,
        format: REPORT_FORMATS.includes(format) ? format : "json",
        generatedAt: stat.mtime ?? null,
        size: stat.size,
        downloadPath: reportDownloadPath(tenantId, filename),
      });
    }
  } catch (_) {
    // Directory may not exist yet; return empty list.
  }

  return reports
    .sort((a, b) =>
      (b.generatedAt?.getTime() ?? 0) - (a.generatedAt?.getTime() ?? 0)
    )
    .slice(0, limit);
}
