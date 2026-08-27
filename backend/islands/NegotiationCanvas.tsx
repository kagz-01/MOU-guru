import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "preact/hooks";
import {
  CheckCircle,
  HelpCircle,
  Info,
  MessageSquare,
  Zap,
} from "lucide-preact";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
interface Message {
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
  message_type?: string;
  anchor_text?: string | null;
  anchor_offset?: number | null;
  reactions?: Record<string, string[]>;
  status?: string;
  is_pinned?: boolean;
  pinned_at?: string;
  pinned_by?: string;
  priority?: "normal" | "high" | "urgent";
  attachment_url?: string | null;
  attachment_type?: string | null;
  attachment_name?: string | null;
  quoted_message_id?: string | null;
  quoted_message_text?: string | null;
  quoted_message_author?: string | null;
  forwarded_from?: string | null;
  is_task?: boolean;
}

interface AnchorPayload {
  text: string;
  offset: number;
  clauseRef?: string;
}

interface NegotiationCanvasProps {
  mouId: string;
  isOpen: boolean;
  onClose: () => void;
  currentPartyId: number | null;
  parties: { party_id: number; name: string; role: string }[];
  sseEvent?: Record<string, unknown> | null;
  onUnreadChange?: (count: number) => void;
  contentSelector?: string;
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

const MESSAGE_TYPES: { value: string; label: string; icon: any }[] = [
  {
    value: "general",
    label: "General",
    icon: <MessageSquare class="w-3.5 h-3.5" />,
  },
  {
    value: "question",
    label: "Question",
    icon: <HelpCircle class="w-3.5 h-3.5" />,
  },
  {
    value: "action",
    label: "Action Required",
    icon: <Zap class="w-3.5 h-3.5" />,
  },
  {
    value: "decision",
    label: "Decision",
    icon: <CheckCircle class="w-3.5 h-3.5" />,
  },
  { value: "info", label: "Information", icon: <Info class="w-3.5 h-3.5" /> },
];

const QUICK_REACTIONS = ["👍", "👎", "❤️", "🎯", "⚠️", "✅", "❌", "💡"];

const EMOJI_CATEGORIES: Record<string, string[]> = {
  "Smileys": [
    "😀",
    "😃",
    "😄",
    "😁",
    "😆",
    "😅",
    "🤣",
    "😂",
    "🙂",
    "😊",
    "😇",
    "🥰",
    "😍",
    "🤩",
    "😘",
    "😗",
    "😚",
    "😙",
    "🥲",
    "😋",
    "😛",
    "😜",
    "🤪",
    "😝",
    "🤑",
    "🤗",
    "🤭",
    "🤫",
    "🤔",
    "🤐",
    "🤨",
    "😐",
    "😑",
    "😶",
    "😏",
    "😒",
    "🙄",
    "😬",
    "🤥",
  ],
  "Gestures": [
    "👍",
    "👎",
    "👊",
    "✊",
    "🤛",
    "🤜",
    "👏",
    "🙌",
    "👐",
    "🤲",
    "🤝",
    "🙏",
    "✌️",
    "🤞",
    "🤟",
    "🤘",
    "🤙",
    "👈",
    "👉",
    "👆",
    "👇",
    "☝️",
    "💪",
    "🦾",
  ],
  "Hearts": [
    "❤️",
    "🧡",
    "💛",
    "💚",
    "💙",
    "💜",
    "🖤",
    "🤍",
    "🤎",
    "💔",
    "❤️‍🔥",
    "❣️",
    "💕",
    "💞",
    "💓",
    "💗",
    "💖",
    "💘",
    "💝",
  ],
  "Objects": [
    "📌",
    "📎",
    "🔑",
    "🔒",
    "🔓",
    "💰",
    "💎",
    "🔔",
    "📢",
    "📝",
    "📋",
    "📁",
    "📂",
    "📊",
    "📈",
    "📉",
    "🗂️",
    "📅",
    "📆",
    "🗒️",
    "🗓️",
    "⚙️",
    "🔧",
    "🔨",
    "🛠️",
    "⛏️",
  ],
  "Symbols": [
    "✅",
    "❌",
    "⚠️",
    "🔴",
    "🟠",
    "🟡",
    "🟢",
    "🔵",
    "🟣",
    "⚫",
    "⚪",
    "💯",
    "⭕",
    "🔸",
    "🔹",
    "🔶",
    "🔷",
    "🔳",
    "🔲",
    "▪️",
    "▫️",
    "◾",
    "◽",
  ],
  "Flags": ["🏁", "🚩", "🎌", "🏴", "🏳️", "🏳️‍🌈", "🏴‍☠️"],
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

function MessageTypeIcon({ type }: { type: string }) {
  const found = MESSAGE_TYPES.find((t) => t.value === type);
  return <span title={found?.label}>{found?.icon || "💬"}</span>;
}

function PriorityBadge({ priority }: { priority?: string }) {
  if (!priority || priority === "normal") return null;
  return (
    <span
      class={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-full border ${
        priority === "urgent"
          ? "bg-rose-500/20 text-rose-400 border-rose-500/30 animate-pulse"
          : "bg-amber-500/20 text-amber-400 border-amber-500/30"
      }`}
    >
      {priority === "urgent" ? "🚨 URGENT" : "⚡ HIGH"}
    </span>
  );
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

function AnchorChip({ text, onClick }: { text: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      class="inline-flex items-center gap-1 text-[9px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 transition-colors cursor-pointer max-w-[200px] truncate"
      title={`Anchored to: "${text}"`}
    >
      <span>📎</span>
      <span class="truncate">
        "{text.slice(0, 40)}
        {text.length > 40 ? "…" : ""}"
      </span>
    </button>
  );
}

function ReactionBar({
  reactions,
  currentUserId,
  onToggle,
}: {
  reactions: Record<string, string[]>;
  currentUserId: string;
  onToggle: (emoji: string) => void;
}) {
  const entries = Object.entries(reactions).filter(([, users]) =>
    users.length > 0
  );
  if (entries.length === 0) return null;

  return (
    <div class="flex flex-wrap gap-1 mt-1">
      {entries.map(([emoji, users]) => {
        const hasReacted = users.includes(currentUserId);
        return (
          <button
            key={emoji}
            type="button"
            onClick={() => onToggle(emoji)}
            class={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full border transition-colors ${
              hasReacted
                ? "bg-primary/15 border-primary/30 text-primary"
                : "bg-background/50 border-border/20 text-muted-foreground hover:border-border/40"
            }`}
            title={users.join(", ")}
          >
            <span>{emoji}</span>
            <span class="font-bold">{users.length}</span>
          </button>
        );
      })}
    </div>
  );
}

