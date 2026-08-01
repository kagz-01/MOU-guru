import { useEffect, useRef, useState } from "preact/hooks";

type Comment = {
  comment_id: string;
  user_name: string;
  comment_text: string;
  clause_reference: string;
  created_at: string;
  status?: string;
  author_party_id?: string | null;
  recipient_party_ids?: string[] | null;
  parent_comment_id?: string | null;
  parent?: Comment | null;
};

type PresenceUser = {
  user_name: string;
  party_id?: string | null;
  is_typing: boolean;
  last_seen_at: string;
};

export default function MouComments(
  { mouId, _currentUserId, currentPartyId }: {
    mouId: string;
    _currentUserId?: string;
    currentPartyId?: string;
  },
) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newText, setNewText] = useState("");
  const [selectedClause, setSelectedClause] = useState("general");
  const [isLoading, setIsLoading] = useState(true);
  const [sseConnected, setSseConnected] = useState(false);
  const sseRef = useRef<EventSource | null>(null);
  const [resolvedFilter, setResolvedFilter] = useState<
    "all" | "open" | "resolved"
  >("all");
  const [typingUsers, setTypingUsers] = useState<PresenceUser[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<PresenceUser[]>([]);
  const [replyTo, setReplyTo] = useState<
    {
      commentId: string;
      userName: string;
    } | null
  >(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetchComments();
  }, [mouId]);

  const fetchComments = async () => {
    try {
      const res = await fetch(`/api/mou/${mouId}/comments`);
      if (res.ok) {
        const data: Comment[] = await res.json();
        setComments(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  // ── Real-time SSE listener for chat events ───────────────────────────
  useEffect(() => {
    // Close any existing connection
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }

    const sseUrl = `/api/mou/${mouId}/sign_sse`;
    const es = new EventSource(sseUrl);
    sseRef.current = es;

    es.addEventListener("message", (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        if (data._reaction) {
          // Reaction event — update reactions count (UI-only)
          return;
        }
        if (data.type === "typing") {
          setTypingUsers((prev) => {
            const filtered = prev.filter((u) =>
              u.user_name !== data.party_name
            );
            if (data.is_typing) {
              return [
                ...filtered,
                {
                  user_name: data.party_name || "User",
                  party_id: data.party_id ?? null,
                  is_typing: true,
                  last_seen_at: data.created_at || new Date().toISOString(),
                },
              ];
            }
            return filtered;
          });
          return;
        }
        if (data.type === "presence") {
          setOnlineUsers((prev) => {
            const existing = prev.find(
              (u) => u.user_name === data.party_name,
            );
            if (existing) {
              return prev.map((u) =>
                u.user_name === data.party_name
                  ? { ...u, last_seen_at: data.created_at }
                  : u
              );
            }
            return [
              ...prev,
              {
                user_name: data.party_name || "User",
                party_id: data.party_id ?? null,
                is_typing: false,
                last_seen_at: data.created_at || new Date().toISOString(),
              },
            ];
          });
          return;
        }
        if (data.type === "chat_message") {
          setComments((prev) => {
            const exists = prev.some((c) => c.comment_id === data.comment_id);
            if (exists) return prev;
            return [
              ...prev,
              {
                comment_id: data.comment_id || "",
                user_name: data.party_name || data.author_name || "User",
                comment_text: data.comment_text || "",
                clause_reference: data.clause || selectedClause,
                created_at: data.created_at || new Date().toISOString(),
                status: "open",
                author_party_id: data.author_party_id ?? null,
                recipient_party_ids: data.recipient_party_ids ?? null,
                parent_comment_id: data.parent_comment_id ?? null,
                parent: null,
              } as Comment,
            ];
          });
        }
      } catch {
        // Ignore malformed SSE events
      }
    });

    es.addEventListener("open", () => {
      setSseConnected(true);
    });

    es.addEventListener("error", () => {
      setSseConnected(false);
    });

    return () => {
      es.close();
      sseRef.current = null;
    };
  }, [mouId]);

  // ── Post a new comment ───────────────────────────────────────────────
  const submitComment = async (e: Event) => {
    e.preventDefault();
    if (!newText.trim()) return;

    const trySubmit = async (
      attemptId: number,
    ): Promise<boolean> => {
      // Try with party_id (new authoritative approach)
      const partyId = currentPartyId || null;

      try {
        const res = await fetch(`/api/mou/${mouId}/comments`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: newText,
            clause_reference: selectedClause,
            parent_comment_id: replyTo?.commentId || null,
            party_id: partyId,
          }),
        });

        if (res.ok) {
          setNewText("");
          setReplyTo(null);
          return true;
        }
        if (res.status === 403) {
          console.warn("Not a party on this MOU — comment blocked");
          return false;
        }
        if (res.status === 429) {
          // Rate limited — back off and retry once after delay
          if (attemptId === 0) {
            await new Promise((r) => setTimeout(r, 2000));
            return trySubmit(1);
          }
          return false;
        }
        return false;
      } catch (err) {
        console.error(err);
        return false;
      }
    };

    await trySubmit(0);
  };

  // ── Resolve a comment ─────────────────────────────────────────────────
  const toggleResolve = async (commentId: string) => {
    try {
      const res = await fetch(`/api/mou/${mouId}/comments`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "resolve",
          comment_id: commentId,
        }),
      });
      if (res.ok) {
        setComments((prev) =>
          prev.map((c) =>
            c.comment_id === commentId
              ? { ...c, status: c.status === "resolved" ? "open" : "resolved" }
              : c
          )
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const startReply = (commentId: string, userName: string) => {
    const mention = `@${userName} `;
    setReplyTo({ commentId, userName });
    setNewText((prev) => prev.startsWith(mention) ? prev : `${mention}${prev}`);
  };

  const cancelReply = () => setReplyTo(null);

  // ── Filter comments ───────────────────────────────────────────────────
  const filteredComments = comments.filter((c) => {
    if (resolvedFilter === "resolved") return c.status === "resolved";
    if (resolvedFilter === "open") return c.status !== "resolved";
    return true; // "all"
  });

  // ── Build threaded view ───────────────────────────────────────────────
  const topLevelComments = filteredComments.filter(
    (c) => !c.parent_comment_id || c.parent_comment_id === c.comment_id,
  );
  const repliesByParent: Record<string, Comment[]> = {};
  for (const c of filteredComments) {
    if (c.parent_comment_id && c.parent_comment_id !== c.comment_id) {
      if (!repliesByParent[c.parent_comment_id]) {
        repliesByParent[c.parent_comment_id] = [];
      }
      repliesByParent[c.parent_comment_id].push(c);
    }
  }

  // deno-lint-ignore no-unused-vars
  const escapeHtml = (s: string) =>
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  return (
    <div class="bg-background rounded-[2rem] border border-border/30 backdrop-blur-xl bg-background/40 p-8 shadow-2xl mt-8">
      <div class="flex justify-between items-center mb-4">
        <h3 class="text-2xl font-black font-serif uppercase tracking-tighter border-b-2 border-border pb-2">
          Collaboration Hub
        </h3>
        <div class="flex items-center gap-2">
          <span
            class={`text-[10px] px-2 py-0.5 border uppercase font-mono ${
              sseConnected
                ? "border-green-600 text-green-600"
                : "border-red-600 text-red-600"
            }`}
          >
            {sseConnected ? "● LIVE" : "○ OFFLINE"}
          </span>
        </div>
      </div>

      {/* ── Filter bar ───────────────────────────────────────────── */}
      <div class="flex gap-2 mb-4">
        {(["all", "open", "resolved"] as const).map((f) => (
          <button
            type="button"
            key={f}
            onClick={() => setResolvedFilter(f)}
            class={`text-[10px] px-3 py-1 border-2 uppercase font-bold border-border ${
              resolvedFilter === f
                ? "bg-primary text-background"
                : "bg-transparent"
            }`}
          >
            {f === "all" ? "All" : f === "open" ? "Open" : "Resolved"}
            {f !== "all" && (
              <span class="ml-1 opacity-60">
                ({comments.filter((c) =>
                  f === "resolved"
                    ? c.status === "resolved"
                    : c.status !== "resolved"
                ).length})
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Comments list ────────────────────────────────────────── */}
      <div class="space-y-4 mb-6 max-h-[500px] overflow-y-auto pr-2">
        {isLoading
          ? (
            <p class="text-xs font-bold uppercase tracking-widest text-muted-foreground animate-pulse">
              Loading Messages...
            </p>
          )
          : filteredComments.length === 0
          ? (
            <p class="text-xs italic text-muted-foreground">
              No messages yet. Start the conversation.
            </p>
          )
          : (
            <>
              {topLevelComments.map((c) => (
                <div key={c.comment_id} class="space-y-2">
                  <CommentBubble
                    comment={c}
                    onResolve={toggleResolve}
                    onReply={startReply}
                  />
                  {repliesByParent[c.comment_id]?.map((reply) => (
                    <div
                      key={reply.comment_id}
                      class="ml-8 pl-4 border-l-2 border-border"
                    >
                      <CommentBubble
                        comment={reply}
                        onResolve={toggleResolve}
                        onReply={startReply}
                      />
                    </div>
                  ))}
                </div>
              ))}
            </>
          )}
      </div>

      {/* ── Typing indicator UI ────────────────────────────────────── */}
      {(typingUsers.length > 0 || onlineUsers.length > 0) && (
        <div class="flex gap-3 mb-2 text-[10px] text-muted-foreground uppercase tracking-widest">
          {typingUsers.length > 0 && (
            <span class="text-primary animate-pulse">
              {typingUsers.map((u) => u.user_name).join(", ")} typing...
            </span>
          )}
          {onlineUsers.length > 0 && <span>· {onlineUsers.length} online</span>}
        </div>
      )}

      {replyTo && (
        <div class="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-foreground">
          <span>
            Replying to <strong>{replyTo.userName}</strong>
          </span>
          <button
            type="button"
            onClick={cancelReply}
            class="text-xs uppercase font-bold text-primary hover:underline"
          >
            Cancel
          </button>
        </div>
      )}

      {/* ── Input form ───────────────────────────────────────────── */}
      <form
        onSubmit={submitComment}
        class="border-t-2 border-border pt-4 space-y-3"
      >
        <div class="flex gap-3">
          <select
            value={selectedClause}
            onChange={(e) =>
              setSelectedClause((e.target as HTMLSelectElement).value)}
            class="text-xs p-2 bg-transparent border-2 border-border focus:border-primary outline-none uppercase font-bold shrink-0"
          >
            <option value="general">General</option>
            <option value="description">Overview & Intent</option>
            <option value="governing_law">Governing Law</option>
            <option value="ip_terms">IP Directives</option>
            <option value="renewal_terms">Renewal</option>
            <option value="termination_clause">Termination</option>
          </select>
        </div>
        <div class="flex gap-3">
          <input
            type="text"
            value={newText}
            onInput={(e) => {
              const target = e.target as HTMLInputElement;
              setNewText(target.value);
              // Dispatch typing event
              if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
              }
              fetch(`/api/mou/${mouId}/presence`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "typing", is_typing: true }),
              }).catch(() => {});
              typingTimeoutRef.current = setTimeout(() => {
                fetch(`/api/mou/${mouId}/presence`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "typing", is_typing: false }),
                }).catch(() => {});
              }, 3000);
            }}
            placeholder="Type a message... (@name to mention)"
            maxLength={5000}
            class="flex-1 px-4 py-3 bg-transparent border-2 border-border focus:border-primary outline-none transition-colors text-sm"
          />
          <button
            type="submit"
            class="btn shrink-0"
            disabled={!newText.trim()}
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}

