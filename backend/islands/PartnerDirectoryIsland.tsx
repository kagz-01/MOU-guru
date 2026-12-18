import { useMemo, useState } from "preact/hooks";

type Party = {
  party_id: string;
  name: string;
  type: string;
  contact_name: string | null;
  email: string | null;
  address: string | null;
  mou_count: number;
  active_count: number;
};

interface Props {
  parties: Party[];
  userRole: string;
}

type FilterType = "All" | "Organization" | "Individual" | "External Entity";

export default function PartnerDirectoryIsland(
  { parties: initialParties }: Props,
) {
  const [parties, setParties] = useState<Party[]>(initialParties);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<FilterType>("All");
  const [showAddModal, setShowAddModal] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [addLoading, setAddLoading] = useState(false);
  const [newParty, setNewParty] = useState({
    name: "",
    type: "organization",
    address: "",
    contact_name: "",
    contact_email: "",
    contact_phone: "",
  });

  const filtered = useMemo(() => {
    return parties.filter((p) => {
      const matchesSearch = !search ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.email || "").toLowerCase().includes(search.toLowerCase());
      const matchesType = filterType === "All" || p.type === filterType;
      return matchesSearch && matchesType;
    });
  }, [parties, search, filterType]);

  const totalPartners = parties.length;
  const activePartners = parties.filter((p) => p.active_count > 0).length;
  const topPartner = parties[0];
  const organizations = parties.filter((p) => p.type === "Organization").length;

  const handleAddPartner = async () => {
    if (!newParty.name.trim()) {
      setAddError("Name is required.");
      return;
    }
    setAddLoading(true);
    setAddError(null);
    try {
      const res = await fetch("/api/parties/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newParty),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add partner");

      // Add to local state immediately
      setParties((prev) => [{
        party_id: String(data.party_id),
        name: data.name,
        type: data.type === "organization"
          ? "Organization"
          : data.type === "individual"
          ? "Individual"
          : "External Entity",
        contact_name: data.contact_name,
        email: data.email,
        address: data.address,
        mou_count: 0,
        active_count: 0,
      }, ...prev]);
      setShowAddModal(false);
      setNewParty({
        name: "",
        type: "organization",
        address: "",
        contact_name: "",
        contact_email: "",
        contact_phone: "",
      });
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setAddLoading(false);
    }
  };

  return (
    <div>
      {/* Summary Cards */}
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-8">
        {[
          {
            label: "Total Partners",
            value: totalPartners,
            icon:
              "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z",
          },
          {
            label: "Active Coverage",
            value: activePartners,
            icon: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
          },
          {
            label: "Organizations",
            value: organizations,
            icon:
              "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4",
          },
          {
            label: "Top Relationship",
            value: topPartner?.name || "—",
            isText: true,
            icon:
              "M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z",
          },
        ].map((card) => (
          <div
            key={card.label}
            class="bg-background/40 backdrop-blur-xl rounded-[2.5rem] border border-border/30 p-6 hover:border-primary/40 hover:bg-background/60 transition-all duration-500 hover:-translate-y-1 shadow-lg relative overflow-hidden group"
          >
            <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
            <div class="relative z-10 flex items-start justify-between gap-3">
              <div>
                <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2">
                  {card.label}
                </p>
                <p
                  class={`font-serif font-black ${
                    card.isText
                      ? "text-xl text-foreground leading-tight"
                      : "text-4xl text-primary"
                  }`}
                >
                  {card.value}
                </p>
              </div>
              <div class="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
                <svg
                  class="w-5 h-5 text-primary"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="1.5"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d={card.icon}
                  />
                </svg>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Search, Filter, Add */}
      <div class="sticky top-14 md:static z-20 -mx-4 px-4 py-2 flex flex-col sm:flex-row gap-3 mb-5 sm:mb-8 border-b border-border/20 md:border-0 bg-background/95 md:bg-transparent backdrop-blur-xl md:backdrop-blur-none md:mx-0 md:px-0 md:py-0">
        <div class="relative flex-1">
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
            placeholder="Search partners by name or email..."
            value={search}
            onInput={(e) => setSearch((e.target as HTMLInputElement).value)}
            class="w-full pl-11 pr-4 py-3 rounded-full bg-background/40 border border-border/30 text-foreground text-sm font-medium placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 transition-all shadow-inner"
          />
        </div>

        <div class="flex gap-2">
          {(["All", "Organization", "Individual"] as FilterType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              class={`px-4 py-2.5 rounded-full text-xs font-black uppercase tracking-wider border transition-all ${
                filterType === t
                  ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20"
                  : "bg-background/40 border-border/30 text-muted-foreground hover:border-primary/30 hover:text-foreground"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          class="flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-black text-xs uppercase tracking-wider shadow-lg shadow-primary/20 transition-all hover:shadow-xl hover:shadow-primary/30 flex-shrink-0"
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
              stroke-width="2.5"
              d="M12 4v16m8-8H4"
            />
          </svg>
          Add Partner
        </button>
      </div>

      {/* Partner Grid */}
      {filtered.length === 0
        ? (
          <div class="p-12 md:p-24 text-center rounded-[2.5rem] bg-background/30 backdrop-blur-xl border border-border/30 shadow-2xl relative overflow-hidden">
            <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-50 pointer-events-none" />
            <div class="relative z-10 max-w-md mx-auto flex flex-col items-center">
              <div class="relative w-32 h-32 mb-8 group">
                <div class="absolute inset-0 bg-primary/20 rounded-full blur-2xl group-hover:bg-primary/30 transition-colors duration-500" />
                <div class="relative w-full h-full rounded-[2rem] bg-background/50 border border-border/40 backdrop-blur-xl flex items-center justify-center -rotate-3 group-hover:rotate-3 transition-transform duration-500 shadow-xl overflow-hidden">
                  <span class="text-5xl">🤝</span>
                  {/* decorative star removed to avoid global spillover */}
                </div>
              </div>
              <h3 class="text-2xl font-serif font-black text-foreground mb-3">
                {search
                  ? "No matches found"
                  : "No partner entities registered yet"}
              </h3>
              <p class="text-muted-foreground text-sm mb-8 leading-relaxed">
                {search
                  ? "Try adjusting your search terms."
                  : "Build your partner directory to securely track multi-party MOUs and analyze compliance metrics across your network."}
              </p>
              {!search && (
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  class="px-8 py-3 rounded-full bg-primary text-primary-foreground font-black text-xs uppercase tracking-widest hover:bg-primary/90 hover:scale-105 transition-all shadow-[0_0_20px_rgba(var(--primary),0.3)]"
                >
                  + Add Your First Partner
                </button>
              )}
            </div>
          </div>
        )
        : (
          <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map((party) => {
              const trustScore = party.mou_count === 0
                ? 0
                : Math.round((party.active_count / party.mou_count) * 100);
              const trustColor = trustScore >= 70
                ? "text-emerald-400"
                : trustScore >= 40
                ? "text-amber-400"
                : "text-rose-400";
              const ringColor = trustScore >= 70
                ? "stroke-emerald-400"
                : trustScore >= 40
                ? "stroke-amber-400"
                : "stroke-rose-400";
              const circumference = 2 * Math.PI * 18;
              const dashOffset = circumference * (1 - trustScore / 100);

              return (
                <div
                  key={party.party_id}
                  class="bg-background/40 backdrop-blur-xl rounded-[2.5rem] border border-border/30 p-7 hover:border-primary/40 hover:bg-background/60 hover:-translate-y-2 hover:shadow-2xl hover:shadow-primary/10 transition-all duration-500 flex flex-col gap-6 relative overflow-hidden group"
                >
                  <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                  {/* Header */}
                  <div class="relative z-10 flex items-start justify-between gap-4">
                    <div class="flex-1 min-w-0">
                      <div class="flex items-center gap-2 mb-2">
                        <span class="inline-block text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
                          {party.type}
                        </span>
                        {trustScore >= 70 && (
                          <span
                            class="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                            title="High Trust Partner"
                          >
                            <svg
                              class="w-3 h-3"
                              fill="currentColor"
                              viewBox="0 0 20 20"
                            >
                              <path
                                fill-rule="evenodd"
                                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                                clip-rule="evenodd"
                              />
                            </svg>
                            Verified
                          </span>
                        )}
                      </div>
                      <h3 class="text-xl font-serif font-black text-foreground leading-tight truncate">
                        {party.name}
                      </h3>
                      <div class="mt-2 space-y-1">
                        {party.contact_name
                          ? (
                            <p class="text-sm text-foreground font-medium flex items-center gap-1.5 truncate">
                              <svg
                                class="w-3.5 h-3.5 text-muted-foreground"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  stroke-linecap="round"
                                  stroke-linejoin="round"
                                  stroke-width="2"
                                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                                />
                              </svg>
                              {party.contact_name}
                            </p>
                          )
                          : null}
                        <p class="text-xs text-muted-foreground flex items-center gap-1.5 truncate">
                          {party.email
                            ? (
                              <>
                                <svg
                                  class="w-3.5 h-3.5"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    stroke-width="2"
                                    d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                                  />
                                </svg>
                                {party.email}
                              </>
                            )
                            : party.address
                            ? (
                              <>
                                <svg
                                  class="w-3.5 h-3.5"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    stroke-width="2"
                                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                                  />
                                  <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    stroke-width="2"
                                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                                  />
                                </svg>
                                {party.address}
                              </>
                            )
                            : (
                              "No contact info"
                            )}
                        </p>
                      </div>
                    </div>

                    {/* Trust Ring */}
                    <div
                      class="relative w-14 h-14 flex-shrink-0 group/ring"
                      title={`${party.active_count} Active / ${party.mou_count} Total MOUs`}
                    >
                      <svg viewBox="0 0 40 40" class="w-full h-full -rotate-90">
                        <circle
                          cx="20"
                          cy="20"
                          r="18"
                          fill="none"
                          class="stroke-border/30"
                          stroke-width="3"
                        />
                        <circle
                          cx="20"
                          cy="20"
                          r="18"
                          fill="none"
                          class={ringColor}
                          stroke-width="3"
                          stroke-linecap="round"
                          stroke-dasharray={circumference}
                          stroke-dashoffset={dashOffset}
                          style="transition: stroke-dashoffset 0.6s ease"
                        />
                      </svg>
                      <div
                        class={`absolute inset-0 flex items-center justify-center text-[11px] font-black ${trustColor}`}
                      >
                        {trustScore}%
                      </div>
                    </div>
                  </div>

                  {/* Stats row */}
                  <div class="relative z-10 grid grid-cols-2 gap-4 pt-5 border-t border-border/10">
                    <div class="bg-background/30 rounded-[1.5rem] p-4 text-center border border-border/20 shadow-inner">
                      <p class="text-3xl font-serif font-black text-foreground">
                        {party.mou_count}
                      </p>
                      <p class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-1">
                        Total MOUs
                      </p>
                    </div>
                    <div class="bg-primary/5 rounded-[1.5rem] p-4 text-center border border-primary/20 shadow-[inset_0_0_15px_rgba(var(--primary),0.1)]">
                      <p class="text-3xl font-serif font-black text-primary">
                        {party.active_count}
                      </p>
                      <p class="text-[10px] font-bold uppercase tracking-widest text-primary/80 mt-1">
                        Active now
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div class="relative z-10 flex gap-3 mt-auto">
                    <a
                      href={`/mou/new?partner=${party.party_id}`}
                      class="flex-1 text-center py-3 px-4 rounded-full text-[11px] font-black uppercase tracking-widest text-primary-foreground bg-primary hover:bg-primary/90 transition-all duration-300 shadow-lg shadow-primary/20"
                    >
                      + Create MOU
                    </a>
                    <a
                      href={`/mou?party=${party.party_id}`}
                      class="flex-1 text-center py-3 px-4 rounded-full text-[11px] font-black uppercase tracking-widest text-foreground bg-background/50 border border-border/40 hover:border-primary/50 hover:bg-primary/10 transition-all duration-300"
                    >
                      View MOUs
                    </a>
                    <PartnerCredibilityButton
                      partyId={Number(party.party_id)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

      {/* Add Partner Modal */}
      {showAddModal && (
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md">
          <div class="backdrop-blur-xl rounded-[2rem] border border-border/30 shadow-2xl w-full max-w-md p-8 space-y-6 animate-fade-in">
            <div class="flex items-center justify-between">
              <div>
                <h2 class="text-2xl font-serif font-black text-foreground">
                  Add Partner
                </h2>
                <p class="text-sm text-muted-foreground mt-1">
                  Register a new partner entity in your directory.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setAddError(null);
                }}
                class="w-9 h-9 rounded-full border border-border/30 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-border transition-colors"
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
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {addError && (
              <div class="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-2xl text-sm font-bold">
                {addError}
              </div>
            )}

            <div class="space-y-4">
              <div class="space-y-1.5">
                <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground pl-4">
                  Organization / Person Name *
                </label>
                <input
                  type="text"
                  value={newParty.name}
                  onInput={(e) =>
                    setNewParty((p) => ({
                      ...p,
                      name: (e.target as HTMLInputElement).value,
                    }))}
                  class="w-full px-5 py-3.5 rounded-full bg-background/40 border border-border/30 text-foreground font-bold text-sm focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 shadow-inner transition-all"
                  placeholder="Ministry of Education"
                />
              </div>

              <div class="space-y-1.5">
                <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground pl-4">
                  Type
                </label>
                <div class="relative">
                  <select
                    value={newParty.type}
                    onChange={(e) =>
                      setNewParty((p) => ({
                        ...p,
                        type: (e.target as HTMLSelectElement).value,
                      }))}
                    class="w-full px-5 py-3.5 rounded-full bg-background/40 border border-border/30 text-foreground font-bold text-sm focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 shadow-inner appearance-none transition-all"
                  >
                    <option value="organization">Organization</option>
                    <option value="individual">Individual</option>
                    <option value="external">External Entity</option>
                  </select>
                  <div class="pointer-events-none absolute inset-y-0 right-5 flex items-center text-muted-foreground">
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
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </div>
                </div>
              </div>

              <div class="space-y-1.5">
                <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground pl-4">
                  Organization Address (optional)
                </label>
                <input
                  type="text"
                  value={newParty.address}
                  onInput={(e) =>
                    setNewParty((p) => ({
                      ...p,
                      address: (e.target as HTMLInputElement).value,
                    }))}
                  class="w-full px-5 py-3.5 rounded-full bg-background/40 border border-border/30 text-foreground font-bold text-sm focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 shadow-inner transition-all"
                  placeholder="Nairobi, Kenya"
                />
              </div>

              <div class="border-t border-border/20 my-4 pt-4">
                <h4 class="text-sm font-bold text-foreground mb-4 pl-4">
                  Primary Contact
                </h4>

                <div class="space-y-4">
                  <div class="space-y-1.5">
                    <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground pl-4">
                      Contact Name (optional)
                    </label>
                    <input
                      type="text"
                      value={newParty.contact_name}
                      onInput={(e) =>
                        setNewParty((p) => ({
                          ...p,
                          contact_name: (e.target as HTMLInputElement).value,
                        }))}
                      class="w-full px-5 py-3.5 rounded-full bg-background/40 border border-border/30 text-foreground font-bold text-sm focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 shadow-inner transition-all"
                      placeholder="Jane Doe"
                    />
                  </div>

                  <div class="space-y-1.5">
                    <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground pl-4">
                      Contact Email (optional)
                    </label>
                    <input
                      type="email"
                      value={newParty.contact_email}
                      onInput={(e) =>
                        setNewParty((p) => ({
                          ...p,
                          contact_email: (e.target as HTMLInputElement).value,
                        }))}
                      class="w-full px-5 py-3.5 rounded-full bg-background/40 border border-border/30 text-foreground font-bold text-sm focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 shadow-inner transition-all"
                      placeholder="jane@partner.org"
                    />
                  </div>

                  <div class="space-y-1.5">
                    <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground pl-4">
                      Contact Phone (optional)
                    </label>
                    <input
                      type="tel"
                      value={newParty.contact_phone}
                      onInput={(e) =>
                        setNewParty((p) => ({
                          ...p,
                          contact_phone: (e.target as HTMLInputElement).value,
                        }))}
                      class="w-full px-5 py-3.5 rounded-full bg-background/40 border border-border/30 text-foreground font-bold text-sm focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 shadow-inner transition-all"
                      placeholder="+254 700 000 000"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div class="flex gap-3 pt-2">
              <button
                type="button"
                onClick={handleAddPartner}
                disabled={addLoading}
                class="flex-1 py-3.5 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-black text-sm shadow-lg shadow-primary/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {addLoading
                  ? (
                    <svg
                      class="w-4 h-4 animate-spin"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                    >
                      <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                    </svg>
                  )
                  : (
                    <svg
                      class="w-4 h-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2.5"
                        d="M12 4v16m8-8H4"
                      />
                    </svg>
                  )}
                {addLoading ? "Adding..." : "Add Partner"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setAddError(null);
                }}
                class="px-6 py-3.5 rounded-full border border-border/30 text-muted-foreground hover:text-foreground hover:border-border font-bold text-sm transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Inline credibility button (replaces old PartnerCredibility embed in card)
function PartnerCredibilityButton({ partyId }: { partyId: number }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (score !== null) {
      setOpen(!open);
      return;
    }
    setOpen(true);
    setLoading(true);
    try {
      const res = await fetch(`/api/credibility/partner?party_id=${partyId}`);
      const data = await res.json();
      if (data.summary?.score != null) setScore(data.summary.score);
      else setError("No data");
    } catch {
      setError("Failed");
    } finally {
      setLoading(false);
    }
  };

  const scoreColor = score === null
    ? ""
    : score >= 70
    ? "text-emerald-400"
    : score >= 40
    ? "text-amber-400"
    : "text-rose-400";

  return (
    <button
      type="button"
      onClick={load}
      class="flex items-center gap-1.5 py-2.5 px-3 rounded-full text-xs font-bold border border-border/30 hover:border-primary/30 hover:text-foreground text-muted-foreground transition-colors"
      title="Load credibility score"
    >
      <svg
        class="w-3.5 h-3.5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
        />
      </svg>
      {loading
        ? "..."
        : score !== null
        ? <span class={scoreColor}>{score}%</span>
        : error
        ? "N/A"
        : "Trust"}
    </button>
  );
}