function QuoteChip({ text, author }: { text: string; author: string }) {
  return (
    <div class="mb-1.5 px-2.5 py-1.5 rounded-lg bg-foreground/5 border-l-2 border-primary/40 text-[10px] text-muted-foreground">
      <span class="font-bold text-primary/70">{author}:</span>{" "}
      <span class="italic">
        "{text.slice(0, 80)}
        {text.length > 80 ? "…" : ""}"
      </span>
    </div>
  );
}

function AttachmentPreview(
  { url, type, name }: { url: string; type: string; name: string },
) {
  if (type.startsWith("image/")) {
    return (
      <div class="mt-2 rounded-xl overflow-hidden border border-border/20 max-h-48">
        <img src={url} alt={name} class="w-full h-full object-cover" />
        <div class="px-2 py-1 bg-background/50 text-[9px] text-muted-foreground truncate">
          {name}
        </div>
      </div>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      class="mt-2 flex items-center gap-2 px-3 py-2 rounded-xl bg-foreground/5 border border-border/20 hover:bg-foreground/10 transition-colors text-xs"
    >
      <span>📄</span>
      <span class="truncate">{name}</span>
    </a>
  );
}

function FullEmojiPicker(
  { onSelect, onClose }: {
    onSelect: (emoji: string) => void;
    onClose: () => void;
  },
) {
  const [activeCategory, setActiveCategory] = useState("Smileys");
  const [search, setSearch] = useState("");
  const categories = Object.keys(EMOJI_CATEGORIES);

  const filteredEmojis = search
    ? Object.values(EMOJI_CATEGORIES).flat().filter(() => true)
    : EMOJI_CATEGORIES[activeCategory] || [];

  return (
    <div class="absolute bottom-full right-0 mb-2 w-72 bg-background/95 backdrop-blur-xl border border-border/20 rounded-2xl shadow-2xl z-50 overflow-hidden">
      {/* Search */}
      <div class="p-2 border-b border-border/10">
        <input
          type="text"
          placeholder="Search emoji…"
          value={search}
          onInput={(e) => setSearch((e.target as HTMLInputElement).value)}
          class="w-full text-xs px-3 py-1.5 rounded-lg bg-background/50 border border-border/20 focus:outline-none focus:ring-1 focus:ring-primary/30"
        />
      </div>
      {/* Category tabs */}
      <div class="flex gap-0.5 px-2 pt-1.5 overflow-x-auto no-scrollbar">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setActiveCategory(cat);
              setSearch("");
            }}
            class={`text-[9px] px-2 py-1 rounded-lg whitespace-nowrap transition-colors ${
              activeCategory === cat && !search
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:bg-foreground/5"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>
      {/* Emoji grid */}
      <div class="p-2 grid grid-cols-8 gap-0.5 max-h-40 overflow-y-auto">
        {filteredEmojis.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => {
              onSelect(emoji);
              onClose();
            }}
            class="w-8 h-8 rounded-lg hover:bg-foreground/10 flex items-center justify-center text-base transition-colors"
          >
            {emoji}
          </button>
        ))}
      </div>
      {/* Close */}
      <div class="p-1.5 border-t border-border/10 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          class="text-[9px] text-muted-foreground hover:text-foreground px-2 py-1"
        >
          Close
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────────────────────
export default function NegotiationCanvas(
  {
    mouId,
    isOpen,
    onClose,
    currentPartyId,
    parties,
    sseEvent,
    onUnreadChange,
    contentSelector,
  }: NegotiationCanvasProps,
) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [selectedClause, setSelectedClause] = useState("general");
  const [selectedMessageType, setSelectedMessageType] = useState("general");

  // 0 = Global, >0 = DM party id
  const [activeTabPartyId, setActiveTabPartyId] = useState<number>(0);

  // Presence
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Read receipts
  const [seenIds, setSeenIds] = useState<Set<string>>(new Set());
  const [_unread, setUnread] = useState(0);

  // Editing
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  // Threading + Quote
  const [replyTo, setReplyTo] = useState<
    { commentId: string; authorName: string; text: string } | null
  >(null);

  // Text selection anchoring
  const [pendingAnchor, setPendingAnchor] = useState<AnchorPayload | null>(
    null,
  );
  const [showTypeMenu, setShowTypeMenu] = useState(false);

  // Reactions
  const [showReactionPicker, setShowReactionPicker] = useState<string | null>(
    null,
  );

  // Pinning
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(new Set());
  const [showPinned, setShowPinned] = useState(false);

  // Search
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);

  // Priority
  const [selectedPriority, setSelectedPriority] = useState<
    "normal" | "high" | "urgent"
  >("normal");

  // Attachments
  const [pendingAttachment, setPendingAttachment] = useState<
    { url: string; type: string; name: string } | null
  >(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Full emoji picker
  const [showFullEmoji, setShowFullEmoji] = useState(false);

  // Forward
  const [forwardTarget, setForwardTarget] = useState<string | null>(null);

  // Task
  const [creatingTask, setCreatingTask] = useState<string | null>(null);

  // Resizable drawer
  const [drawerWidth, setDrawerWidth] = useState(DEFAULT_WIDTH);
  const isDragging = useRef(false);
  const dragStartX = useRef(0);
  const dragStartWidth = useRef(DEFAULT_WIDTH);

  const scrollRef = useRef<HTMLDivElement>(null);

  // ── Text selection listener for anchoring ──────────────────────────────
  useEffect(() => {
    if (!isOpen || !contentSelector) return;

    const handleMouseUp = () => {
      setTimeout(() => {
        const sel = globalThis.getSelection();
        if (!sel || sel.isCollapsed || !sel.rangeCount) return;

        const range = sel.getRangeAt(0);
        const container = document.querySelector(contentSelector);
        if (!container || !container.contains(range.commonAncestorContainer)) {
          return;
        }

        const selectedText = sel.toString().trim();
        if (selectedText.length < 3) return;

        const preRange = document.createRange();
        preRange.selectNodeContents(container);
        preRange.setEnd(range.startContainer, range.startOffset);
        const offset = preRange.toString().length;

        let clauseRef: string | undefined;
        let node: Node | null = range.commonAncestorContainer;
        while (node && node !== container) {
          if (node instanceof HTMLElement) {
            const clause = node.getAttribute("data-clause") ||
              node.id?.replace("clause-", "");
            if (clause) {
              clauseRef = clause;
              break;
            }
          }
          node = node.parentNode;
        }

        setPendingAnchor({ text: selectedText, offset, clauseRef });
        setShowTypeMenu(true);
      }, 10);
    };

    const el = document.querySelector(contentSelector);
    if (el) {
      el.addEventListener("mouseup", handleMouseUp);
      return () => el.removeEventListener("mouseup", handleMouseUp);
    }
  }, [isOpen, contentSelector]);

  // ── Fetch on open ────────────────────────────────────────────────────────
  useEffect(() => {
    if (isOpen) {
      fetchMessages();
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
        setMessages((prev) => {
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
            message_type: String(sseEvent.message_type ?? "general"),
            anchor_text: sseEvent.anchor_text
              ? String(sseEvent.anchor_text)
              : null,
            anchor_offset: sseEvent.anchor_offset
              ? Number(sseEvent.anchor_offset)
              : null,
            reactions: {},
            is_pinned: false,
            priority: "normal",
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
      setMessages((prev) =>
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
      setMessages((prev) =>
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
    const newIds = visibleMessages
      .filter((c) =>
        c.author_party_id !== currentPartyId && !seenIds.has(c.comment_id)
      )
      .map((c) => c.comment_id);
    if (newIds.length > 0) setSeenIds((prev) => new Set([...prev, ...newIds]));
  }, [isOpen, messages, activeTabPartyId]);

  // ── Auto-scroll ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, activeTabPartyId, isOpen, typingUsers]);

  // ── Drag-to-resize ───────────────────────────────────────────────────────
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
      setDrawerWidth(
        Math.min(
          MAX_WIDTH,
          Math.max(MIN_WIDTH, dragStartWidth.current + delta),
        ),
      );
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
  const fetchMessages = async () => {
    try {
      const res = await fetch(`/api/mou/${mouId}/comments`);
      if (res.ok) setMessages(await res.json());
    } catch (err) {
      console.error("Failed to fetch messages", err);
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
    if (!inputText.trim() && !pendingAttachment) return;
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
          clause_reference: pendingAnchor?.clauseRef || selectedClause,
          parent_comment_id: replyTo?.commentId || null,
          message_type: selectedMessageType,
          anchor_text: pendingAnchor?.text || null,
          anchor_offset: pendingAnchor?.offset || null,
          priority: selectedPriority,
          attachment_url: pendingAttachment?.url || null,
          attachment_type: pendingAttachment?.type || null,
          attachment_name: pendingAttachment?.name || null,
          quoted_message_id: replyTo?.commentId || null,
          quoted_message_text: replyTo?.text || null,
          quoted_message_author: replyTo?.authorName || null,
        }),
      });
      if (res.ok) {
        setInputText("");
        setReplyTo(null);
        setPendingAnchor(null);
        setSelectedMessageType("general");
        setSelectedPriority("normal");
        setShowTypeMenu(false);
        setPendingAttachment(null);
      }
    } catch (err) {
      console.error("Failed to send message", err);
    } finally {
      setIsSending(false);
    }
  };

  // ── File attachment ──────────────────────────────────────────────────────
  const handleFileSelect = async (e: Event) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("mou_id", mouId);

    try {
      const res = await fetch(`/api/mou/${mouId}/attachments`, {
        method: "POST",
        body: formData,
      });
      if (res.ok) {
        const data = await res.json();
        setPendingAttachment({
          url: data.url || URL.createObjectURL(file),
          type: file.type,
          name: file.name,
        });
      }
    } catch {
      // Fallback: use local blob URL
      setPendingAttachment({
        url: URL.createObjectURL(file),
        type: file.type,
        name: file.name,
      });
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // ── Edit message ─────────────────────────────────────────────────────────
  const startEdit = (c: Message) => {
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
      setMessages((prev) =>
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
      setMessages((prev) =>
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

  // ── Toggle reaction ──────────────────────────────────────────────────────
  const toggleReaction = (commentId: string, emoji: string) => {
    if (!currentPartyId) return;
    const userId = String(currentPartyId);
    setMessages((prev) =>
      prev.map((c) => {
        if (c.comment_id !== commentId) return c;
        const reactions = { ...c.reactions } as Record<string, string[]>;
        const users = reactions[emoji] || [];
        if (users.includes(userId)) {
          reactions[emoji] = users.filter((u) => u !== userId);
          if (reactions[emoji].length === 0) delete reactions[emoji];
        } else {
          reactions[emoji] = [...users, userId];
        }
        return { ...c, reactions };
      })
    );
  };

  // ── Pin message ──────────────────────────────────────────────────────────
  const togglePin = async (commentId: string) => {
    const isPinned = pinnedIds.has(commentId);
    try {
      await fetch(`/api/mou/${mouId}/comments`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: isPinned ? "unpin" : "pin",
          comment_id: commentId,
        }),
      });
      setPinnedIds((prev) => {
        const next = new Set(prev);
        if (isPinned) next.delete(commentId);
        else next.add(commentId);
        return next;
      });
      setMessages((prev) =>
        prev.map((c) =>
          c.comment_id === commentId
            ? {
              ...c,
              is_pinned: !isPinned,
              pinned_at: isPinned ? undefined : new Date().toISOString(),
            }
            : c
        )
      );
    } catch (err) {
      console.error(err);
    }
  };

  // ── Forward message ──────────────────────────────────────────────────────
  const forwardMessage = async (commentId: string, targetPartyId: number) => {
    const msg = messages.find((m) => m.comment_id === commentId);
    if (!msg) return;
    try {
      await fetch(`/api/mou/${mouId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: `> Forwarded from ${msg.author_name}:\n${msg.comment_text}`,
          author_party_id: currentPartyId,
          recipient_party_ids: [targetPartyId],
          clause_reference: msg.clause_reference,
          message_type: "general",
          forwarded_from: msg.author_name,
        }),
      });
      setForwardTarget(null);
    } catch (err) {
      console.error(err);
    }
  };

  // ── Mark as task ─────────────────────────────────────────────────────────
  const markAsTask = async (commentId: string) => {
    setCreatingTask(commentId);
    try {
      await fetch(`/api/mou/${mouId}/comments`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_task", comment_id: commentId }),
      });
      setMessages((prev) =>
        prev.map((c) =>
          c.comment_id === commentId ? { ...c, is_task: true } : c
        )
      );
    } catch (err) {
      console.error(err);
    } finally {
      setCreatingTask(null);
    }
  };

  if (!isOpen) return null;

  // ── Filtered view ────────────────────────────────────────────────────────
  const visibleMessages = messages.filter((c) => {
    // Tab filter
    if (activeTabPartyId === 0) {
      if (c.recipient_party_ids && c.recipient_party_ids.length > 0) {
        return false;
      }
    } else {
      const isSentToTab = c.recipient_party_ids?.includes(activeTabPartyId);
      const isSentByTab = c.author_party_id === activeTabPartyId &&
        currentPartyId !== null &&
        c.recipient_party_ids?.includes(currentPartyId);
      if (!isSentToTab && !isSentByTab) return false;
    }
    // Search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return c.comment_text.toLowerCase().includes(q) ||
        c.author_name.toLowerCase().includes(q);
    }
    return true;
  });

  // Pinned messages for top section
  const pinnedMessages = visibleMessages.filter((c) =>
    pinnedIds.has(c.comment_id) || c.is_pinned
  );

  // Build threaded view: top-level + replies grouped
  const topLevel = visibleMessages.filter(
    (c) => !c.parent_comment_id || c.parent_comment_id === c.comment_id,
  );
  const repliesByParent: Record<string, Message[]> = {};
  for (const c of visibleMessages) {
    if (c.parent_comment_id && c.parent_comment_id !== c.comment_id) {
      if (!repliesByParent[c.parent_comment_id]) {
        repliesByParent[c.parent_comment_id] = [];
      }
      repliesByParent[c.parent_comment_id].push(c);
    }
  }

  const otherParties = parties.filter((p) => p.party_id !== currentPartyId);
  const myName = parties.find((p) => p.party_id === currentPartyId)?.name ?? "";
  const activePartyName = parties.find((p) => p.party_id === activeTabPartyId)
    ?.name;

  return (
    <>
      {/* Backdrop */}
      <div
        class="fixed inset-0 bg-black/25 backdrop-blur-md z-40 animate-fade-in"
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        class="fixed inset-y-0 right-0 z-50 flex flex-col shadow-2xl animate-slide-in-right"
        style={{ width: `${drawerWidth}px` }}
      >
        <div class="absolute inset-0 bg-background/65 backdrop-blur-2xl border-l border-border/20 rounded-l-3xl" />

        {/* Drag handle */}
        <div
          class="absolute left-0 inset-y-0 w-1.5 cursor-ew-resize z-10 group hover:w-2 transition-all rounded-l-3xl"
          onMouseDown={onMouseDown}
        >
          <div class="absolute left-0 inset-y-0 w-full bg-primary/0 group-hover:bg-primary/25 transition-colors rounded-l-3xl" />
          <div class="absolute top-1/2 left-0 -translate-y-1/2 w-1 h-10 rounded-full bg-border/40 group-hover:bg-primary/50 transition-colors" />
        </div>

        <div class="relative flex flex-col h-full">
          {/* Header */}
          <div class="px-5 pt-5 pb-4 border-b border-border/15 flex justify-between items-center shrink-0">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-2xl bg-primary/15 backdrop-blur-sm flex items-center justify-center text-xl shrink-0">
                💬
              </div>
              <div>
                <h3 class="font-bold text-base tracking-tight">
                  Negotiation Canvas
                </h3>
                <p class="text-[11px] text-muted-foreground">
                  {activeTabPartyId === 0
                    ? `${parties.length} parties · Global thread`
                    : `🔒 Private with ${activePartyName}`}
                </p>
              </div>
            </div>
            <div class="flex items-center gap-1">
              {/* Search toggle */}
              <button
                type="button"
                onClick={() => {
                  setShowSearch(!showSearch);
                  if (showSearch) setSearchQuery("");
                }}
                class={`w-8 h-8 rounded-xl flex items-center justify-center text-sm transition-colors ${
                  showSearch
                    ? "bg-primary/15 text-primary"
                    : "bg-foreground/5 hover:bg-foreground/10 text-muted-foreground"
                }`}
                title="Search messages"
              >
                🔍
              </button>
              {/* Pinned toggle */}
              {pinnedMessages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowPinned(!showPinned)}
                  class={`w-8 h-8 rounded-xl flex items-center justify-center text-sm transition-colors ${
                    showPinned
                      ? "bg-primary/15 text-primary"
                      : "bg-foreground/5 hover:bg-foreground/10 text-muted-foreground"
                  }`}
                  title={`${pinnedMessages.length} pinned message(s)`}
                >
                  📌
                  <span class="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-primary text-primary-foreground text-[7px] font-black rounded-full flex items-center justify-center">
                    {pinnedMessages.length}
                  </span>
                </button>
              )}
              <span class="text-[9px] text-foreground/30 font-mono hidden md:block mx-1">
                ↔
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

          {/* Search bar */}
          {showSearch && (
            <div class="px-4 py-2 border-b border-border/10 shrink-0">
              <div class="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Search messages…"
                  value={searchQuery}
                  onInput={(e) =>
                    setSearchQuery((e.target as HTMLInputElement).value)}
                  autoFocus
                  class="flex-1 text-xs px-3 py-1.5 rounded-lg bg-background/50 border border-border/25 focus:outline-none focus:ring-2 focus:ring-primary/35"
                />
                <span class="text-[10px] text-muted-foreground">
                  {visibleMessages.length} results
                </span>
              </div>
            </div>
          )}

          {/* Tab Bar */}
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

          {/* Clause + Type filter */}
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

          {/* Messages */}
          <div
            ref={scrollRef}
            class="flex-1 overflow-y-auto p-4 space-y-0.5 scroll-smooth"
          >
            {visibleMessages.length === 0
              ? (
                <div class="h-full flex flex-col items-center justify-center text-muted-foreground/40 gap-3">
                  <div class="w-16 h-16 rounded-2xl bg-foreground/5 flex items-center justify-center text-3xl">
                    📭
                  </div>
                  <p class="text-sm font-medium">
                    {searchQuery ? "No matching messages" : "No messages yet"}
                  </p>
                  <p class="text-xs text-center max-w-[200px] leading-relaxed">
                    {searchQuery
                      ? "Try a different search term"
                      : activeTabPartyId === 0
                      ? "Start the global negotiation"
                      : `Start a private chat with ${activePartyName}`}
                  </p>
                </div>
              )
              : (
                <>
                  {/* Pinned messages section */}
                  {showPinned && pinnedMessages.length > 0 && (
                    <div class="mb-4 p-3 rounded-2xl border border-primary/20 bg-primary/5">
                      <div class="flex items-center gap-2 mb-2">
                        <span class="text-[10px] font-black uppercase tracking-widest text-primary">
                          📌 Pinned Messages
                        </span>
                        <span class="text-[9px] text-primary/60">
                          ({pinnedMessages.length})
                        </span>
                      </div>
                      <div class="space-y-2">
                        {pinnedMessages.map((c) => (
                          <div
                            key={c.comment_id}
                            class="flex items-start gap-2 p-2 rounded-lg bg-background/30 border border-border/10"
                          >
                            <Avatar name={c.author_name} />
                            <div class="min-w-0 flex-1">
                              <div class="flex items-center gap-2">
                                <span class="text-[10px] font-bold text-foreground">
                                  {c.author_name}
                                </span>
                                <span class="text-[9px] text-foreground/30">
                                  {formatTime(c.created_at)}
                                </span>
                              </div>
                              <p class="text-xs text-muted-foreground truncate">
                                {c.comment_text}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => togglePin(c.comment_id)}
                              class="text-[10px] text-foreground/30 hover:text-rose-400 shrink-0"
                              title="Unpin"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {topLevel.map((c) => (
                    <div key={c.comment_id} class="space-y-1">
                      <MessageBubble
                        message={c}
                        isMine={currentPartyId !== null &&
                          c.author_party_id === currentPartyId}
                        currentUserId={String(currentPartyId ?? "")}
                        seenIds={seenIds}
                        editingId={editingId}
                        editText={editText}
                        onEditChange={setEditText}
                        onStartEdit={startEdit}
                        onSubmitEdit={submitEdit}
                        onCancelEdit={() => {
                          setEditingId(null);
                          setEditText("");
                        }}
                        onDelete={deleteMessage}
                        onReply={(id, name, text) =>
                          setReplyTo({ commentId: id, authorName: name, text })}
                        onReact={toggleReaction}
                        onPin={togglePin}
                        isPinned={pinnedIds.has(c.comment_id) || !!c.is_pinned}
                        onForward={(id) =>
                          setForwardTarget(id)}
                        onMarkTask={markAsTask}
                        creatingTask={creatingTask}
                        showReactionPicker={showReactionPicker}
                        setShowReactionPicker={setShowReactionPicker}
                        showFullEmoji={showFullEmoji}
                        setShowFullEmoji={setShowFullEmoji}
                        onAnchorClick={(text) => {
                          if (contentSelector) {
                            const container = document.querySelector(
                              contentSelector,
                            );
                            if (container) {
                              const walker = document.createTreeWalker(
                                container,
                                NodeFilter.SHOW_TEXT,
                              );
                              let node = walker.nextNode();
                              while (node) {
                                const idx = node.textContent?.indexOf(text) ??
                                  -1;
                                if (idx >= 0) {
                                  const range = document.createRange();
                                  range.setStart(node, idx);
                                  range.setEnd(node, idx + text.length);
                                  const parent =
                                    range.startContainer.parentElement;
                                  if (parent) {
                                    const container =
                                      parent.closest("[data-clause]") || parent;
                                    container.scrollIntoView({
                                      behavior: "smooth",
                                      block: "center",
                                    });
                                  }
                                  break;
                                }
                                node = walker.nextNode();
                              }
                            }
                          }
                        }}
                      />
                      {repliesByParent[c.comment_id]?.map((reply) => (
                        <div
                          key={reply.comment_id}
                          class="ml-8 pl-4 border-l-2 border-border/30"
                        >
                          <MessageBubble
                            message={reply}
                            isMine={currentPartyId !== null &&
                              reply.author_party_id === currentPartyId}
                            currentUserId={String(currentPartyId ?? "")}
                            seenIds={seenIds}
                            editingId={editingId}
                            editText={editText}
                            onEditChange={setEditText}
                            onStartEdit={startEdit}
                            onSubmitEdit={submitEdit}
                            onCancelEdit={() => {
                              setEditingId(null);
                              setEditText("");
                            }}
                            onDelete={deleteMessage}
                            onReply={(id, name, text) =>
                              setReplyTo({
                                commentId: id,
                                authorName: name,
                                text,
                              })}
                            onReact={toggleReaction}
                            onPin={togglePin}
                            isPinned={pinnedIds.has(reply.comment_id) ||
                              !!reply.is_pinned}
                            onForward={(id) => setForwardTarget(id)}
                            onMarkTask={markAsTask}
                            creatingTask={creatingTask}
                            showReactionPicker={showReactionPicker}
                            setShowReactionPicker={setShowReactionPicker}
                            showFullEmoji={showFullEmoji}
                            setShowFullEmoji={setShowFullEmoji}
                            onAnchorClick={() => {}}
                          />
                        </div>
                      ))}
                    </div>
                  ))}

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

          {/* Pending anchor preview */}
          {pendingAnchor && (
            <div class="px-4 py-2 border-t border-border/10 bg-primary/5 shrink-0">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="text-[10px] text-primary font-bold shrink-0">
                    📎 Anchored
                  </span>
                  <span class="text-[10px] text-muted-foreground truncate">
                    "{pendingAnchor.text.slice(0, 50)}
                    {pendingAnchor.text.length > 50 ? "…" : ""}"
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingAnchor(null)}
                  class="text-[10px] text-muted-foreground hover:text-foreground shrink-0"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          {/* Reply preview */}
          {replyTo && (
            <div class="px-4 py-2 border-t border-primary/20 bg-primary/5 shrink-0">
              <div class="flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <span class="text-[11px] text-primary block">
                    Replying to <strong>{replyTo.authorName}</strong>
                  </span>
                  {replyTo.text && (
                    <span class="text-[10px] text-muted-foreground truncate block">
                      "{replyTo.text.slice(0, 60)}
                      {replyTo.text.length > 60 ? "…" : ""}"
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setReplyTo(null)}
                  class="text-[10px] text-primary hover:underline shrink-0"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Pending attachment preview */}
          {pendingAttachment && (
            <div class="px-4 py-2 border-t border-border/10 bg-foreground/5 shrink-0">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="text-[10px] shrink-0">
                    {pendingAttachment.type.startsWith("image/") ? "🖼️" : "📄"}
                  </span>
                  <span class="text-[10px] text-muted-foreground truncate">
                    {pendingAttachment.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingAttachment(null)}
                  class="text-[10px] text-muted-foreground hover:text-foreground shrink-0"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          {/* Forward target selector */}
          {forwardTarget && (
            <div class="px-4 py-2 border-t border-amber-500/20 bg-amber-500/5 shrink-0">
              <div class="flex items-center justify-between gap-2 mb-2">
                <span class="text-[10px] text-amber-400 font-bold">
                  Forward to…
                </span>
                <button
                  type="button"
                  onClick={() => setForwardTarget(null)}
                  class="text-[10px] text-amber-400 hover:underline"
                >
                  Cancel
                </button>
              </div>
              <div class="flex gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    forwardMessage(forwardTarget, 0);
                  }}
                  class="text-[10px] px-2.5 py-1 rounded-full bg-background/50 border border-border/20 hover:bg-primary/10 hover:border-primary/30 transition-colors"
                >
                  🌐 Global
                </button>
                {otherParties.map((p) => (
                  <button
                    key={p.party_id}
                    type="button"
                    onClick={() => {
                      forwardMessage(forwardTarget, p.party_id);
                    }}
                    class="text-[10px] px-2.5 py-1 rounded-full bg-background/50 border border-border/20 hover:bg-primary/10 hover:border-primary/30 transition-colors"
                  >
                    🔒 {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input */}
          <div class="p-4 border-t border-border/15 shrink-0">
            {activeTabPartyId !== 0 && (
              <div class="flex items-center gap-1.5 mb-2 text-[9px] text-amber-400/70">
                <span>🔒</span>
                <span>
                  Private — only visible to you and {activePartyName}.
                </span>
              </div>
            )}

            {/* Message type selector */}
            {showTypeMenu && (
              <div class="flex items-center gap-1 mb-2 overflow-x-auto no-scrollbar">
                {MESSAGE_TYPES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => {
                      setSelectedMessageType(t.value);
                      setShowTypeMenu(false);
                    }}
                    class={`whitespace-nowrap text-[10px] px-2 py-1 rounded-full border transition-colors ${
                      selectedMessageType === t.value
                        ? "bg-primary/15 border-primary/30 text-primary"
                        : "bg-background/50 border-border/20 text-muted-foreground hover:border-border/40"
                    }`}
                  >
                    {t.icon} {t.label}
                  </button>
                ))}
                {/* Priority selector inline */}
                <span class="text-[9px] text-foreground/30 mx-1">|</span>
                {(["normal", "high", "urgent"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setSelectedPriority(p)}
                    class={`whitespace-nowrap text-[10px] px-2 py-1 rounded-full border transition-colors ${
                      selectedPriority === p
                        ? p === "urgent"
                          ? "bg-rose-500/15 border-rose-500/30 text-rose-400"
                          : p === "high"
                          ? "bg-amber-500/15 border-amber-500/30 text-amber-400"
                          : "bg-primary/15 border-primary/30 text-primary"
                        : "bg-background/50 border-border/20 text-muted-foreground hover:border-border/40"
                    }`}
                  >
                    {p === "urgent" ? "🚨" : p === "high" ? "⚡" : "Normal"}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              class="flex gap-2 items-end"
            >
              {/* Attach button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                class="w-10 h-10 rounded-xl bg-foreground/5 border border-border/20 flex items-center justify-center text-sm hover:bg-foreground/10 transition-colors shrink-0"
                title="Attach file"
              >
                📎
              </button>
              <input
                ref={fileInputRef}
                type="file"
                class="hidden"
                accept="image/*,.pdf,.doc,.docx,.txt,.csv,.xlsx"
                onChange={handleFileSelect}
              />

              <div class="flex-1 relative">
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
              <div class="flex flex-col gap-1 shrink-0">
                {/* Type + Emoji buttons */}
                <div class="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setShowTypeMenu(!showTypeMenu)}
                    class="w-8 h-8 rounded-xl bg-foreground/5 border border-border/20 flex items-center justify-center text-xs hover:bg-foreground/10 transition-colors relative"
                    title="Message type & priority"
                  >
                    <MessageTypeIcon type={selectedMessageType} />
                  </button>
                  <div class="relative">
                    <button
                      type="button"
                      onClick={() => setShowFullEmoji(!showFullEmoji)}
                      class="w-8 h-8 rounded-xl bg-foreground/5 border border-border/20 flex items-center justify-center text-xs hover:bg-foreground/10 transition-colors"
                      title="Emoji picker"
                    >
                      😊
                    </button>
                    {showFullEmoji && (
                      <FullEmojiPicker
                        onSelect={(emoji) =>
                          setInputText((prev) => prev + emoji)}
                        onClose={() => setShowFullEmoji(false)}
                      />
                    )}
                  </div>
                </div>
                {/* Send button */}
                <button
                  type="submit"
                  disabled={isSending ||
                    (!inputText.trim() && !pendingAttachment)}
                  class="w-[68px] h-10 bg-primary text-primary-foreground rounded-2xl flex items-center justify-center disabled:opacity-35 hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 shrink-0 active:scale-95"
                  aria-label="Send"
                >
                  {isSending ? "…" : "↑"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Message Bubble
// ─────────────────────────────────────────────────────────────────────────────
function MessageBubble({
  message,
  isMine,
  currentUserId,
  seenIds,
  editingId,
  editText,
  onEditChange,
  onStartEdit,
  onSubmitEdit,
  onCancelEdit,
  onDelete,
  onReply,
  onReact,
  onPin,
  isPinned,
  onForward,
  onMarkTask,
  creatingTask,
  showReactionPicker,
  setShowReactionPicker,
  showFullEmoji: _showFullEmoji,
  setShowFullEmoji: _setShowFullEmoji,
  onAnchorClick,
}: {
  message: Message;
  isMine: boolean;
  currentUserId: string;
  seenIds: Set<string>;
  editingId: string | null;
  editText: string;
  onEditChange: (val: string) => void;
  onStartEdit: (c: Message) => void;
  onSubmitEdit: (id: string) => void;
  onCancelEdit: () => void;
  onDelete: (id: string) => void;
  onReply: (id: string, name: string, text: string) => void;
  onReact: (id: string, emoji: string) => void;
  onPin: (id: string) => void;
  isPinned: boolean;
  onForward: (id: string) => void;
  onMarkTask: (id: string) => void;
  creatingTask: string | null;
  showReactionPicker: string | null;
  setShowReactionPicker: (id: string | null) => void;
  showFullEmoji: boolean;
  setShowFullEmoji: (v: boolean) => void;
  onAnchorClick: (text: string) => void;
}) {
  const c = message;
  const isEditing = editingId === c.comment_id;
  const isRead = seenIds.has(c.comment_id) && isMine;
  const msgType = c.message_type || "general";
  const isSpecialType = msgType !== "general";
  const priority = c.priority || "normal";

  return (
    <div class="group relative">
      <div
        class={`flex gap-2 ${
          isMine ? "flex-row-reverse" : "flex-row"
        } items-end mt-1`}
      >
        {!isMine && <Avatar name={c.author_name} />}

        <div
          class={`flex flex-col gap-0.5 max-w-[82%] ${
            isMine ? "items-end" : "items-start"
          }`}
        >
          {/* Author name + priority + pin indicator */}
          {!isMine && (
            <div class="flex items-center gap-1.5 px-1">
              <span class="text-[11px] font-semibold text-muted-foreground">
                {c.author_name}
              </span>
              <PriorityBadge priority={priority} />
              {isPinned && <span class="text-[9px] text-primary">📌</span>}
              {c.is_task && <span class="text-[9px] text-amber-400">📋</span>}
              {c.forwarded_from && (
                <span class="text-[9px] text-muted-foreground">
                  ↪ forwarded
                </span>
              )}
            </div>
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
                    onEditChange((e.target as HTMLTextAreaElement).value)}
                />
                <div class="flex gap-2 justify-end">
                  <button
                    type="button"
                    class="text-xs px-3 py-1 rounded-lg bg-foreground/10 hover:bg-foreground/15 transition-colors"
                    onClick={onCancelEdit}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    class="text-xs px-3 py-1 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                    onClick={() => onSubmitEdit(c.comment_id)}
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
                  } ${
                    isSpecialType && !c.is_deleted
                      ? "border-l-2 border-l-amber-500"
                      : ""
                  } ${
                    priority === "urgent" && !c.is_deleted
                      ? "ring-1 ring-rose-500/40"
                      : ""
                  }`}
                >
                  {/* Quoted message */}
                  {c.quoted_message_text && !c.is_deleted && (
                    <QuoteChip
                      text={c.quoted_message_text}
                      author={c.quoted_message_author || "Unknown"}
                    />
                  )}

                  {/* Message type badge */}
                  {isSpecialType && !c.is_deleted && (
                    <div class="flex items-center gap-1 mb-1">
                      <MessageTypeIcon type={msgType} />
                      <span class="text-[9px] font-bold uppercase tracking-wider opacity-60">
                        {MESSAGE_TYPES.find((t) => t.value === msgType)
                          ?.label || msgType}
                      </span>
                    </div>
                  )}

                  {c.is_deleted ? "Message deleted" : c.comment_text}

                  {/* Attachment */}
                  {c.attachment_url && !c.is_deleted && (
                    <AttachmentPreview
                      url={c.attachment_url}
                      type={c.attachment_type || "file"}
                      name={c.attachment_name || "file"}
                    />
                  )}

                  {/* Anchor chip */}
                  {c.anchor_text && !c.is_deleted && (
                    <div class="mt-1.5">
                      <AnchorChip
                        text={c.anchor_text}
                        onClick={() => onAnchorClick(c.anchor_text!)}
                      />
                    </div>
                  )}

                  {/* Clause deep-link */}
                  {!c.is_deleted && c.clause_reference &&
                    c.clause_reference !== "general" && (
                    <button
                      type="button"
                      onClick={() => scrollToClause(c.clause_reference)}
                      class={`mt-1.5 flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full transition-opacity opacity-50 hover:opacity-100 ${
                        isMine
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-primary/10 text-primary"
                      }`}
                      title="Jump to this clause"
                    >
                      <span>📌</span>
                      <span>
                        {CLAUSE_LABELS[c.clause_reference] ??
                          c.clause_reference}
                      </span>
                    </button>
                  )}

                  {/* Actions (hover) */}
                  <div
                    class={`absolute ${
                      isMine
                        ? "left-0 -translate-x-full pl-2"
                        : "right-0 translate-x-full pr-2"
                    } top-0 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1`}
                  >
                    {isMine && !c.is_deleted && (
                      <>
                        <button
                          type="button"
                          onClick={() => onStartEdit(c)}
                          class="w-6 h-6 rounded-lg bg-background/60 border border-border/20 backdrop-blur-sm flex items-center justify-center text-[10px] hover:bg-background/80 transition-colors"
                          title="Edit"
                        >
                          ✏️
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(c.comment_id)}
                          class="w-6 h-6 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-[10px] hover:bg-rose-500/20 transition-colors"
                          title="Delete"
                        >
                          🗑
                        </button>
                      </>
                    )}
                    {!c.is_deleted && (
                      <>
                        <button
                          type="button"
                          onClick={() => onPin(c.comment_id)}
                          class={`w-6 h-6 rounded-lg border backdrop-blur-sm flex items-center justify-center text-[10px] transition-colors ${
                            isPinned
                              ? "bg-primary/20 border-primary/30 text-primary"
                              : "bg-background/60 border-border/20 hover:bg-background/80"
                          }`}
                          title={isPinned ? "Unpin" : "Pin"}
                        >
                          📌
                        </button>
                        <button
                          type="button"
                          onClick={() => onForward(c.comment_id)}
                          class="w-6 h-6 rounded-lg bg-background/60 border border-border/20 backdrop-blur-sm flex items-center justify-center text-[10px] hover:bg-background/80 transition-colors"
                          title="Forward"
                        >
                          ↪
                        </button>
                        {!c.is_task && (
                          <button
                            type="button"
                            onClick={() => onMarkTask(c.comment_id)}
                            disabled={creatingTask === c.comment_id}
                            class="w-6 h-6 rounded-lg bg-background/60 border border-border/20 backdrop-blur-sm flex items-center justify-center text-[10px] hover:bg-background/80 transition-colors disabled:opacity-50"
                            title="Mark as task"
                          >
                            📋
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  {/* React button */}
                  {!isMine && !c.is_deleted && (
                    <div class="absolute right-0 translate-x-full top-0 pr-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <div class="relative">
                        <button
                          type="button"
                          onClick={() =>
                            setShowReactionPicker(
                              showReactionPicker === c.comment_id
                                ? null
                                : c.comment_id,
                            )}
                          class="w-6 h-6 rounded-lg bg-background/60 border border-border/20 backdrop-blur-sm flex items-center justify-center text-[10px] hover:bg-background/80 transition-colors"
                          title="React"
                        >
                          😊
                        </button>
                        {showReactionPicker === c.comment_id && (
                          <div class="absolute bottom-full right-0 mb-1 flex gap-0.5 bg-background/90 backdrop-blur-xl border border-border/20 rounded-xl p-1 shadow-xl z-10">
                            {QUICK_REACTIONS.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => {
                                  onReact(c.comment_id, emoji);
                                  setShowReactionPicker(null);
                                }}
                                class="w-7 h-7 rounded-lg hover:bg-foreground/10 flex items-center justify-center text-sm transition-colors"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Reactions */}
                {c.reactions && Object.keys(c.reactions).length > 0 &&
                  !c.is_deleted && (
                  <ReactionBar
                    reactions={c.reactions}
                    currentUserId={currentUserId}
                    onToggle={(emoji) => onReact(c.comment_id, emoji)}
                  />
                )}

                {/* Timestamp + edited + read receipts + task badge */}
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
                  {c.is_task && !c.is_deleted && (
                    <span class="text-[9px] text-amber-400 font-bold">
                      📋 Task
                    </span>
                  )}
                  {isMine && (
                    <span
                      class={`text-[9px] font-bold ${
                        isRead ? "text-primary" : "text-foreground/25"
                      }`}
                    >
                      {isRead ? "✓✓" : "✓"}
                    </span>
                  )}
                  {!isMine && (
                    <button
                      type="button"
                      onClick={() =>
                        onReply(c.comment_id, c.author_name, c.comment_text)}
                      class="text-[9px] text-foreground/25 hover:text-primary opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      Reply
                    </button>
                  )}
                </div>
              </>
            )}
        </div>
      </div>
    </div>
  );
}
