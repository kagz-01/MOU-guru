import { useEffect, useRef, useState } from "preact/hooks";

type SearchResult = {
  mou: {
    mou_id: string;
    title: string;
    reference_no: string;
    description: string;
    status: string;
    start_date: string;
    end_date: string;
    governing_law: string;
  };
  relevance_score: number;
  matched_reason: string;
};

type SearchResponse = {
  query: string;
  results: SearchResult[];
  total: number;
  error?: string;
};

const statusColors: Record<string, string> = {
  Active: "text-emerald-400 border-emerald-500/50 bg-emerald-500/10",
  Draft: "text-amber-400 border-amber-500/50 bg-amber-500/10",
  "Pending Approval": "text-amber-400 border-amber-500/50 bg-amber-500/10",
  Expired: "text-rose-400 border-rose-500/50 bg-rose-500/10",
  Terminated: "text-rose-600 border-rose-700/50 bg-rose-700/10",
};

const EXAMPLE_QUERIES = [
  "data sharing with government bodies",
  "technology transfer agreements expiring soon",
  "MOUs with foreign governing law",
  "research partnerships with confidentiality clauses",
];

interface Props {
  /** If true, renders inline (page mode). If false, renders as modal (default). */
  inline?: boolean;
}

export default function SearchCenter({ inline = false }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut: Ctrl/Cmd + K to open
  useEffect(() => {
    if (inline) return;
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === "Escape") setOpen(false);
    };
    globalThis.addEventListener("keydown", handler);
    return () => globalThis.removeEventListener("keydown", handler);
  }, [inline]);

  // Focus input when modal opens
  useEffect(() => {
    if (open || inline) {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open, inline]);

  // Lock body scroll when open
  useEffect(() => {
    if (inline) return;
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open, inline]);

  const runSearch = async (q: string) => {
    if (!q.trim() || q.trim().length < 3) return;
    setIsSearching(true);
    setResponse(null);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q.trim())}`);
      const data: SearchResponse = await res.json();
      setResponse(data);
    } catch {
      setResponse({
        query: q,
        results: [],
        total: 0,
        error: "Search failed. Check your connection.",
      });
    } finally {
      setIsSearching(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter") runSearch(query);
  };

  const handleExample = (example: string) => {
    setQuery(example);
    runSearch(example);
  };

  const resetSearch = () => {
    setResponse(null);
    setQuery("");
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const scoreBar = (score: number) => {
    const pct = Math.round(score * 100);
    const color = pct >= 75
      ? "bg-emerald-500"
      : pct >= 55
      ? "bg-amber-500"
      : "bg-muted-foreground";
    return (
      <div class="flex items-center gap-3">
        <div class="flex-1 h-1 bg-border/50 rounded-full overflow-hidden">
          <div
            class={`h-full ${color} transition-all duration-700 ease-out`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span class="text-[10px] font-black font-mono w-8 text-right text-muted-foreground">
          {pct}%
        </span>
      </div>
    );
  };

  const searchBody = (
    <div class="flex flex-col h-full">
      {/* Search bar */}
      <div class="p-4 border-b border-border/30">
        <div class="relative flex items-center gap-3 rounded-2xl bg-background/60 border border-border/50 focus-within:border-primary/50 focus-within:shadow-[0_0_0_3px_rgba(var(--primary),0.08)] transition-all duration-300 px-4 py-3">
          <svg
            class="w-5 h-5 text-muted-foreground shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width={2}
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
            />
          </svg>
          <input
            ref={inputRef}
            type="text"
            id="search-center-input"
            value={query}
            onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
            onKeyDown={handleKeyDown}
            placeholder='Search agreements by meaning, e.g. "data sharing with ministry"'
            class="flex-1 bg-transparent text-sm focus:outline-none placeholder:text-muted-foreground/50 text-foreground"
          />
          {query && (
            <button
              type="button"
              onClick={resetSearch}
              class="shrink-0 text-muted-foreground hover:text-foreground transition-colors p-1"
              aria-label="Clear search"
            >
              <svg
                class="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width={2.5}
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}
          <button
            type="button"
            onClick={() => runSearch(query)}
            disabled={isSearching || query.trim().length < 3}
            class="shrink-0 px-5 py-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs uppercase tracking-wider rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-sm shadow-primary/20"
          >
            {isSearching
              ? (
                <span class="flex items-center gap-1.5">
                  <svg
                    class="w-3 h-3 animate-spin"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      class="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      stroke-width="4"
                    />
                    <path
                      class="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  Searching
                </span>
              )
              : "Search"}
          </button>
        </div>

        {/* Searching progress bar */}
        {isSearching && (
          <div class="h-0.5 mt-2 rounded-full bg-border overflow-hidden">
            <div class="h-full bg-primary animate-pulse w-3/4 rounded-full" />
          </div>
        )}
      </div>

      {/* Content area */}
      <div class="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {/* Initial state: example queries */}
        {!response && !isSearching && (
          <div class="space-y-4 animate-fade-in">
            <div>
              <p class="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60 mb-3">
                AI-powered semantic search · try asking in plain English
              </p>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {EXAMPLE_QUERIES.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => handleExample(ex)}
                    class="text-left text-xs px-4 py-3 rounded-xl border border-border/30 bg-background/30 text-muted-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-primary transition-all duration-200 font-medium group"
                  >
                    <span class="mr-2 opacity-50 group-hover:opacity-100">
                      ↗
                    </span>
                    {ex}
                  </button>
                ))}
              </div>
            </div>

            {/* Shortcut hint */}
            {!inline && (
              <div class="flex items-center justify-center gap-2 pt-4 border-t border-border/20">
                <span class="text-[10px] text-muted-foreground/50">Press</span>
                <kbd class="px-1.5 py-0.5 text-[9px] font-mono bg-border/30 rounded border border-border/40">
                  ESC
                </kbd>
                <span class="text-[10px] text-muted-foreground/50">
                  to close ·
                </span>
                <kbd class="px-1.5 py-0.5 text-[9px] font-mono bg-border/30 rounded border border-border/40">
                  ⌘K
                </kbd>
                <span class="text-[10px] text-muted-foreground/50">
                  to reopen
                </span>
              </div>
            )}
          </div>
        )}

        {/* Error state */}
        {response?.error && (
          <div class="p-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400 text-sm font-bold animate-fade-in">
            {response.error}
          </div>
        )}

        {/* Results */}
        {response && !response.error && (
          <div class="space-y-3 animate-fade-in">
            <div class="flex justify-between items-center">
              <div>
                <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  Results for
                </p>
                <p class="font-serif text-base font-bold mt-0.5">
                  "{response.query}"
                </p>
              </div>
              <div class="text-right">
                <p class="text-xl font-black">{response.results.length}</p>
                <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  of {response.total} MOUs
                </p>
              </div>
            </div>

            {response.results.length === 0
              ? (
                <div class="py-12 text-center">
                  <p class="font-serif text-lg text-muted-foreground">
                    No matching agreements found.
                  </p>
                  <p class="text-xs text-muted-foreground mt-2 uppercase tracking-wider">
                    Try rephrasing your query.
                  </p>
                </div>
              )
              : (
                <div class="space-y-3">
                  {response.results.map((result, i) => {
                    const statusStyle = statusColors[result.mou.status] ??
                      "text-muted-foreground border-border bg-border/10";
                    return (
                      <a
                        key={result.mou.mou_id}
                        href={`/mou/${result.mou.mou_id}`}
                        class="block p-5 rounded-2xl bg-background/40 border border-border/30 hover:border-primary/40 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/8 transition-all duration-300 group"
                      >
                        <div class="flex items-start justify-between gap-4">
                          <div class="flex-1 min-w-0 space-y-1.5">
                            <div class="flex items-center gap-2 flex-wrap">
                              <span class="text-[9px] font-black font-mono text-muted-foreground/60">
                                #{i + 1}
                              </span>
                              <span
                                class={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 border rounded-full ${statusStyle}`}
                              >
                                {result.mou.status}
                              </span>
                              <span class="text-[9px] font-mono text-muted-foreground/60">
                                REF: {result.mou.reference_no}
                              </span>
                            </div>
                            <h3 class="text-sm font-serif font-bold group-hover:text-primary transition-colors truncate">
                              {result.mou.title}
                            </h3>
                            {result.mou.description && (
                              <p class="text-xs text-muted-foreground line-clamp-1 leading-relaxed">
                                {result.mou.description}
                              </p>
                            )}
                            <p class="text-[9px] text-muted-foreground/60 uppercase tracking-wider">
                              {result.matched_reason}
                            </p>
                          </div>
                          <div class="shrink-0 w-28 space-y-1">
                            <p class="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
                              Relevance
                            </p>
                            {scoreBar(result.relevance_score)}
                          </div>
                        </div>
                      </a>
                    );
                  })}
                </div>
              )}

            <div class="pt-2 text-right">
              <button
                type="button"
                onClick={resetSearch}
                class="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
              >
                ← Clear & Search Again
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // ── INLINE MODE (for the /search page) ───────────────────────────────────
  if (inline) {
    return (
      <div class="rounded-3xl border border-border/30 bg-background/50 backdrop-blur-xl overflow-hidden shadow-2xl">
        {searchBody}
      </div>
    );
  }

  // ── TRIGGER BUTTON + MODAL MODE (for the header) ─────────────────────────
  return (
    <>
      {/* Trigger Button */}
      <button
        type="button"
        id="search-center-trigger"
        onClick={() => setOpen(true)}
        class="group flex items-center gap-3 w-full max-w-sm px-4 py-2 rounded-xl border border-border/40 bg-background/40 hover:border-primary/40 hover:bg-primary/5 transition-all duration-200 text-muted-foreground"
        aria-label="Open Search Center"
      >
        <svg
          class="w-4 h-4 shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width={2}
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
          />
        </svg>
        <span class="text-sm flex-1 text-left truncate">
          Search agreements...
        </span>
        <kbd class="hidden sm:inline-block text-[9px] font-mono px-1.5 py-0.5 rounded border border-border/40 bg-border/20 text-muted-foreground/60 shrink-0">
          ⌘K
        </kbd>
      </button>

      {/* Modal Overlay */}
      {open && (
        <div
          class="fixed inset-0 z-[60] flex items-start justify-center pt-[10vh] animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          {/* Backdrop */}
          <div class="absolute inset-0 bg-background/80 backdrop-blur-md" />

          {/* Modal Panel */}
          <div
            class="relative z-10 w-full max-w-2xl mx-4 rounded-3xl border border-border/40 bg-background/95 backdrop-blur-2xl shadow-[0_32px_80px_rgba(0,0,0,0.4)] overflow-hidden"
            style={{
              maxHeight: "75vh",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Modal header */}
            <div class="flex items-center justify-between px-6 py-4 border-b border-border/20">
              <div class="flex items-center gap-2">
                <div class="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                <p class="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground">
                  Search Centre · AI Semantic
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                class="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-border/30 transition-colors"
                aria-label="Close search"
              >
                <svg
                  class="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width={2.5}
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {searchBody}
          </div>
        </div>
      )}
    </>
  );
}
