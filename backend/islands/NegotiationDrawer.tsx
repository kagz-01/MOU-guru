import { useCallback, useEffect, useRef, useState } from "preact/hooks";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
interface Comment {
  comment_id: string;
  mou_id: string;
  user_id: string;
  author_party_id: number | null;
  parent_comment_id: string | null;
  recipient_party_ids: number[] | null;
  clause_reference: string | null;
  comment_text: string;
  created_at: string;
  updated_at?: string;
  author_name: string;
  is_deleted?: boolean;
}

interface NegotiationDrawerProps {
  mouId: string;
  isOpen: boolean;
  onClose: () => void;
  currentPartyId: number | null;
  parties: { party_id: number; name: string; role: string }[];
  sseEvent?: Record<string, unknown> | null;
  onUnreadChange?: (count: number) => void;
}

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────
const MIN_WIDTH = 320;
const MAX_WIDTH = 680;
const DEFAULT_WIDTH = 420;

const CLAUSE_LABELS: Record<string, string> = {
  general: "General",
  description: "Overview & Intent",
  governing_law: "Governing Law",
  ip_terms: "IP Directives",
  renewal_terms: "Renewal",
  termination_clause: "Termination",
};

const AVATAR_COLORS = [
  "bg-violet-500",
  "bg-amber-500",
  "bg-emerald-500",
  "bg-sky-500",
  "bg-rose-500",
  "bg-indigo-500",
  "bg-teal-500",
  "bg-orange-500",
];

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
function getAvatarColor(name: string) {
  return AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
}

