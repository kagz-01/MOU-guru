import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../islands/AppLayout.tsx";
import MouTableIsland from "../../islands/MouTableIsland.tsx";
import SummaryCardsIsland from "../../islands/SummaryCardsIsland.tsx";
import {
  getAccessibleMOUsForTenant,
  MOU,
} from "../../../database/models/mou.ts";
import {
  getAllTemplates,
  TemplateRow,
} from "../../../database/models/template.ts";
import { queryObject } from "../../../database/connection.ts";

type MOUStats = {
  mou_id: string;
  total_obligations: number;
  completed_obligations: number;
  reminder_count: number;
};

type AgreementsData = {
  mous: MOU[];
  mouStats: Record<string, MOUStats>;
  templates?: TemplateRow[];
};

export const handler: Handlers<AgreementsData> = {
  async GET(_req, ctx) {
    // @ts-ignore: Deno Fresh ctx.state typing does not expose custom fields
    const user = ctx.state.user as {
      id: string;
      role: string;
      tenant_id: string;
    } | undefined;

    if (!user || !user.tenant_id) {
      return new Response("", {
        status: 303,
        headers: { Location: "/login" },
      });
    }

    const mous = await getAccessibleMOUsForTenant(user.tenant_id);
    const templates = await getAllTemplates();

    let mouStats: Record<string, MOUStats> = {};
    if (mous.length > 0) {
      const mouIds = mous.map((m) => m.mou_id);
      const statsRes = await queryObject<MOUStats>(
        `SELECT
           m.mou_id,
           COUNT(DISTINCT o.obligation_id)::int AS total_obligations,
           COUNT(DISTINCT CASE WHEN o.status = 'Completed' THEN o.obligation_id END)::int AS completed_obligations,
           COUNT(DISTINCT r.reminder_id)::int AS reminder_count
         FROM mous m
         LEFT JOIN obligations o ON o.mou_id = m.mou_id
         LEFT JOIN reminders r ON r.mou_id = m.mou_id AND r.status = 'Scheduled'
         WHERE m.mou_id = ANY($1::uuid[])
         GROUP BY m.mou_id`,
        [mouIds],
      );
      mouStats = Object.fromEntries(statsRes.map((s) => [s.mou_id, s]));
    }

    return ctx.render({ mous, mouStats, templates });
  },
};

export default function AgreementsPage(
  { data, state }: PageProps<AgreementsData>,
) {
  const { mous, mouStats } = data;
  const templates = data.templates ?? [];
  // @ts-ignore: Deno Fresh ctx.state typing does not expose custom fields
  const user = state.user as { name: string; role: string } | undefined;

  const activeCount = mous.filter((m) => m.status === "Active").length;
  const totalCount = mous.length;
  const draftCount = mous.filter((m) => m.status === "Draft").length;
  const terminatedCount =
    mous.filter((m) => m.status === "Terminated" || m.status === "Expired")
      .length;

  const jsonTemplates = JSON.stringify(templates).replace(/</g, "\\u003c");

  return (
    <AppLayout user={user} active="mous">
      <script
        // deno-lint-ignore react-no-danger
        dangerouslySetInnerHTML={{
          __html: `window.__REMOTE_TEMPLATES__ = ${jsonTemplates};`,
        }}
      />
      <div class="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div class="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 blur-[120px] rounded-full mix-blend-screen opacity-50" />
        <div class="absolute bottom-[-10%] right-[-5%] w-[35%] h-[35%] bg-accent/20 blur-[120px] rounded-full mix-blend-screen opacity-50" />
      </div>

      <div class="bg-transparent text-foreground p-4 md:p-8 relative z-10">
        <header class="mb-8 sm:mb-10 space-y-6 sm:space-y-8">
          <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-border/40 pb-8">
            <div>
              <p class="text-sm uppercase tracking-[0.35em] text-primary font-bold mb-3">
                Agreement Registry
              </p>
              <h1 class="text-2xl sm:text-3xl font-serif font-black tracking-tight">
                All Agreements
              </h1>
              <p class="mt-3 max-w-2xl text-base text-muted-foreground leading-relaxed">
                Complete registry of institutional protocols. Filter, search,
                and track obligation progress across every active agreement.
              </p>
            </div>
            <a
              href="/mou/new"
              class="rounded-xl sm:rounded-full bg-primary px-5 sm:px-8 py-3.5 text-sm font-semibold uppercase tracking-[0.12em] sm:tracking-[0.2em] text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 hover:scale-105 shrink-0 w-full sm:w-auto text-center"
            >
              + Create Agreement
            </a>
          </div>

          <SummaryCardsIsland
            initial={{
              total: totalCount,
              active: activeCount,
              draft: draftCount,
              terminated: terminatedCount,
            }}
          />
        </header>

        <MouTableIsland mous={mous} mouStats={mouStats} />
      </div>
    </AppLayout>
  );
}
