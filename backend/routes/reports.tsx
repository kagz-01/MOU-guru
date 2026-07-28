import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../components/AppLayout.tsx";
import ReportGeneratorIsland from "../islands/ReportGeneratorIsland.tsx";
import {
  getTenantReports,
  type TenantReportFile,
} from "../../utils/reports.ts";

type ReportsData = {
  reports: TenantReportFile[];
};

export const handler: Handlers<ReportsData> = {
  async GET(_req, ctx) {
    const user = ctx.state.user as {
      id: string;
      name: string;
      role: string;
      tenant_id: string;
    } | undefined;

    if (!user?.tenant_id) {
      return new Response("", {
        status: 303,
        headers: { Location: "/login" },
      });
    }

    const reports = await getTenantReports(user.tenant_id, 10);
    return ctx.render({ reports });
  },
};

export default function ReportsPage({ data, state }: PageProps<ReportsData>) {
  const user = state.user as { name: string; role: string } | undefined;
  const { reports } = data;

  return (
    <AppLayout user={user} active="reports">
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8">
        <div class="mb-10 space-y-4">
          <p class="text-sm uppercase tracking-[0.35em] text-primary font-bold">
            Reports Center
          </p>
          <h1 class="text-4xl font-serif font-black tracking-tight">
            Generate and download tenant reports
          </h1>
          <p class="max-w-3xl text-lg text-muted-foreground leading-relaxed">
            Export a full operational snapshot for your tenant in multiple
            formats. Use the generated download link to share or archive the
            report.
          </p>
        </div>

        <div class="space-y-8">
          <ReportGeneratorIsland />

          <section class="rounded-[2rem] border border-border/50 bg-foreground/5 p-8 shadow-sm">
            <div class="flex items-center justify-between gap-4 mb-6">
              <div>
                <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground">
                  Recent exports
                </p>
                <h2 class="text-2xl font-semibold text-foreground mt-2">
                  Latest generated reports
                </h2>
              </div>
            </div>

            {reports.length === 0
              ? (
                <p class="text-sm text-muted-foreground">
                  No reports have been generated for this tenant yet. Generate a
                  report to see it listed here.
                </p>
              )
              : (
                <div class="space-y-4">
                  {reports.map((report) => (
                    <div
                      key={report.filename}
                      class="rounded-3xl border border-border/50 bg-background/80 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                    >
                      <div>
                        <p class="text-sm font-semibold text-foreground">
                          {report.filename}
                        </p>
                        <p class="text-xs text-muted-foreground mt-1">
                          {report.format.toUpperCase()} · {report.generatedAt
                            ? new Date(report.generatedAt).toLocaleString()
                            : "Unknown time"}
                        </p>
                      </div>
                      <div class="flex flex-wrap items-center gap-3">
                        <span class="rounded-full bg-primary/10 px-3 py-1 text-[10px] uppercase tracking-[0.35em] text-primary">
                          {report.format.toUpperCase()}
                        </span>
                        <a
                          href={report.downloadPath}
                          class="rounded-full border border-accent/30 bg-accent/10 px-4 py-2 text-sm font-semibold text-accent transition hover:bg-accent/20"
                          target="_blank"
                          rel="noreferrer noopener"
                        >
                          Download
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
          </section>
        </div>
      </div>
    </AppLayout>
  );
}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