function getInitials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDateSeparator(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function isSameDay(a: string, b: string) {
  return new Date(a).toDateString() === new Date(b).toDateString();
}

function scrollToClause(ref: string | null) {
  if (!ref || ref === "general") return;
  const el = document.getElementById(`clause-${ref}`) ??
    document.querySelector(`[data-clause="${ref}"]`);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add(
      "ring-2",
      "ring-primary",
      "ring-offset-2",
      "transition-all",
    );
    setTimeout(
      () =>
        el.classList.remove(
          "ring-2",
          "ring-primary",
          "ring-offset-2",
          "transition-all",
        ),
      2500,
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────
function Avatar({ name }: { name: string }) {
  return (
    <div
      class={`w-7 h-7 rounded-full ${
        getAvatarColor(name)
      } flex items-center justify-center text-[10px] font-black text-white shrink-0 select-none`}
    >
      {getInitials(name)}
    </div>
  );
}

function TypingDots() {
  return (
    <div class="flex gap-1 items-center py-0.5 px-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          class="w-1.5 h-1.5 rounded-full bg-foreground/40 animate-bounce"
          style={{ animationDelay: `${i * 150}ms` }}
        />
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────────────────────
export default function NegotiationDrawer(
  { mouId, isOpen, onClose, currentPartyId, parties, sseEvent, onUnreadChange }:
    NegotiationDrawerProps,
) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [selectedClause, setSelectedClause] = useState("general");

  // 0 = Global, >0 = DM party id
  const [activeTabPartyId, setActiveTabPartyId] = useState<number>(0);

  // Presence
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Read receipts: set of comment_ids the current party has "seen"
  const [seenIds, setSeenIds] = useState<Set<string>>(new Set());

  // Unread badge for FAB
  const [_unread, setUnread] = useState(0);

  // Editing
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  // Resizable drawer
  const [drawerWidth, setDrawerWidth] = useState(DEFAULT_WIDTH);
  const isDragging = useRef(false);
  const dragStartX = useRef(0);
  const dragStartWidth = useRef(DEFAULT_WIDTH);

  const scrollRef = useRef<HTMLDivElement>(null);

  // ── Fetch on open ────────────────────────────────────────────────────────
  useEffect(() => {
    if (isOpen) {
      fetchComments();
      setUnread(0);
      onUnreadChange?.(0);
    }
  }, [isOpen, mouId, currentPartyId]);

  // ── SSE events ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!sseEvent) return;

    if (sseEvent.type === "typing") {
      const name = String(sseEvent.party_name ?? "");
      if (sseEvent.is_typing) {
        setTypingUsers((prev) => prev.includes(name) ? prev : [...prev, name]);
        setTimeout(
          () => setTypingUsers((prev) => prev.filter((u) => u !== name)),
          4000,
        );
      } else {
        setTypingUsers((prev) => prev.filter((u) => u !== name));
      }
      return;
    }

    if (sseEvent.type === "chat_message") {
      const isGlobal = !sseEvent.recipient_party_ids;
      const isToMe = Array.isArray(sseEvent.recipient_party_ids) &&
        currentPartyId !== null &&
        (sseEvent.recipient_party_ids as number[]).includes(currentPartyId);
      const isFromMe = sseEvent.author_party_id === currentPartyId;

      if (isGlobal || isToMe || isFromMe) {
        setComments((prev) => {
          if (prev.some((c) => c.comment_id === String(sseEvent.comment_id))) {
            return prev;
          }
          return [...prev, {
            comment_id: String(sseEvent.comment_id),
            mou_id: mouId,
            user_id: "system",
            author_party_id: Number(sseEvent.author_party_id) || null,
            parent_comment_id: null,
            recipient_party_ids: Array.isArray(sseEvent.recipient_party_ids)
              ? sseEvent.recipient_party_ids as number[]
              : null,
            clause_reference: String(sseEvent.clause ?? ""),
            comment_text: String(sseEvent.comment_text ?? ""),
            created_at: String(sseEvent.created_at ?? new Date().toISOString()),
            author_name: String(sseEvent.party_name ?? "User"),
          }];
        });
        if (!isOpen && !isFromMe) {
          setUnread((n: number) => {
            const next = n + 1;
            onUnreadChange?.(next);
            return next;
          });
        }
      }
    }

    if (sseEvent.type === "message_edited") {
      setComments((prev) =>
        prev.map((c) =>
          c.comment_id === String(sseEvent.comment_id)
            ? {
              ...c,
              comment_text: String(sseEvent.comment_text),
              updated_at: String(sseEvent.updated_at),
            }
            : c
        )
      );
    }

    if (sseEvent.type === "message_deleted") {
      setComments((prev) =>
        prev.map((c) =>
          c.comment_id === String(sseEvent.comment_id)
            ? { ...c, is_deleted: true, comment_text: "" }
            : c
        )
      );
    }
  }, [sseEvent]);

  // ── Mark visible messages as read ────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    const newIds = visibleComments
      .filter((c) =>
        c.author_party_id !== currentPartyId && !seenIds.has(c.comment_id)
      )
      .map((c) => c.comment_id);
    if (newIds.length > 0) {
      setSeenIds((prev) => new Set([...prev, ...newIds]));
    }
  }, [isOpen, comments, activeTabPartyId]);

  // ── Auto-scroll ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [comments, activeTabPartyId, isOpen, typingUsers]);

  // ── Drag-to-resize logic ─────────────────────────────────────────────────
  const onMouseDown = useCallback((e: MouseEvent) => {
    isDragging.current = true;
    dragStartX.current = e.clientX;
    dragStartWidth.current = drawerWidth;
    document.body.style.cursor = "ew-resize";
    document.body.style.userSelect = "none";
  }, [drawerWidth]);

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging.current) return;
      const delta = dragStartX.current - e.clientX;
      const newWidth = Math.min(
        MAX_WIDTH,
        Math.max(MIN_WIDTH, dragStartWidth.current + delta),
      );
      setDrawerWidth(newWidth);
    };
    const onMouseUp = () => {
      isDragging.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    globalThis.addEventListener("mousemove", onMouseMove);
    globalThis.addEventListener("mouseup", onMouseUp);
    return () => {
      globalThis.removeEventListener("mousemove", onMouseMove);
      globalThis.removeEventListener("mouseup", onMouseUp);
    };
  }, []);

  // ── Data fetching ────────────────────────────────────────────────────────
  const fetchComments = async () => {
    try {
      const url = currentPartyId
        ? `/api/mou/${mouId}/comments?party_id=${currentPartyId}`
        : `/api/mou/${mouId}/comments`;
      const res = await fetch(url);
      if (res.ok) setComments(await res.json());
    } catch (err) {
      console.error("Failed to fetch comments", err);
    }
  };

  // ── Typing events ────────────────────────────────────────────────────────
  const sendTypingEvent = (isTyping: boolean) => {
    fetch(`/api/mou/${mouId}/presence`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "typing", is_typing: isTyping }),
    }).catch(() => {});
  };

  const handleInput = (val: string) => {
    setInputText(val);
    sendTypingEvent(true);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => sendTypingEvent(false), 3000);
  };

  // ── Send message ─────────────────────────────────────────────────────────
  const sendMessage = async () => {
    if (!inputText.trim()) return;
    setIsSending(true);
    sendTypingEvent(false);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    try {
      const res = await fetch(`/api/mou/${mouId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: inputText,
          author_party_id: currentPartyId,
          recipient_party_ids: activeTabPartyId !== 0
            ? [activeTabPartyId]
            : null,
          clause_reference: selectedClause,
        }),
      });
      if (res.ok) setInputText("");
    } catch (err) {
      console.error("Failed to send message", err);
    } finally {
      setIsSending(false);
    }
  };

  // ── Edit message ─────────────────────────────────────────────────────────
  const startEdit = (c: Comment) => {
    setEditingId(c.comment_id);
    setEditText(c.comment_text);
  };

  const submitEdit = async (commentId: string) => {
    if (!editText.trim()) return;
    try {
      await fetch(`/api/mou/${mouId}/comments`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "edit",
          comment_id: commentId,
          text: editText,
        }),
      });
      setComments((prev) =>
        prev.map((c) =>
          c.comment_id === commentId
            ? {
              ...c,
              comment_text: editText,
              updated_at: new Date().toISOString(),
            }
            : c
        )
      );
    } catch (err) {
      console.error(err);
    } finally {
      setEditingId(null);
      setEditText("");
    }
  };

  // ── Delete message ───────────────────────────────────────────────────────
  const deleteMessage = async (commentId: string) => {
    try {
      await fetch(`/api/mou/${mouId}/comments`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", comment_id: commentId }),
      });
      setComments((prev) =>
        prev.map((c) =>
          c.comment_id === commentId
            ? { ...c, is_deleted: true, comment_text: "" }
            : c
        )
      );
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen) return null;

  // ── Filtered view ────────────────────────────────────────────────────────
  const visibleComments = comments.filter((c) => {
    if (activeTabPartyId === 0) {
      return !c.recipient_party_ids || c.recipient_party_ids.length === 0;
    }
    const isSentToTab = c.recipient_party_ids?.includes(activeTabPartyId);
    const isSentByTab = c.author_party_id === activeTabPartyId &&
      currentPartyId !== null &&
      c.recipient_party_ids?.includes(currentPartyId);
    return isSentToTab || isSentByTab;
  });

  const otherParties = parties.filter((p) => p.party_id !== currentPartyId);
  const myName = parties.find((p) => p.party_id === currentPartyId)?.name ?? "";
  const activePartyName = parties.find((p) => p.party_id === activeTabPartyId)
    ?.name;

  return (
    <>
      {/* ── Backdrop ──────────────────────────────────────────────────── */}
      <div
        class="fixed inset-0 bg-black/25 backdrop-blur-md z-40 animate-fade-in"
        onClick={onClose}
      />

      {/* ── Drawer ────────────────────────────────────────────────────── */}
      <div
        class="fixed inset-y-0 right-0 z-50 flex flex-col shadow-2xl animate-slide-in-right"
        style={{ width: `${drawerWidth}px` }}
      >
        {/* Glass background */}
        <div class="absolute inset-0 bg-background/65 backdrop-blur-2xl border-l border-border/20 rounded-l-3xl" />

        {/* ── Drag handle (resize) ─────────────────────────────────── */}
        <div
          class="absolute left-0 inset-y-0 w-1.5 cursor-ew-resize z-10 group hover:w-2 transition-all rounded-l-3xl"
          onMouseDown={onMouseDown}
        >
          <div class="absolute left-0 inset-y-0 w-full bg-primary/0 group-hover:bg-primary/25 transition-colors rounded-l-3xl" />
          <div class="absolute top-1/2 left-0 -translate-y-1/2 w-1 h-10 rounded-full bg-border/40 group-hover:bg-primary/50 transition-colors" />
        </div>

        <div class="relative flex flex-col h-full">
          {/* ── Header ────────────────────────────────────────────────── */}
          <div class="px-5 pt-5 pb-4 border-b border-border/15 flex justify-between items-center shrink-0">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-2xl bg-primary/15 backdrop-blur-sm flex items-center justify-center text-xl shrink-0">
                💬
              </div>
              <div>
                <h3 class="font-bold text-base tracking-tight">
                  Negotiation Desk
                </h3>
                <p class="text-[11px] text-muted-foreground">
                  {activeTabPartyId === 0
                    ? `${parties.length} parties · Global thread`
                    : `🔒 Private with ${activePartyName}`}
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-[9px] text-foreground/30 font-mono hidden md:block">
                ↔ drag to resize
              </span>
              <button
                type="button"
                onClick={onClose}
                class="w-8 h-8 rounded-xl bg-foreground/5 hover:bg-foreground/10 flex items-center justify-center text-muted-foreground hover:text-foreground transition-all text-sm"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
          </div>

          {/* ── Tab Bar ───────────────────────────────────────────────── */}
          <div class="flex overflow-x-auto no-scrollbar border-b border-border/15 shrink-0 px-3 pt-1 gap-0.5">
            <button
              type="button"
              onClick={() => setActiveTabPartyId(0)}
              class={`whitespace-nowrap px-3.5 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 ${
                activeTabPartyId === 0
                  ? "border-primary text-primary bg-primary/8"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:bg-foreground/4"
              }`}
            >
              🌐 Global
            </button>
            {otherParties.map((p) => (
              <button
                type="button"
                key={p.party_id}
                onClick={() => setActiveTabPartyId(p.party_id)}
                class={`whitespace-nowrap px-3.5 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 ${
                  activeTabPartyId === p.party_id
                    ? "border-primary text-primary bg-primary/8"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-foreground/4"
                }`}
              >
                🔒 {p.name}
              </button>
            ))}
          </div>

          {/* ── Clause filter ─────────────────────────────────────────── */}
          <div class="px-4 py-2.5 shrink-0 border-b border-border/10">
            <div class="flex items-center gap-2">
              <span class="text-[10px] font-bold uppercase tracking-widest text-foreground/35 shrink-0">
                Topic
              </span>
              <select
                value={selectedClause}
                onChange={(e) =>
                  setSelectedClause((e.target as HTMLSelectElement).value)}
                class="flex-1 text-xs px-2.5 py-1.5 rounded-lg bg-background/50 border border-border/25 focus:outline-none focus:ring-2 focus:ring-primary/35 transition-all backdrop-blur-sm cursor-pointer text-foreground/80"
              >
                {Object.entries(CLAUSE_LABELS).map(([v, label]) => (
                  <option key={v} value={v}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* ── Messages ──────────────────────────────────────────────── */}
          <div
            ref={scrollRef}
            class="flex-1 overflow-y-auto p-4 space-y-0.5 scroll-smooth"
          >
            {visibleComments.length === 0
              ? (
                <div class="h-full flex flex-col items-center justify-center text-muted-foreground/40 gap-3">
                  <div class="w-16 h-16 rounded-2xl bg-foreground/5 flex items-center justify-center text-3xl">
                    📭
                  </div>
                  <p class="text-sm font-medium">No messages yet</p>
                  <p class="text-xs text-center max-w-[200px] leading-relaxed">
                    {activeTabPartyId === 0
                      ? "Start the global negotiation"
                      : `Start a private chat with ${activePartyName}`}
                  </p>
                </div>
              )
              : (
                <>
                  {visibleComments.map((c, i) => {
                    const isMine = currentPartyId !== null &&
                      c.author_party_id === currentPartyId;
                    const prevMsg = visibleComments[i - 1];
                    const nextMsg = visibleComments[i + 1];
                    const showDateSep = !prevMsg ||
                      !isSameDay(prevMsg.created_at, c.created_at);
                    const showAvatar = !prevMsg ||
                      prevMsg.author_party_id !== c.author_party_id ||
                      showDateSep;
                    const isLastInGroup = !nextMsg ||
                      nextMsg.author_party_id !== c.author_party_id;
                    const isEditing = editingId === c.comment_id;
                    const isRead = seenIds.has(c.comment_id) && isMine;

                    return (
                      <div key={c.comment_id} class="group">
                        {showDateSep && (
                          <div class="flex items-center gap-3 my-5">
                            <div class="flex-1 h-px bg-border/15" />
                            <span class="text-[10px] font-semibold uppercase tracking-widest text-foreground/25 px-2">
                              {formatDateSeparator(c.created_at)}
                            </span>
                            <div class="flex-1 h-px bg-border/15" />
                          </div>
                        )}

                        <div
                          class={`flex gap-2 ${
                            isMine ? "flex-row-reverse" : "flex-row"
                          } items-end ${showAvatar ? "mt-3" : "mt-0.5"}`}
                        >
                          {/* Avatar (only on last in group for received) */}
                          {!isMine
                            ? isLastInGroup
                              ? <Avatar name={c.author_name} />
                              : <div class="w-7 shrink-0" />
                            : null}

                          <div
                            class={`flex flex-col gap-0.5 max-w-[82%] ${
                              isMine ? "items-end" : "items-start"
                            }`}
                          >
                            {/* Author name */}
                            {showAvatar && !isMine && (
                              <span class="text-[11px] font-semibold text-muted-foreground px-1">
                                {c.author_name}
                              </span>
                            )}

                            {/* Edit mode */}
                            {isEditing
                              ? (
                                <div class="w-full space-y-2">
                                  <textarea
                                    class="w-full px-3 py-2 rounded-xl bg-background/60 border border-primary/40 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
                                    rows={2}
                                    value={editText}
                                    onInput={(e) =>
                                      setEditText(
                                        (e.target as HTMLTextAreaElement).value,
                                      )}
                                  />
                                  <div class="flex gap-2 justify-end">
                                    <button
                                      type="button"
                                      class="text-xs px-3 py-1 rounded-lg bg-foreground/10 hover:bg-foreground/15 transition-colors"
                                      onClick={() => {
                                        setEditingId(null);
                                        setEditText("");
                                      }}
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      class="text-xs px-3 py-1 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                                      onClick={() => submitEdit(c.comment_id)}
                                    >
                                      Save
                                    </button>
                                  </div>
                                </div>
                              )
                              : (
                                <>
                                  {/* Bubble */}
                                  <div
                                    class={`relative rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
                                      c.is_deleted
                                        ? "bg-foreground/5 border border-border/20 text-foreground/30 italic"
                                        : isMine
                                        ? "bg-primary text-primary-foreground rounded-tr-sm"
                                        : "bg-background/50 backdrop-blur-sm border border-border/15 text-foreground rounded-tl-sm"
                                    }`}
                                  >
                                    {c.is_deleted
                                      ? "Message deleted"
                                      : c.comment_text}

                                    {/* Clause deep-link */}
                                    {!c.is_deleted && c.clause_reference &&
                                      c.clause_reference !== "general" && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          scrollToClause(c.clause_reference)}
                                        class={`mt-1.5 flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full transition-opacity opacity-50 hover:opacity-100 ${
                                          isMine
                                            ? "bg-primary-foreground/20 text-primary-foreground"
                                            : "bg-primary/10 text-primary"
                                        }`}
                                        title="Jump to this clause in the document"
                                      >
                                        <span>📌</span>
                                        <span>
                                          {CLAUSE_LABELS[c.clause_reference] ??
                                            c.clause_reference}
                                        </span>
                                      </button>
                                    )}

                                    {/* Edit / Delete actions (mine only) */}
                                    {isMine && !c.is_deleted && (
                                      <div
                                        class={`absolute ${
                                          isMine
                                            ? "left-0 -translate-x-full"
                                            : "right-0 translate-x-full"
                                        } top-0 pl-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1`}
                                      >
                                        <button
                                          type="button"
                                          onClick={() => startEdit(c)}
                                          class="w-6 h-6 rounded-lg bg-background/60 border border-border/20 backdrop-blur-sm flex items-center justify-center text-[10px] hover:bg-background/80 transition-colors"
                                          title="Edit"
                                        >
                                          ✏️
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            deleteMessage(c.comment_id)}
                                          class="w-6 h-6 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-[10px] hover:bg-rose-500/20 transition-colors"
                                          title="Delete"
                                        >
                                          🗑
                                        </button>
                                      </div>
                                    )}
                                  </div>

                                  {/* Timestamp + edited + read receipts */}
                                  <div
                                    class={`flex items-center gap-1.5 px-1 ${
                                      isMine ? "flex-row-reverse" : ""
                                    }`}
                                  >
                                    <span class="text-[9px] text-foreground/25">
                                      {formatTime(c.created_at)}
                                    </span>
                                    {c.updated_at && !c.is_deleted && (
                                      <span class="text-[9px] text-foreground/25 italic">
                                        edited
                                      </span>
                                    )}
                                    {/* Read receipt for sent messages */}
                                    {isMine && isLastInGroup && (
                                      <span
                                        class={`text-[9px] font-bold ${
                                          isRead
                                            ? "text-primary"
                                            : "text-foreground/25"
                                        }`}
                                      >
                                        {isRead ? "✓✓" : "✓"}
                                      </span>
                                    )}
                                  </div>
                                </>
                              )}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Typing bubble */}
                  {typingUsers.filter((u) => u !== myName).length > 0 && (
                    <div class="flex items-end gap-2 mt-3">
                      <div class="w-7 h-7 rounded-full bg-foreground/10 flex items-center justify-center text-xs shrink-0">
                        ✍️
                      </div>
                      <div class="bg-background/50 backdrop-blur-sm border border-border/15 rounded-2xl rounded-tl-sm px-3.5 py-2.5 shadow-sm">
                        <TypingDots />
                        <span class="text-[9px] text-foreground/30 block mt-1">
                          {typingUsers.filter((u) => u !== myName).join(", ")}
                          {" "}
                          typing…
                        </span>
                      </div>
                    </div>
                  )}
                </>
              )}
          </div>

          {/* ── Input ─────────────────────────────────────────────────── */}
          <div class="p-4 border-t border-border/15 shrink-0">
            {activeTabPartyId !== 0 && (
              <div class="flex items-center gap-1.5 mb-2 text-[9px] text-amber-400/70">
                <span>🔒</span>
                <span>
                  Private — only visible to you and {activePartyName}.
                </span>
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              class="flex gap-2 items-end"
            >
              <div class="flex-1">
                <textarea
                  value={inputText}
                  onInput={(e) =>
                    handleInput((e.target as HTMLTextAreaElement).value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder={activeTabPartyId === 0
                    ? "Message everyone… (↵ to send, ⇧↵ newline)"
                    : `Private message to ${activePartyName}…`}
                  rows={1}
                  maxLength={5000}
                  disabled={isSending ||
                    (!currentPartyId && activeTabPartyId !== 0)}
                  class="w-full resize-none rounded-2xl bg-background/50 border border-border/25 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/35 transition-all backdrop-blur-sm disabled:opacity-40 placeholder:text-foreground/25 max-h-36"
                />
              </div>
              <button
                type="submit"
                disabled={isSending || !inputText.trim()}
                class="w-10 h-10 bg-primary text-primary-foreground rounded-2xl flex items-center justify-center disabled:opacity-35 hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 shrink-0 active:scale-95"
                aria-label="Send"
              >
                {isSending ? "…" : "↑"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
