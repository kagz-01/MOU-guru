import { useState } from "preact/hooks";

interface MOU {
  mou_id: string;
  reference_no: string;
  title: string;
  status: string;
  end_date: string | Date;
  blockchain_tx_hash?: string;
  is_finalized: boolean;
}

export default function MouTableIsland({ mous }: { mous: MOU[] }) {
  const [search, setSearch] = useState("");

  const filteredMous = mous.filter((mou) =>
    mou.title.toLowerCase().includes(search.toLowerCase()) ||
    mou.reference_no.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div class="glass-card rounded-[2rem] border border-border/40 overflow-hidden flex flex-col">
      {/* Header & Search */}
      <div class="p-6 md:p-8 border-b border-border/40 flex flex-col md:flex-row gap-4 justify-between items-center bg-black/20">
        <div>
          <h2 class="text-xl font-serif font-black text-foreground">
            Protocol Directory
          </h2>
          <p class="text-sm font-medium text-muted-foreground mt-1">
            Manage and track all institutional agreements.
          </p>
        </div>
        <div class="relative w-full md:w-72">
          <svg
            class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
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
            placeholder="Search protocols..."
            value={search}
            onInput={(e) => setSearch(e.currentTarget.value)}
            class="w-full bg-background/50 border border-border/50 rounded-full py-2 pl-10 pr-4 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors placeholder:text-muted-foreground/50"
          />
        </div>
      </div>

      {/* Table Content */}
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-white/5 border-b border-border/40 text-[10px] uppercase tracking-widest text-muted-foreground">
              <th class="px-6 py-4 font-bold">Protocol Details</th>
              <th class="px-6 py-4 font-bold">Status</th>
              <th class="px-6 py-4 font-bold hidden md:table-cell">
                Next Deadline
              </th>
              <th class="px-6 py-4 font-bold hidden sm:table-cell">
                Immutable State
              </th>
              <th class="px-6 py-4 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border/20">
            {filteredMous.length === 0
              ? (
                <tr>
                  <td
                    colSpan={5}
                    class="px-6 py-12 text-center text-muted-foreground"
                  >
                    No protocols found matching your search.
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
                      class="hover:bg-white/5 transition-colors group"
                    >
                      {/* Title & Ref */}
                      <td class="px-6 py-4">
                        <div class="flex flex-col">
                          <span class="font-bold text-foreground text-sm">
                            {mou.title}
                          </span>
                          <span class="text-xs text-muted-foreground font-mono mt-0.5">
                            {mou.reference_no}
                          </span>
                        </div>
                      </td>

                      {/* Status Badge */}
                      <td class="px-6 py-4">
                        <span
                          class={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider
                        ${
                            mou.status === "Active"
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : ""
                          }
                        ${
                            mou.status === "Draft" ||
                              mou.status === "Pending Approval"
                              ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                              : ""
                          }
                        ${
                            mou.status === "Expired" ||
                              mou.status === "Terminated"
                              ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                              : ""
                          }
                        ${
                            mou.status === "Renewed"
                              ? "bg-primary/10 text-primary border border-primary/20"
                              : ""
                          }
                      `}
                        >
                          {mou.status}
                        </span>
                      </td>

                      {/* Deadline */}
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

                      {/* Blockchain Status */}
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

                      {/* Actions */}
                      <td class="px-6 py-4 text-right">
                        <a
                          href={`/mou/${mou.mou_id}`}
                          class="inline-flex items-center justify-center text-xs font-bold px-4 py-2 rounded-full border border-border/50 text-foreground hover:bg-primary hover:text-primary-foreground hover:border-transparent transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                        >
                          Inspect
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
  );
}
