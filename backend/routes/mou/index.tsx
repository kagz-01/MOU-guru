import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../components/AppLayout.tsx";
import MouTableIsland from "../../islands/MouTableIsland.tsx";
import {
  getAccessibleMOUsForTenant,
  MOU,
} from "../../../database/models/mou.ts";

type AgreementsData = {
  mous: MOU[];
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
    return ctx.render({ mous });
  },
};

export default function AgreementsPage(
  { data, state }: PageProps<AgreementsData>,
) {
  const { mous } = data;
  // @ts-ignore: Deno Fresh ctx.state typing does not expose custom fields
  const user = state.user as { name: string; role: string } | undefined;

  const activeCount = mous.filter((m) => m.status === "Active").length;
  const totalCount = mous.length;
  const draftCount = mous.filter((m) => m.status === "Draft").length;

  return (
    <AppLayout user={user} active="mous">
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8">
        <header class="mb-12 space-y-8">
          <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-border/50 pb-8">
            <div>
              <p class="text-sm uppercase tracking-[0.35em] text-primary font-bold mb-3">
                Protocol Ledger
              </p>
              <h1 class="text-4xl md:text-5xl font-serif font-black tracking-tight">
                All Agreements
              </h1>
              <p class="mt-4 max-w-2xl text-lg text-muted-foreground leading-relaxed">
                Complete registry of institutional protocols. Filter by status,
                search by title or reference, and drill into individual
                agreement details.
              </p>
            </div>
            <a
              href="/mou/new"
              class="rounded-full bg-primary px-6 py-3 text-sm font-semibold uppercase tracking-[0.28em] text-primary-foreground shadow-lg shadow-primary/10 transition hover:bg-primary/90"
            >
              Create agreement
            </a>
          </div>

          <div class="grid gap-4 md:grid-cols-3">
            <SummaryCard
              label="Total agreements"
              value={totalCount}
              color="text-foreground"
            />
            <SummaryCard
              label="Active protocols"
              value={activeCount}
              color="text-primary"
            />
            <SummaryCard
              label="In draft"
              value={draftCount}
              color="text-amber-400"
            />
          </div>
        </header>

        <MouTableIsland mous={mous} />
      </div>
    </AppLayout>
  );
}

function SummaryCard(
  { label, value, color }: { label: string; value: number; color: string },
) {
  return (
    <div class="rounded-[2rem] border border-border/40 bg-background/90 p-6 shadow-sm transition hover:border-primary/40">
      <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground mb-3">
        {label}
      </p>
      <p class={`text-4xl font-serif font-black ${color}`}>{value}</p>
    </div>
  );
}

{/* aria-label */}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
