// utils/reports.ts
import { getAllMOUs, type MOU } from "../database/models/mou.ts";
import { getTenantStats } from "../database/models/engine_views.ts";
import { execute, queryObject } from "../database/connection.ts";

export const REPORTS_DIR = "reports";
export type ReportFormat = "json" | "csv" | "md" | "txt" | "html" | "pdf";
export const REPORT_FORMATS: ReportFormat[] = [
  "json",
  "csv",
  "md",
  "txt",
  "html",
  "pdf",
];

export interface ReportFilters {
  status?: string;
  startDate?: string;
  endDate?: string;
  department?: string;
}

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

async function getFilteredMOUs(
  tenantId: string,
  filters: ReportFilters,
): Promise<MOU[]> {
  const conditions = ["m.tenant_id = $1"];
  const params: unknown[] = [tenantId];
  let idx = 2;

  if (filters.status) {
    conditions.push(`m.status = $${idx++}`);
    params.push(filters.status);
  }
  if (filters.startDate) {
    conditions.push(`m.start_date >= $${idx++}`);
    params.push(filters.startDate);
  }
  if (filters.endDate) {
    conditions.push(`m.end_date <= $${idx++}`);
    params.push(filters.endDate);
  }
  if (filters.department) {
    conditions.push(`m.department = $${idx++}`);
    params.push(filters.department);
  }

  const result = await queryObject<MOU>(
    `SELECT * FROM mous m WHERE ${
      conditions.join(" AND ")
    } ORDER BY m.created_at DESC`,
    params,
  );
  return result;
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

async function renderPdfReport(
  mous: MOU[],
  stats: Record<string, unknown> | null,
): Promise<Uint8Array> {
  const { PDFDocument, rgb, StandardFonts } = await import(
    "https://esm.sh/pdf-lib@1.17.1"
  );

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdf.embedFont(StandardFonts.HelveticaBold);

  const page = pdf.addPage([612, 792]);
  const { width } = page.getSize();
  const margin = 50;
  let y = 742;

  // Title
  page.drawText("MOU Report", {
    x: margin,
    y,
    size: 24,
    font: boldFont,
    color: rgb(0.047, 0.616, 0.467),
  });
  y -= 30;

  page.drawText(`Generated: ${new Date().toLocaleDateString()}`, {
    x: margin,
    y,
    size: 10,
    font,
    color: rgb(0.45, 0.45, 0.45),
  });
  y -= 40;

  // Stats summary
  if (stats) {
    page.drawText("Tenant Summary", {
      x: margin,
      y,
      size: 14,
      font: boldFont,
      color: rgb(0, 0, 0),
    });
    y -= 20;

    for (const [key, value] of Object.entries(stats)) {
      if (y < margin) {
        y = 742;
        pdf.addPage([612, 792]);
      }
      page.drawText(`${key}: ${formatValue(value)}`, {
        x: margin,
        y,
        size: 9,
        font,
        color: rgb(0.2, 0.2, 0.2),
      });
      y -= 14;
    }
    y -= 20;
  }

  // Table header
  const headers = ["Reference", "Title", "Status", "Start", "End"];
  const colWidths = [80, 200, 60, 80, 80];
  let x = margin;

  page.drawRectangle({
    x: margin - 5,
    y: y - 5,
    width: width - margin * 2 + 10,
    height: 20,
    color: rgb(0.95, 0.95, 0.95),
  });

  for (let i = 0; i < headers.length; i++) {
    page.drawText(headers[i], {
      x,
      y,
      size: 9,
      font: boldFont,
      color: rgb(0, 0, 0),
    });
    x += colWidths[i];
  }
  y -= 20;

  // Table rows
  for (const mou of mous) {
    if (y < margin + 20) {
      y = 742;
      pdf.addPage([612, 792]);
    }

    x = margin;
    const rowData = [
      formatValue(mou.reference_no),
      (formatValue(mou.title)).slice(0, 35),
      formatValue(mou.status),
      formatValue(mou.start_date),
      formatValue(mou.end_date),
    ];

    for (let i = 0; i < rowData.length; i++) {
      page.drawText(rowData[i], {
        x,
        y,
        size: 8,
        font,
        color: rgb(0.2, 0.2, 0.2),
      });
      x += colWidths[i];
    }
    y -= 16;
  }

  return pdf.save();
}

export async function saveMOUReport(
  opts: {
    format?: ReportFormat;
    tenantId: string;
    path?: string;
    filters?: ReportFilters;
  },
) {
  const format: ReportFormat = (opts.format ?? "json") as ReportFormat;
  if (!REPORT_FORMATS.includes(format)) {
    throw new Error(`Unsupported report format: ${format}`);
  }

  const dir = await ensureReportsDir(
    opts.path ?? tenantReportsDir(opts.tenantId),
  );

  const mous = opts.filters
    ? await getFilteredMOUs(opts.tenantId, opts.filters)
    : await getAllMOUs(opts.tenantId);
  const stats = await getTenantStats(opts.tenantId);
  const ts = timestampForFilename(new Date());

  if (format === "pdf") {
    const pdfBytes = await renderPdfReport(mous, stats ? { ...stats } : null);
    const filename = `mou-report-${ts}.pdf`;
    const fullpath = `${dir}/${filename}`;
    await Deno.writeFile(fullpath, pdfBytes);
    return { fullpath, filename, format };
  }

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
