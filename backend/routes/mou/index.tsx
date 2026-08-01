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

type AgreementsData = {
  mous: MOU[];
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
    // Fetch public templates for SSR hydration into the TemplateGallery
    const templates = await getAllTemplates();
    return ctx.render({ mous, templates });
  },
};

export default function AgreementsPage(
  { data, state }: PageProps<AgreementsData>,
) {
  const { mous } = data;
  const templates = data.templates ?? [];
  // @ts-ignore: Deno Fresh ctx.state typing does not expose custom fields
  const user = state.user as { name: string; role: string } | undefined;

  const activeCount = mous.filter((m) => m.status === "Active").length;
  const totalCount = mous.length;
  const draftCount = mous.filter((m) => m.status === "Draft").length;

  const jsonTemplates = JSON.stringify(templates).replace(/</g, "\\u003c");

  return (
    <AppLayout user={user} active="mous">
      {/* Inject SSR templates for TemplateGallery to hydrate from */}
      <script
        dangerouslySetInnerHTML={{
          __html: `window.__REMOTE_TEMPLATES__ = ${jsonTemplates};`,
        }}
      />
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
              <h1 class="text-2xl sm:text-xl sm:text-lg sm:text-xl md:text-2xl font-serif font-black tracking-tight">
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

          <div>
            {/* Server-rendered island provides initial counts and then updates */}
            <SummaryCardsIsland
              initial={{
                total: totalCount,
                active: activeCount,
                draft: draftCount,
              }}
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
    <div class="relative bg-background/40 backdrop-blur-xl rounded-[2.5rem] border border-border/30 p-7 shadow-lg hover:border-primary/40 hover:bg-background/60 hover:-translate-y-1 hover:shadow-2xl transition-all duration-500 overflow-visible group">
      <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
      <div class="relative z-10">
        <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4 group-hover:text-foreground transition-colors">
          {label}
        </p>
        <p class={`text-6xl font-serif font-black tracking-tighter ${color}`}>
          {value}
        </p>
      </div>
    </div>
  );
}
