import { Handlers, PageProps } from "$fresh/server.ts";
import { queryObject } from "../../database/connection.ts";
import AppLayout from "../../frontend/components/AppLayout.tsx";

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
    const tenantFilter = user?.tenant_id
      ? `AND m.tenant_id = '${user.tenant_id}'`
      : "";

    const parties = await queryObject<PartyWithStats>(
      `SELECT
        p.party_id, p.name, p.type, p.email, p.address,
        COUNT(mp.mou_id)::int as mou_count,
        COUNT(CASE WHEN m.status = 'Active' THEN 1 END)::int as active_count
       FROM parties p
       LEFT JOIN mou_parties mp ON p.party_id = mp.party_id
       LEFT JOIN mous m ON mp.mou_id = m.mou_id ${tenantFilter}
       GROUP BY p.party_id, p.name, p.type, p.email, p.address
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
      <div class="min-h-screen bg-[#0A0F1C] text-gray-200 p-4 md:p-8">
        {/* ── Header ── */}
        <header class="mb-12 border-b border-slate-800 pb-8">
          <div class="flex items-center gap-3 mb-2">
            <div class="w-2 h-2 rounded-full bg-indigo-400 animate-pulse"></div>
            <span class="text-xs font-bold uppercase tracking-widest text-indigo-400">
              Network Map
            </span>
          </div>
          <h1 class="text-4xl md:text-5xl font-extrabold text-white tracking-tight">
            Entity Directory
          </h1>
          <p class="text-slate-400 mt-2 text-lg">
            {parties.length} registered legal entities in the collaboration
            network.
          </p>
        </header>

        {/* ── Entity Grid ── */}
        {parties.length === 0
          ? (
            <div class="flex flex-col items-center justify-center py-24 text-center">
              <div class="w-16 h-16 rounded-full border border-slate-700 flex items-center justify-center mb-6">
                <span class="text-2xl">🤝</span>
              </div>
              <p class="text-slate-400">
                No entities found. Add parties via the MOU creation wizard.
              </p>
            </div>
          )
          : (
            <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {parties.map((party) => {
                const trustScore = party.mou_count === 0
                  ? 0
                  : Math.round((party.active_count / party.mou_count) * 100);
                const trustColor = trustScore >= 70
                  ? "text-emerald-400"
                  : trustScore >= 40
                  ? "text-amber-400"
                  : "text-rose-400";
                const trustBorder = trustScore >= 70
                  ? "border-emerald-900/50 hover:border-emerald-700/60"
                  : trustScore >= 40
                  ? "border-amber-900/50 hover:border-amber-700/60"
                  : "border-slate-800 hover:border-slate-700";

                return (
                  <div
                    key={party.party_id}
                    class={`p-6 rounded-2xl bg-slate-900/40 border backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 ${trustBorder}`}
                  >
                    {/* Entity Type Badge + Trust Score */}
                    <div class="flex items-start justify-between mb-4">
                      <span class="text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                        {party.type || "External Entity"}
                      </span>
                      <div class="text-right">
                        <div class={`text-2xl font-black ${trustColor}`}>
                          {trustScore}%
                        </div>
                        <div class="text-[9px] uppercase tracking-widest text-slate-500">
                          Active Rate
                        </div>
                      </div>
                    </div>

                    {/* Name */}
                    <h3 class="text-xl font-bold text-white mb-1 leading-tight">
                      {party.name}
                    </h3>
                    <p class="text-sm text-slate-500 mb-5 truncate">
                      {party.email || party.address ||
                        "No contact details registered."}
                    </p>

                    {/* Stats Row */}
                    <div class="pt-4 border-t border-slate-800 grid grid-cols-2 gap-4">
                      <div>
                        <div class="text-xl font-extrabold text-white">
                          {party.mou_count}
                        </div>
                        <div class="text-[10px] uppercase tracking-widest text-slate-500">
                          Total MOUs
                        </div>
                      </div>
                      <div>
                        <div class="text-xl font-extrabold text-emerald-400">
                          {party.active_count}
                        </div>
                        <div class="text-[10px] uppercase tracking-widest text-slate-500">
                          Active Now
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
      </div>
    </AppLayout>
  );
}
