// routes/mou/[id]/parties.tsx
import { Handlers, PageProps } from "$fresh/server.ts";
import { getAccessibleMOUById, MOU } from "../../../../database/models/mou.ts";
import AppLayout from "../../../components/AppLayout.tsx";
import MouPageTabs from "../../../components/MouPageTabs.tsx";
import PartyManager from "../../../islands/PartyManager.tsx";

export const handler: Handlers<MOU | null> = {
  async GET(_, ctx) {
    const { id } = ctx.params;
    const user = ctx.state.user as { tenant_id?: string } | undefined;
    const tenantId = user?.tenant_id;

    const mou = tenantId ? await getAccessibleMOUById(id, tenantId) : null;

    if (!mou) return ctx.renderNotFound();
    return ctx.render(mou);
  },
};

export default function MOUPartiesView({ data, state }: PageProps<MOU>) {
  if (!data) return <div>MOU Not found</div>;

  return (
    <AppLayout
      user={state.user as { name: string; role: string } | undefined}
      active="mous"
    >
      <div class="max-w-4xl mx-auto py-8">
        <div class="mb-6">
          <div class="mb-4 flex items-center gap-3">
            <a
              href="/dashboard"
              class="text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2"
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
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
              Protocol Directory
            </a>
            <span class="text-muted-foreground/50">/</span>
            <span class="text-xs font-mono text-primary uppercase tracking-widest bg-primary/10 px-3 py-1 rounded-full border border-primary/20">
              {data.reference_no}
            </span>
          </div>
          <MouPageTabs mouId={`${data.mou_id}`} active="Parties" />
        </div>

        <div class="mb-10 animate-slide-up">
          <div class="flex items-center gap-3 mb-2">
            <span class="text-xs font-bold font-mono text-muted-foreground uppercase tracking-widest bg-secondary px-2 py-1 rounded-md">
              {data.reference_no}
            </span>
            <span class="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider border text-emerald-600 bg-emerald-50 border-emerald-200">
              Editing Parties
            </span>
          </div>
          <h1 class="text-4xl font-extrabold tracking-tight text-foreground leading-tight">
            Manage Organizations
          </h1>
          <p class="text-muted-foreground mt-2 text-lg">
            Attach internal divisions, parent companies, or third-party vendors
            to <strong class="text-foreground">{data.title}</strong>.
          </p>
        </div>

        {/* Client-side Manager Component */}
        <PartyManager mouId={data.mou_id} />
      </div>
    </AppLayout>
  );
}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
