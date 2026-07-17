import { Handlers, PageProps } from "$fresh/server.ts";
import { queryObject } from "../../database/connection.ts";
import AppLayout from "../components/AppLayout.tsx";
import PartnerCredibility from "../islands/PartnerCredibility.tsx";

type PartyWithStats = {
  party_id: string;
  name: string;
  type: string;
  email: string | null;
  address: string | null;
  mou_count: number;
  active_count: number;
};

export const handler: Handlers<{ parties: PartyWithStats[] }> = {
  async GET(_, ctx) {
    // @ts-ignore: Fresh ctx state typing
    const user = ctx.state.user as { tenant_id: string } | undefined;
    const tenantId = user?.tenant_id ?? null;

    const parties = tenantId
      ? await queryObject<PartyWithStats>(
        `SELECT
            p.party_id,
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
      : await queryObject<PartyWithStats>(
        `SELECT
            p.party_id,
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
           LEFT JOIN mous m ON mp.mou_id = m.mou_id
           LEFT JOIN contacts c ON p.party_id = c.party_id
           GROUP BY p.party_id, p.name, p.party_type, p.address
           ORDER BY mou_count DESC`,
      );

    return ctx.render({ parties });
  },
};

export default function EntityDirectory(
  { data, state }: PageProps<{ parties: PartyWithStats[] }>,
) {
  const { parties } = data;

  return (
    <AppLayout
      user={state.user as { name: string; role: string } | undefined}
      active="parties"
    >
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8">
        {/* Header */}
        <header class="mb-12 border-b border-border/50 pb-8">
          <div class="flex items-center gap-3 mb-3">
            <div class="w-2 h-2 rounded-full bg-primary animate-pulse"></div>
            <span class="text-xs font-bold uppercase tracking-widest text-primary">
              Network Map
            </span>
          </div>
          <h1 class="text-4xl md:text-5xl font-serif font-bold text-foreground tracking-wide">
            Your Partners
          </h1>
          <p class="text-muted-foreground mt-2 text-lg font-bold">
            {parties.length} organizations in your network.
          </p>
        </header>

        {parties.length === 0
          ? (
            <div class="glass-card p-16 text-center">
              <div class="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
                <svg
                  class="w-8 h-8 text-primary"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              </div>
              <p class="text-muted-foreground font-bold">
                No entities found. Add parties via the agreement creation
                wizard.
              </p>
              <a
                href="/mou/new"
                class="btn rounded-full px-8 py-3 mt-6 inline-block text-sm"
              >
                Create Agreement
              </a>
            </div>
          )
          : (
            <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {parties.map((party) => {
                const trustScore = party.mou_count === 0
                  ? 0
                  : Math.round((party.active_count / party.mou_count) * 100);
                const trustColor = trustScore >= 70
                  ? "text-primary"
                  : trustScore >= 40
                  ? "text-amber-400"
                  : "text-rose-400";

                return (
                  <div
                    key={party.party_id}
                    class="glass-card p-6 hover:-translate-y-1 transition-transform duration-300"
                  >
                    <div class="flex items-start justify-between mb-4">
                      <span class="text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
                        {party.type || "External Entity"}
                      </span>
                      <div class="text-right">
                        <div
                          class={`text-2xl font-serif font-black ${trustColor}`}
                        >
                          {trustScore}%
                        </div>
                        <div class="text-[9px] uppercase tracking-widest text-muted-foreground">
                          Active Rate
                        </div>
                      </div>
                    </div>

                    <h3 class="text-xl font-serif font-bold text-foreground mb-1 leading-tight">
                      {party.name}
                    </h3>
                    <p class="text-sm text-muted-foreground mb-5 truncate">
                      {party.email || party.address ||
                        "No contact details registered."}
                    </p>

                    <div class="pt-4 border-t border-border/30 grid grid-cols-2 gap-4">
                      <div>
                        <div class="text-2xl font-serif font-black text-foreground">
                          {party.mou_count}
                        </div>
                        <div class="text-[10px] uppercase tracking-widest text-muted-foreground">
                          Total MOUs
                        </div>
                      </div>
                      <div>
                        <div class="text-2xl font-serif font-black text-primary">
                          {party.active_count}
                        </div>
                        <div class="text-[10px] uppercase tracking-widest text-muted-foreground">
                          Active Now
                        </div>
                      </div>
                    </div>
                    <PartnerCredibility partyId={Number(party.party_id)} />
                  </div>
                );
              })}
            </div>
          )}
      </div>
    </AppLayout>
  );
}
