import { useEffect, useRef, useState } from "preact/hooks";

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
  author_name: string;
}

interface NegotiationDrawerProps {
  mouId: string;
  isOpen: boolean;
  onClose: () => void;
  currentPartyId: number | null;
  parties: { party_id: number; name: string; role: string }[];
  sseEvent?: Record<string, unknown> | null; // To receive new messages from SSE bus
}

export default function NegotiationDrawer(
  { mouId, isOpen, onClose, currentPartyId, parties, sseEvent }:
    NegotiationDrawerProps,
) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);

  // 0 = Global Chat, >0 = specific party ID for DM
  const [activeTabPartyId, setActiveTabPartyId] = useState<number>(0);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      fetchComments();
    }
  }, [isOpen, mouId, currentPartyId]);

  useEffect(() => {
    if (sseEvent && sseEvent.type === "chat_message") {
      // Check if we should see this message based on privacy rules
      const isGlobal = !sseEvent.recipient_party_ids;
      const isToMe = Array.isArray(sseEvent.recipient_party_ids) &&
        currentPartyId && sseEvent.recipient_party_ids.includes(currentPartyId);
      const isFromMe = sseEvent.author_party_id === currentPartyId;

      if (isGlobal || isToMe || isFromMe) {
        setComments((prev) => {
          // Prevent duplicates
          if (prev.some((c) => c.comment_id === sseEvent.comment_id)) {
            return prev;
          }
          return [...prev, {
            comment_id: sseEvent.comment_id,
            mou_id: mouId,
            user_id: "system", // We don't have this in SSE but it's fine for UI
            author_party_id: sseEvent.author_party_id,
            parent_comment_id: null,
            recipient_party_ids: sseEvent.recipient_party_ids,
            clause_reference: sseEvent.clause,
            comment_text: sseEvent.comment_text,
            created_at: sseEvent.created_at,
            author_name: sseEvent.party_name,
          }];
        });
      }
    }
  }, [sseEvent]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [comments, activeTabPartyId, isOpen]);

  const fetchComments = async () => {
    try {
      const url = currentPartyId
        ? `/api/mou/${mouId}/comments?party_id=${currentPartyId}`
        : `/api/mou/${mouId}/comments`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setComments(data);
      }
    } catch (err) {
      console.error("Failed to fetch comments", err);
    }
  };

  const sendMessage = async () => {
    if (!inputText.trim()) return;
    setIsSending(true);

    let recipient_party_ids = null;
    if (activeTabPartyId !== 0) {
      recipient_party_ids = [activeTabPartyId];
    }

    try {
      const res = await fetch(`/api/mou/${mouId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: inputText,
          author_party_id: currentPartyId,
          recipient_party_ids,
        }),
      });
      if (res.ok) {
        setInputText("");
      }
    } catch (err) {
      console.error("Failed to send message", err);
    } finally {
      setIsSending(false);
    }
  };

  if (!isOpen) return null;

  // Filter messages based on active tab
  const visibleComments = comments.filter((c) => {
    if (activeTabPartyId === 0) {
      return !c.recipient_party_ids || c.recipient_party_ids.length === 0;
    } else {
      // It's a DM if recipient_party_ids includes activeTabPartyId OR if I sent it and recipient is activeTabPartyId
      const isSentToTab = c.recipient_party_ids?.includes(activeTabPartyId);
      const isSentByTab = c.author_party_id === activeTabPartyId &&
        c.recipient_party_ids?.includes(currentPartyId!);
      return isSentToTab || isSentByTab;
    }
  });

  const otherParties = parties.filter((p) => p.party_id !== currentPartyId);

  return (
    <>
      {/* Backdrop */}
      <div
        class="fixed inset-0 bg-foreground/60 backdrop-blur-sm z-40 transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div class="fixed inset-y-0 right-0 w-full max-w-md bg-background border-l border-border/10 z-50 flex flex-col shadow-2xl animate-slide-in-right">
        {/* Header */}
        <div class="p-6 border-b border-border/10 flex justify-between items-center bg-foreground/40">
          <div>
            <h3 class="font-serif font-black text-xl flex items-center gap-2">
              <span>💬</span> Negotiation Desk
            </h3>
            <p class="text-xs text-muted-foreground mt-1">
              Real-time collaboration
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            class="text-muted-foreground hover:text-foreground transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div class="flex overflow-x-auto no-scrollbar border-b border-border/10 bg-foreground/20 px-2">
          <button
            type="button"
            onClick={() => setActiveTabPartyId(0)}
            class={`whitespace-nowrap px-4 py-3 text-xs font-bold uppercase tracking-wider transition-colors border-b-2 ${
              activeTabPartyId === 0
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Global
          </button>
          {otherParties.map((p) => (
            <button
              type="button"
              key={p.party_id}
              onClick={() => setActiveTabPartyId(p.party_id)}
              class={`whitespace-nowrap px-4 py-3 text-xs font-bold uppercase tracking-wider transition-colors border-b-2 ${
                activeTabPartyId === p.party_id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              🔒 {p.name}
            </button>
          ))}
        </div>

        {/* Messages Area */}
        <div ref={scrollRef} class="flex-1 overflow-y-auto p-4 space-y-4">
          {visibleComments.length === 0
            ? (
              <div class="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50">
                <span class="text-4xl mb-2">📭</span>
                <p class="text-sm">No messages yet.</p>
                <p class="text-xs">Start the conversation below.</p>
              </div>
            )
            : (
              visibleComments.map((c) => {
                const isMine = currentPartyId &&
                  c.author_party_id === currentPartyId;

                return (
                  <div
                    key={c.comment_id}
                    class={`flex flex-col ${
                      isMine ? "items-end" : "items-start"
                    }`}
                  >
                    <span class="text-[10px] text-muted-foreground mb-1 ml-1 mr-1">
                      {c.author_name} •{" "}
                      {new Date(c.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <div
                      class={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                        isMine
                          ? "bg-primary text-primary-foreground rounded-tr-none"
                          : "bg-background/10 text-foreground rounded-tl-none border border-border/5"
                      }`}
                    >
                      {c.comment_text}
                    </div>
                  </div>
                );
              })
            )}
        </div>

        {/* Input Area */}
        <div class="p-4 border-t border-border/10 bg-foreground/40">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            class="flex gap-2"
          >
            <input
              type="text"
              value={inputText}
              onInput={(e) =>
                setInputText((e.target as HTMLInputElement).value)}
              placeholder={activeTabPartyId === 0
                ? "Message everyone..."
                : "Send private message..."}
              class="flex-1 rounded-full bg-background/5 border border-border/10 px-4 py-2 text-sm focus:outline-none focus:border-primary transition-colors"
              disabled={isSending ||
                (!currentPartyId && activeTabPartyId !== 0)} // Guests without a party can't DM
            />
            <button
              type="submit"
              disabled={isSending || !inputText.trim()}
              class="bg-primary text-primary-foreground rounded-full w-10 h-10 flex items-center justify-center disabled:opacity-50 hover:bg-primary/90 transition-colors"
            >
              {isSending ? "..." : "↑"}
            </button>
          </form>
          {activeTabPartyId !== 0 && (
            <p class="text-[9px] text-amber-500 mt-2 text-center flex items-center justify-center gap-1">
              <span>🔒</span>{" "}
              End-to-end logically separated. Hidden from other parties.
            </p>
          )}
        </div>
      </div>
    </>
  );
}
