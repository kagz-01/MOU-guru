import { useEffect, useState } from "preact/hooks";

type Comment = {
  comment_id: string;
  user_name: string;
  comment_text: string;
  clause_reference: string;
  created_at: string;
};

export default function MouComments(
  { mouId, currentUserId }: { mouId: string; currentUserId?: string },
) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newText, setNewText] = useState("");
  const [selectedClause, setSelectedClause] = useState("general");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchComments();
  }, [mouId]);

  const fetchComments = async () => {
    try {
      const res = await fetch(`/api/mou/${mouId}/comments`);
      if (res.ok) {
        setComments(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const submitComment = async (e: Event) => {
    e.preventDefault();
    if (!newText.trim()) return;

    // Use a mock user ID if none is provided for testing purposes
    const userIdToUse = currentUserId || "00000000-0000-0000-0000-000000000000";

    try {
      const res = await fetch(`/api/mou/${mouId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: newText,
          clause_reference: selectedClause,
          user_id: userIdToUse,
        }),
      });

      if (res.ok) {
        setNewText("");
        fetchComments();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div class="bg-background border-4 border-foreground p-8 shadow-[8px_8px_0px_0px_currentColor] mt-8">
      <h3 class="text-2xl font-black font-serif uppercase tracking-tighter mb-6 border-b-2 border-border pb-2">
        Collaboration Hub
      </h3>

      <div class="space-y-6 mb-8 max-h-[400px] overflow-y-auto pr-2">
        {isLoading
          ? (
            <p class="text-xs font-bold uppercase tracking-widest text-muted-foreground animate-pulse">
              Loading Commmunications...
            </p>
          )
          : comments.length === 0
          ? (
            <p class="text-xs italic text-muted-foreground">
              No active discussions for this protocol.
            </p>
          )
          : (
            comments.map((c) => (
              <div
                key={c.comment_id}
                class="p-4 border-2 border-border bg-muted/30"
              >
                <div class="flex justify-between items-center mb-2">
                  <span class="text-[10px] font-black uppercase tracking-widest text-primary">
                    {c.user_name || "Unknown User"}
                  </span>
                  <span class="text-[9px] px-2 py-0.5 border border-border bg-background uppercase font-mono">
                    REF: {c.clause_reference}
                  </span>
                </div>
                <p class="text-sm font-medium">{c.comment_text}</p>
                <div class="text-[9px] text-muted-foreground mt-2 text-right">
                  {new Date(c.created_at).toLocaleString()}
                </div>
              </div>
            ))
          )}
      </div>

      <form
        onSubmit={submitComment}
        class="border-t-2 border-border pt-6 space-y-4"
      >
        <div class="flex gap-4">
          <select
            value={selectedClause}
            onChange={(e) =>
              setSelectedClause((e.target as HTMLSelectElement).value)}
            class="text-xs p-3 bg-transparent border-2 border-border focus:border-primary outline-none uppercase font-bold"
          >
            <option value="general">General Protocol</option>
            <option value="description">Overview & Intent</option>
            <option value="governing_law">Governing Law</option>
            <option value="ip_terms">IP Directives</option>
            <option value="renewal_terms">Renewal Conditions</option>
            <option value="termination_clause">Termination Trigger</option>
          </select>
        </div>
        <div class="flex gap-4">
          <input
            type="text"
            value={newText}
            onChange={(e) => setNewText((e.target as HTMLInputElement).value)}
            placeholder="Transmit observation..."
            class="flex-1 px-4 py-3 bg-transparent border-2 border-border focus:border-primary outline-none transition-colors"
          />
          <button type="submit" class="btn shrink-0">
            Transmit
          </button>
        </div>
      </form>
    </div>
  );
}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
