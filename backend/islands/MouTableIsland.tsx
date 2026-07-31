import { useState } from "preact/hooks";

interface MOU {
  mou_id: string;
  reference_no: string;
  title: string;
  status: string;
  end_date: string | Date;
  blockchain_tx_hash?: string;
  is_finalized: boolean;
  stamp_status?: string;
}

export default function MouTableIsland({ mous }: { mous: MOU[] }) {
  const [search, setSearch] = useState("");

  const filteredMous = mous.filter((mou) =>
    mou.title.toLowerCase().includes(search.toLowerCase()) ||
    mou.reference_no.toLowerCase().includes(search.toLowerCase())
  );

  const _activeCount = mous.filter((m) => m.status === "Active").length;
  const _draftCount = mous.filter((m) => m.status === "Draft").length;

  return (
    <div class="space-y-6">
      <div class="relative bg-background/40 backdrop-blur-xl rounded-[2.5rem] border border-border/30 p-8 shadow-lg overflow-hidden">
        <div class="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-60 pointer-events-none" />
        <div class="relative z-10">
          <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2">
            Live operations
          </p>
          <div class="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div>
              <h2 class="text-3xl font-serif font-black text-foreground">
                Agreement Registry
              </h2>
              <p class="text-sm text-muted-foreground max-w-2xl mt-3">
                Complete view of all protocols. Identify deadlines, partners,
                blockchain status, and next steps for each agreement in flight.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-background/40 backdrop-blur-xl rounded-[2.5rem] border border-border/30 overflow-hidden shadow-2xl">
        <div class="p-6 md:p-8 border-b border-border/20 flex flex-col md:flex-row gap-4 justify-between items-start bg-background/20">
          <div>
            <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2">
              Agreements
            </p>
            <h3 class="text-2xl font-serif font-black text-foreground">
              {filteredMous.length} of {mous.length} protocols
            </h3>
          </div>
          <div class="relative w-full md:w-80 md:ml-auto">
            <svg
              class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              placeholder="Search agreements..."
              value={search}
              onInput={(e) => setSearch(e.currentTarget.value)}
              class="w-full bg-background/40 border border-border/30 rounded-full py-3 pl-12 pr-5 text-sm text-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all placeholder:text-muted-foreground/50 shadow-inner"
            />
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-background/10 border-b border-border/20 text-[10px] uppercase tracking-[0.2em] text-muted-foreground/80">
                <th class="px-6 py-5 font-semibold">Agreement Details</th>
                <th class="px-6 py-5 font-semibold">Status</th>
                <th class="px-6 py-5 font-semibold hidden md:table-cell">
                  Next Deadline
                </th>
                <th class="px-6 py-5 font-semibold hidden sm:table-cell">
                  Immutable State
                </th>
                <th class="px-6 py-5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border/20">
              {filteredMous.length === 0
                ? (
                  <tr>
                    <td colSpan={5} class="p-12 md:p-24 text-center">
                      <div class="max-w-md mx-auto flex flex-col items-center">
                        <div class="relative w-32 h-32 mb-8 group">
                          <div class="absolute inset-0 bg-primary/20 rounded-full blur-2xl group-hover:bg-primary/30 transition-colors duration-500" />
                          <div class="relative w-full h-full rounded-[2rem] bg-background/50 border border-border/40 backdrop-blur-xl flex items-center justify-center rotate-3 group-hover:-rotate-3 transition-transform duration-500 shadow-xl overflow-hidden">
                            <span class="text-5xl">📄</span>
                            <div class="absolute bottom-2 right-2 w-6 h-6 rounded-2xl bg-accent/20 border border-accent/30 flex items-center justify-center -rotate-3 shadow-lg">
                              <svg viewBox="0 0 24 24" class="w-4 h-4 text-accent-foreground" fill="none" stroke="currentColor" stroke-width="1">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                              </svg>
                            </div>
                          </div>
                        </div>
                        <h3 class="text-2xl font-serif font-black text-foreground mb-3">
                          {search ? "No matches found" : "No active agreements"}
                        </h3>
                        <p class="text-muted-foreground text-sm mb-8 leading-relaxed">
                          {search
                            ? "Try adjusting your filters or search terms."
                            : "Your agreement registry is empty. Create a new MOU to start collaborating, tracking obligations, and anchoring hashes to the blockchain."}
                        </p>
                        {!search && (
                          <a
                            href="/mou/new"
                            class="px-8 py-3 rounded-full bg-primary text-primary-foreground font-black text-xs uppercase tracking-widest hover:bg-primary/90 hover:scale-105 transition-all shadow-[0_0_20px_rgba(var(--primary),0.3)]"
                          >
                            + Create First Agreement
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                )
                : (
                  filteredMous.map((mou) => {
                    const isWarning =
                      new Date(mou.end_date).getTime() - Date.now() <
                        30 * 24 * 60 * 60 * 1000;

                    return (
                      <tr
                        key={mou.mou_id}
                        class="hover:bg-background/5 transition-colors group"
                      >
                        <td class="px-6 py-4">
                          <div class="flex flex-col">
                            <span class="font-bold text-foreground text-sm">
                              {mou.title}
                            </span>
                            <span class="text-xs text-muted-foreground font-mono mt-0.5">
                              {mou.reference_no}
                            </span>
                            <div class="flex flex-wrap gap-1.5 mt-2">
                              {mou.blockchain_tx_hash && (
                                <span class="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-teal-500/10 text-teal-400 border border-teal-500/30">
                                  ⛓ POLYGON ANCHORED
                                </span>
                              )}
                              {mou.stamp_status === "verified" && (
                                <span class="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-400 border border-amber-500/30">
                                  🏛 E-STAMP READY
                                </span>
                              )}
                              {mou.status === "Active" && mou.is_finalized && (
                                <span class="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shadow-[0_0_8px_rgba(16,185,129,0.3)]">
                                  🔒 SEALED
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td class="px-6 py-4">
                          <span
                            class={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              mou.status === "Active"
                                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                : ""
                            } ${
                              mou.status === "Draft" ||
                                mou.status === "Pending Approval"
                                ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                : ""
                            } ${
                              mou.status === "Expired" ||
                                mou.status === "Terminated"
                                ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                                : ""
                            } ${
                              mou.status === "Renewed"
                                ? "bg-primary/10 text-primary border border-primary/20"
                                : ""
                            }`}
                          >
                            {mou.status}
                          </span>
                        </td>

                        <td class="px-6 py-4 hidden md:table-cell">
                          <div
                            class={`flex items-center gap-2 text-sm font-mono ${
                              isWarning && mou.status === "Active"
                                ? "text-amber-400"
                                : "text-muted-foreground"
                            }`}
                          >
                            {new Date(mou.end_date).toLocaleDateString()}
                            {isWarning && mou.status === "Active" && (
                              <span class="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                            )}
                          </div>
                        </td>

                        <td class="px-6 py-4 hidden sm:table-cell">
                          {mou.is_finalized
                            ? (
                              <div class="flex items-center gap-2 text-xs font-mono text-emerald-500/70">
                                <svg
                                  class="w-4 h-4"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  stroke-width="2"
                                >
                                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                </svg>
                                <span class="truncate w-24">
                                  {mou.blockchain_tx_hash || "Anchored"}
                                </span>
                              </div>
                            )
                            : (
                              <span class="text-xs text-muted-foreground/50 italic">
                                Unanchored
                              </span>
                            )}
                        </td>

                        <td class="px-6 py-4 text-right">
                          <a
                            href={`/mou/${mou.mou_id}`}
                            class="inline-flex items-center justify-center text-[10px] font-bold uppercase tracking-wider px-5 py-2.5 rounded-full bg-primary/10 border border-primary/20 text-primary hover:bg-primary hover:text-primary-foreground hover:shadow-lg hover:shadow-primary/20 transition-all"
                          >
                            View Details
                          </a>
                        </td>
                      </tr>
                    );
                  })
                )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
