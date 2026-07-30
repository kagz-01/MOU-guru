import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../islands/AppLayout.tsx";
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
      return new Response("", { status: 303, headers: { Location: "/login" } });
    }

    const reports = await getTenantReports(user.tenant_id, 20);
    return ctx.render({ reports });
  },
};

export default function ReportsPage({ data, state }: PageProps<ReportsData>) {
  const user = state.user as { name: string; role: string } | undefined;
  const { reports } = data;

  return (
    <AppLayout user={user} active="reports">
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8 relative">
        {/* Ambient orbs */}
        <div class="fixed top-0 right-1/3 w-[450px] h-[450px] bg-accent/5 rounded-full blur-[120px] pointer-events-none" />
        <div class="fixed bottom-0 left-1/4 w-[350px] h-[350px] bg-primary/5 rounded-full blur-[100px] pointer-events-none" />

        <div class="relative z-10 max-w-5xl mx-auto">
          <header class="mb-10">
            <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent/10 border border-accent/20 text-accent text-[10px] font-black uppercase tracking-widest mb-4">
              <div class="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
              Reports Center
            </div>
            <h1 class="text-2xl sm:text-3xl md:text-4xl font-serif font-black tracking-tight text-foreground">
              Generate & Export
            </h1>
            <p class="text-muted-foreground mt-2 text-base leading-relaxed max-w-2xl">
              Export operational snapshots for your tenant. Choose agreement,
              partner, expiry, or risk reports in multiple formats.
            </p>
          </header>

          <ReportGeneratorIsland initialReports={reports} />
        </div>
      </div>
    </AppLayout>
  );
}