function CommentBubble({
  comment,
  onResolve,
  onReply,
}: {
  comment: Comment;
  onResolve: (id: string) => void;
  onReply: (commentId: string, userName: string) => void;
}) {
  return (
    <div class="p-4 border-2 border-border bg-muted/20">
      <div class="flex justify-between items-center mb-2">
        <div class="flex items-center gap-2">
          <span class="text-[10px] font-black uppercase tracking-widest text-primary">
            {comment.user_name || "Unknown"}
          </span>
          {comment.author_party_id && (
            <span class="text-[9px] px-1.5 py-0.5 border border-border bg-background uppercase font-mono">
              Party #{comment.author_party_id.slice(0, 8)}
            </span>
          )}
          {comment.status === "resolved" && (
            <span class="text-[9px] px-1.5 py-0.5 border border-green-600 bg-green-100 text-green-800 uppercase font-mono">
              resolved
            </span>
          )}
        </div>
        <div class="flex items-center gap-2">
          <span class="text-[9px] text-muted-foreground">
            {new Date(comment.created_at).toLocaleString()}
          </span>
          <button
            type="button"
            onClick={() => onReply(comment.comment_id, comment.user_name)}
            class="text-[9px] px-2 py-0.5 border border-border bg-background hover:bg-muted uppercase font-mono cursor-pointer"
            title="Reply to this comment"
          >
            Reply
          </button>
          <button
            type="button"
            onClick={() => onResolve(comment.comment_id)}
            class="text-[9px] px-2 py-0.5 border border-border bg-background hover:bg-muted uppercase font-mono cursor-pointer"
            title="Toggle resolved"
          >
            {comment.status === "resolved" ? "Reopen" : "Resolve"}
          </button>
        </div>
      </div>
      {comment.status !== "resolved"
        ? (
          <p class="text-sm font-medium whitespace-pre-wrap">
            {comment.comment_text}
          </p>
        )
        : (
          <p class="text-sm font-medium italic text-muted-foreground line-through">
            [resolved] {comment.comment_text}
          </p>
        )}
      {comment.clause_reference && (
        <span class="text-[9px] px-2 py-0.5 border border-border bg-background uppercase font-mono mt-2 inline-block">
          REF: {comment.clause_reference}
        </span>
      )}
    </div>
  );
}
