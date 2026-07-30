import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../islands/AppLayout.tsx";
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
      {/* Ambient Background Orbs */}
      <div class="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div class="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 blur-[120px] rounded-full mix-blend-screen opacity-50">
        </div>
        <div class="absolute bottom-[-10%] right-[-5%] w-[35%] h-[35%] bg-accent/20 blur-[120px] rounded-full mix-blend-screen opacity-50">
        </div>
      </div>

      <div class="min-h-screen bg-transparent text-foreground p-4 md:p-8 relative z-10">
        <header class="mb-12 space-y-8">
          <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-border/40 pb-8">
            <div>
              <p class="text-sm uppercase tracking-[0.35em] text-primary font-bold mb-3">
                Agreement Registry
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
              class="rounded-full bg-primary px-8 py-3.5 text-sm font-semibold uppercase tracking-[0.2em] text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 hover:scale-105"
            >
              Create Agreement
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
    <div class="glass-card rounded-[2rem] border border-border/40 bg-background/20 p-6 shadow-xl transition-all hover:border-primary/40 group">
      <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground mb-3 group-hover:text-foreground transition-colors">
        {label}
      </p>
      <p class={`text-5xl font-serif font-black tracking-tighter ${color}`}>
        {value}
      </p>
    </div>
  );
}
