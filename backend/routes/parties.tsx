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
  const totalPartners = parties.length;
  const activePartners =
    parties.filter((party) => party.active_count > 0).length;
  const topPartner = parties[0];

  return (
    <AppLayout
      user={state.user as { name: string; role: string } | undefined}
      active="parties"
    >
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8">
        <header class="mb-12 border-b border-border/50 pb-8">
          <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div class="flex items-center gap-3 mb-3">
                <div class="w-2 h-2 rounded-full bg-primary animate-pulse">
                </div>
                <span class="text-xs font-bold uppercase tracking-widest text-primary">
                  Network Map
                </span>
              </div>
              <h1 class="text-4xl md:text-5xl font-serif font-bold text-foreground tracking-wide">
                Partner Directory
              </h1>
              <p class="text-muted-foreground mt-2 text-lg leading-relaxed">
                A live view of partner relationships, active agreement coverage,
                and credibility signals across your tenant.
              </p>
            </div>
            <div class="space-y-3 text-right">
              <p class="text-sm uppercase tracking-[0.35em] text-muted-foreground">
                Operational dispatch
              </p>
              <a
                href="/settings/partners"
                class="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold uppercase tracking-[0.28em] text-primary-foreground shadow-lg shadow-primary/10 transition hover:bg-primary/90"
              >
                Manage partner settings
              </a>
            </div>
          </div>
        </header>

        {totalPartners === 0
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
                No partner entities are registered yet. Start by creating an
                agreement to onboard a new partner.
              </p>
              <a
                href="/mou/new"
                class="inline-flex rounded-full bg-primary px-8 py-3 mt-6 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
              >
                Create first agreement
              </a>
            </div>
          )
          : (
            <div class="grid gap-6">
              <div class="grid gap-4 md:grid-cols-3 mb-6">
                <SummaryCard
                  label="Total partners"
                  value={totalPartners}
                />
                <SummaryCard
                  label="Active partner coverage"
                  value={activePartners}
                />
                <SummaryCard
                  label="Top relationship"
                  value={topPartner ? topPartner.name : "—"}
                  isText
                />
              </div>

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
                      <div class="flex items-center justify-between gap-4 mb-5">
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
                            Active rate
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

                      <div class="grid gap-3 sm:grid-cols-2 pt-4 border-t border-border/30">
                        <div>
                          <p class="text-3xl font-serif font-black text-foreground">
                            {party.mou_count}
                          </p>
                          <p class="text-[10px] uppercase tracking-widest text-muted-foreground">
                            Total MOUs
                          </p>
                        </div>
                        <div>
                          <p class="text-3xl font-serif font-black text-primary">
                            {party.active_count}
                          </p>
                          <p class="text-[10px] uppercase tracking-widest text-muted-foreground">
                            Active now
                          </p>
                        </div>
                      </div>

                      <div class="mt-6">
                        <PartnerCredibility partyId={Number(party.party_id)} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
      </div>
    </AppLayout>
  );
}

function SummaryCard(
  { label, value, isText }: {
    label: string;
    value: number | string;
    isText?: boolean;
  },
) {
  return (
    <div class="rounded-[2rem] border border-border/40 bg-background/90 p-6 shadow-sm transition hover:border-primary/40">
      <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground mb-3">
        {label}
      </p>
      <p
        class={`text-4xl font-serif font-black ${
          isText ? "text-foreground" : "text-primary"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

{/* aria-label */}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
