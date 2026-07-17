import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../components/AppLayout.tsx";
import MouTableIsland from "../../islands/MouTableIsland.tsx";
import { getAllMOUs, MOU } from "../../../database/models/mou.ts";

type AgreementsData = {
  mous: MOU[];
};

export const handler: Handlers<AgreementsData> = {
  async GET(req, ctx) {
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

    const mous = await getAllMOUs(user.tenant_id);
    return ctx.render({ mous });
  },
};

export default function AgreementsPage({ data, state }: PageProps<AgreementsData>) {
  const { mous } = data;
  // @ts-ignore: Deno Fresh ctx.state typing does not expose custom fields
  const user = state.user as { name: string; role: string } | undefined;

  return (
    <AppLayout user={user} active="mous">
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8">
        <header class="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-border/50 pb-8">
          <div>
            <h1 class="text-4xl font-serif font-bold text-foreground tracking-wide mb-2">
              Agreements
            </h1>
            <p class="text-muted-foreground text-lg font-bold">
              Review, search, and manage all institutional agreements in one place.
            </p>
          </div>
          <a
            href="/mou/new"
            class="bg-primary hover:bg-primary/90 text-primary-foreground font-bold py-2.5 px-6 rounded-full transition-colors flex items-center justify-center gap-2 shadow-lg shadow-primary/20"
          >
            <svg
              class="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 4v16m8-8H4"
              />
            </svg>
            New Agreement
          </a>
        </header>

        <MouTableIsland mous={mous} />
      </div>
    </AppLayout>
  );
}
