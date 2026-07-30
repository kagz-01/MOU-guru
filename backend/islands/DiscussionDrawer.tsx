import { useEffect, useRef, useState } from "preact/hooks";

interface Comment {
  id: string;
  author: string;
  text: string;
  timestamp: string;
  clauseRef?: string;
  clauseText?: string;
}

export default function DiscussionDrawer({
  mouId: _mouId,
  isOpen,
  onClose,
}: {
  mouId: string;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [comments, setComments] = useState<Comment[]>([
    {
      id: "1",
      author: "Legal Dept",
      text: "Looks good, but we should probably clarify the termination terms.",
      timestamp: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      id: "2",
      author: "Jane Doe",
      text: "Can we extend the grace period here?",
      timestamp: new Date(Date.now() - 1800000).toISOString(),
      clauseRef: "clause-3",
      clauseText: "Termination upon 30 days notice...",
    },
  ]);
  const [newComment, setNewComment] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(
        () => endRef.current?.scrollIntoView({ behavior: "smooth" }),
        100,
      );
    }
  }, [isOpen, comments.length]);

  const handleSend = () => {
    if (!newComment.trim()) return;
    setComments([
      ...comments,
      {
        id: Date.now().toString(),
        author: "You",
        text: newComment,
        timestamp: new Date().toISOString(),
      },
    ]);
    setNewComment("");
  };

  const jumpToClause = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("bg-primary/20", "transition-colors", "duration-1000");
      setTimeout(() => el.classList.remove("bg-primary/20"), 2000);
      onClose(); // Optional: close drawer to show the clause
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        class={`fixed inset-0 bg-background/40 backdrop-blur-sm z-[100] transition-opacity duration-500 ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        class={`fixed top-0 right-0 h-full w-full sm:w-[450px] bg-background/80 backdrop-blur-2xl border-l border-border/40 z-[101] shadow-2xl transition-transform duration-500 flex flex-col ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div class="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-accent/5 pointer-events-none" />

        {/* Header */}
        <div class="relative z-10 p-6 border-b border-border/30 flex justify-between items-center bg-background/50">
          <div>
            <div class="text-[10px] font-black uppercase tracking-widest text-primary mb-1">
              Live Negotiation
            </div>
            <h2 class="text-xl font-serif font-black">Discussion Thread</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            class="w-10 h-10 rounded-full bg-background/50 border border-border hover:bg-border/50 flex items-center justify-center transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Chat Area */}
        <div class="relative z-10 flex-1 overflow-y-auto p-6 space-y-6">
          {comments.map((msg) => {
            const isMe = msg.author === "You";
            return (
              <div
                key={msg.id}
                class={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
              >
                <div class="flex items-baseline gap-2 mb-1">
                  <span class="text-xs font-bold">{msg.author}</span>
                  <span class="text-[9px] text-muted-foreground uppercase tracking-wider">
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <div
                  class={`max-w-[85%] rounded-[1.5rem] p-4 text-sm shadow-md ${
                    isMe
                      ? "bg-primary text-primary-foreground rounded-tr-none"
                      : "bg-background/60 border border-border/50 backdrop-blur-md rounded-tl-none"
                  }`}
                >
                  {msg.clauseRef && msg.clauseText && (
                    <div
                      class={`mb-3 p-2 rounded-lg text-xs border cursor-pointer hover:opacity-80 transition-opacity ${
                        isMe
                          ? "bg-black/20 border-white/20"
                          : "bg-primary/5 border-primary/20 text-foreground"
                      }`}
                      onClick={() => jumpToClause(msg.clauseRef!)}
                    >
                      <div class="text-[9px] uppercase tracking-widest mb-1 opacity-70 flex items-center gap-1">
                        <span>🔗</span> Clause Reference
                      </div>
                      <div class="line-clamp-2 italic">"{msg.clauseText}"</div>
                    </div>
                  )}
                  {msg.text}
                </div>
              </div>
            );
          })}
          <div ref={endRef} />
        </div>

        {/* Input Area */}
        <div class="relative z-10 p-6 bg-background/80 border-t border-border/30">
          <div class="relative">
            <textarea
              value={newComment}
              onInput={(e) => setNewComment(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Type a message or highlight a clause to comment..."
              class="w-full bg-background/50 border border-border/50 rounded-2xl py-3 pl-4 pr-12 text-sm focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 resize-none min-h-[50px] max-h-[120px] shadow-inner"
              rows={1}
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={!newComment.trim()}
              class="absolute right-2 bottom-2 w-8 h-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-50 transition-colors"
            >
              ↑
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
