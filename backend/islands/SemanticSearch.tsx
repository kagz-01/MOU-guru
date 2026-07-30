import { useRef, useState } from "preact/hooks";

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
  Active: "text-emerald-400 border-emerald-500",
  Draft: "text-amber-400 border-amber-500",
  "Pending Approval": "text-amber-400 border-amber-500",
  Expired: "text-rose-400 border-rose-500",
  Terminated: "text-rose-600 border-rose-700",
};

const EXAMPLE_QUERIES = [
  "data sharing with government bodies",
  "technology transfer agreements expiring soon",
  "MOUs with foreign governing law",
  "research partnerships with confidentiality clauses",
];

export default function SemanticSearch() {
  const [query, setQuery] = useState("");
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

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

  const scoreBar = (score: number) => {
    const pct = Math.round(score * 100);
    const color = pct >= 75
      ? "bg-emerald-500"
      : pct >= 55
      ? "bg-amber-500"
      : "bg-muted-foreground";
    return (
      <div class="flex items-center gap-3">
        <div class="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
          <div
            class={`h-full ${color} transition-all duration-700`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span class="text-[10px] font-black font-mono w-8 text-right">
          {pct}%
        </span>
      </div>
    );
  };

  return (
    <div class="space-y-8">
      {/* Search Input */}
      <div class="relative group">
        <div class="absolute -inset-1 bg-gradient-to-r from-primary/10 to-accent/10 rounded-[2rem] blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
        <div class="relative flex items-center p-2.5 rounded-[2rem] bg-background/50 backdrop-blur-2xl border border-border/40 shadow-[0_8px_32px_rgba(0,0,0,0.12)] focus-within:border-primary/50 focus-within:shadow-[0_8px_32px_rgba(var(--primary),0.2)] transition-all duration-500">
          <div class="flex items-center pl-5 text-muted-foreground shrink-0">
            <svg
              class="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width={2.5}
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
              />
            </svg>
          </div>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
            onKeyDown={handleKeyDown}
            placeholder='e.g. "data sharing agreements with government bodies"'
            class="flex-1 px-4 py-3 bg-transparent text-lg font-serif focus:outline-none placeholder:text-muted-foreground/50"
          />
          <button
            type="button"
            onClick={() => runSearch(query)}
            disabled={isSearching || query.trim().length < 3}
            class="shrink-0 px-8 py-3 bg-primary hover:bg-primary/90 text-primary-foreground font-bold uppercase tracking-wider text-sm rounded-xl transition-all shadow-lg shadow-primary/20 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isSearching ? "..." : "Search"}
          </button>
        </div>

        {/* Searching pulse */}
        {isSearching && (
          <div class="absolute bottom-0 left-0 h-1 bg-primary animate-pulse w-full" />
        )}
      </div>

      {/* Example queries */}
      {!response && !isSearching && (
        <div class="space-y-3 animate-fade-in">
          <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
            Try asking:
          </p>
          <div class="flex flex-wrap gap-3">
            {EXAMPLE_QUERIES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => handleExample(ex)}
                class="text-xs px-4 py-2 rounded-full border border-border/40 bg-background/30 backdrop-blur-sm text-muted-foreground hover:border-primary/50 hover:bg-primary/5 hover:text-primary transition-colors font-medium"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Error */}
      {response?.error && (
        <div class="p-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 backdrop-blur-md text-rose-400 text-sm font-bold uppercase tracking-wider animate-fade-in">
          {response.error}
        </div>
      )}

      {/* Results */}
      {response && !response.error && (
        <div class="space-y-6 animate-fade-in">
          {/* Meta row */}
          <div class="flex justify-between items-center border-b-2 border-border pb-4">
            <div>
              <p class="text-xs font-black uppercase tracking-widest text-muted-foreground">
                Results for
              </p>
              <p class="font-serif text-lg font-bold mt-0.5">
                "{response.query}"
              </p>
            </div>
            <div class="text-right">
              <p class="text-2xl font-black">{response.results.length}</p>
              <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                of {response.total} MOUs
              </p>
            </div>
          </div>

          {response.results.length === 0
            ? (
              <div class="py-16 text-center">
                <p class="font-serif text-xl text-muted-foreground">
                  No matching agreements found.
                </p>
                <p class="text-xs text-muted-foreground mt-2 uppercase tracking-wider">
                  Try rephrasing your query.
                </p>
              </div>
            )
            : (
              <div class="space-y-4">
                {response.results.map((result, i) => {
                  const statusStyle = statusColors[result.mou.status] ??
                    "text-muted-foreground border-border";
                  return (
                    <a
                      key={result.mou.mou_id}
                      href={`/mou/${result.mou.mou_id}`}
                      class="relative block p-7 rounded-[2rem] bg-background/40 backdrop-blur-xl border border-border/30 hover:border-primary/40 hover:-translate-y-1 hover:shadow-2xl hover:shadow-primary/10 transition-all duration-500 overflow-hidden group"
                    >
                      <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                      <div class="relative z-10 flex flex-col md:flex-row md:items-start justify-between gap-6">
                        {/* Left: MOU info */}
                        <div class="flex-1 space-y-2">
                          <div class="flex items-center gap-3 flex-wrap">
                            <span class="text-[10px] font-black font-mono text-muted-foreground">
                              #{i + 1}
                            </span>
                            <span
                              class={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 border rounded-full ${statusStyle}`}
                            >
                              {result.mou.status}
                            </span>
                            <span class="text-[9px] font-mono text-muted-foreground">
                              REF: {result.mou.reference_no}
                            </span>
                          </div>
                          <h3 class="text-xl font-serif font-bold group-hover:text-primary transition-colors">
                            {result.mou.title}
                          </h3>
                          {result.mou.description && (
                            <p class="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                              {result.mou.description}
                            </p>
                          )}
                          <p class="text-[10px] text-muted-foreground uppercase tracking-wider">
                            {result.matched_reason}
                          </p>
                        </div>

                        {/* Right: Relevance score */}
                        <div class="md:w-40 shrink-0 space-y-2">
                          <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                            Relevance
                          </p>
                          {scoreBar(result.relevance_score)}
                          <p class="text-[10px] text-right font-mono text-muted-foreground">
                            {result.mou.governing_law || "Law N/A"}
                          </p>
                        </div>
                      </div>
                    </a>
                  );
                })}
              </div>
            )}

          {/* Search again */}
          <div class="pt-4 text-right">
            <button
              type="button"
              onClick={() => {
                setResponse(null);
                setQuery("");
                inputRef.current?.focus();
              }}
              class="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
            >
              ← Clear & Search Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
