import { Handlers, PageProps } from "$fresh/server.ts";
import { queryObject } from "../../database/connection.ts";
import AppLayout from "../islands/AppLayout.tsx";
import PartnerDirectoryIsland from "../islands/PartnerDirectoryIsland.tsx";

type PartyWithStats = {
  party_id: string;
  name: string;
  type: string;
  email: string | null;
  address: string | null;
  mou_count: number;
  active_count: number;
};

export const handler: Handlers<
  { parties: PartyWithStats[]; tenantId: string }
> = {
  async GET(_, ctx) {
    // @ts-ignore: Fresh ctx state typing
    const user = ctx.state.user as { tenant_id: string } | undefined;
    const tenantId = user?.tenant_id ?? "";

    const parties = tenantId
      ? await queryObject<PartyWithStats>(
        `SELECT
            p.party_id::text,
            p.name,
            CASE
              WHEN p.party_type = 'individual' THEN 'Individual'
              WHEN p.party_type = 'organization' THEN 'Organization'
              ELSE 'External Entity'
            END AS type,
            MAX(c.email) AS email,
            p.address,
            COUNT(DISTINCT mp.mou_id)::int as mou_count,
            COUNT(CASE WHEN m.status = 'Active' THEN 1 END)::int as active_count
           FROM parties p
           LEFT JOIN mou_parties mp ON p.party_id = mp.party_id
           LEFT JOIN mous m ON mp.mou_id = m.mou_id AND m.tenant_id = $1
           LEFT JOIN contacts c ON p.party_id = c.party_id
           WHERE p.tenant_id = $1
           GROUP BY p.party_id, p.name, p.party_type, p.address
           ORDER BY mou_count DESC`,
        [tenantId],
      )
      : { rows: [] };

    return ctx.render({
      parties: (parties as { rows: PartyWithStats[] }).rows ?? [],
      tenantId,
    });
  },
};

export default function EntityDirectory(
  { data, state }: PageProps<{ parties: PartyWithStats[]; tenantId: string }>,
) {
  const user = state.user as { name: string; role: string } | undefined;
  const { parties, tenantId } = data;

  return (
    <AppLayout user={user} active="parties">
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8 relative">
        {/* Ambient orbs */}
        <div class="fixed top-0 left-1/4 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />
        <div class="fixed bottom-0 right-1/4 w-[400px] h-[400px] bg-accent/5 rounded-full blur-[100px] pointer-events-none" />

        <div class="relative z-10 max-w-7xl mx-auto">
          <header class="mb-10">
            <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest mb-4">
                  <div class="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  Network Map
                </div>
                <h1 class="text-2xl sm:text-3xl md:text-4xl font-serif font-black text-foreground tracking-tight">
                  Partner Directory
                </h1>
                <p class="text-muted-foreground mt-2 text-base leading-relaxed max-w-xl">
                  Live view of partner relationships, agreement coverage, and
                  credibility signals.
                </p>
              </div>
            </div>
          </header>

          <PartnerDirectoryIsland
            parties={parties}
            userRole={user?.role ?? "user"}
          />
        </div>
      </div>
    </AppLayout>
  );
}
