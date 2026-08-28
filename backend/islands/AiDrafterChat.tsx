// backend/islands/AiDrafterChat.tsx
// Conversational AI MOU Drafter — chat interface that gathers requirements then generates.
import { useEffect, useRef, useState } from "preact/hooks";
import { Bot, Send, Sparkles, User } from "lucide-preact";
import {
  emptyTemplateData,
  MouFormData,
} from "../utils/templates.ts";

interface AiDrafterChatProps {
  onSelectTemplate: (data: MouFormData) => void;
  onClose: () => void;
}

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  timestamp: number;
};

const GREETING: ChatMessage = {
  role: "assistant",
  content:
    "Hello! I'm your MOU drafting assistant. I'll help you create a professional agreement step by step.\n\nTo get started — what type of partnership or agreement are you looking to draft?",
  timestamp: Date.now(),
};

export default function AiDrafterChat(
  { onSelectTemplate, onClose }: AiDrafterChatProps,
) {
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Auto-focus input
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || isLoading) return;

    const userMsg: ChatMessage = {
      role: "user",
      content: text,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);
    setError(null);

    try {
      // Build conversation history for the API (without timestamps)
      const apiMessages = [...messages, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch("/api/mou/drafter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ messages: apiMessages, action: "chat" }),
      });

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(
          `Server error ${res.status}: ${body.slice(0, 200) || res.statusText}`,
        );
      }

      const data = await res.json();

      const assistantMsg: ChatMessage = {
        role: "assistant",
        content: data.reply || "I'm not sure how to respond. Could you rephrase?",
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, assistantMsg]);

      if (data.ready) {
        setIsReady(true);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const generateMou = async () => {
    setIsGenerating(true);
    setError(null);

    try {
      const apiMessages = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch("/api/mou/drafter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ messages: apiMessages, action: "generate" }),
      });

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(
          `Server error ${res.status}: ${body.slice(0, 200) || res.statusText}`,
        );
      }

      const data = await res.json();
      const generated = data.template;
      const collected = data.formData || {};

      if (!generated || !generated.content_html) {
        throw new Error("AI returned an invalid draft.");
      }

      // Map collected conversation data to MouFormData
      const today = new Date().toISOString().split("T")[0];
      const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

      // Parse duration string to end date
      let endDate = nextYear;
      const durationStr = String(collected.duration || "").toLowerCase();
      const durationMatch = durationStr.match(/(\d+)\s*(year|month|day)/);
      if (durationMatch) {
        const num = parseInt(durationMatch[1]);
        const unit = durationMatch[2];
        const d = new Date();
        if (unit === "year") d.setFullYear(d.getFullYear() + num);
        else if (unit === "month") d.setMonth(d.getMonth() + num);
        else if (unit === "day") d.setDate(d.getDate() + num);
        endDate = d.toISOString().split("T")[0];
      }

      const formData: MouFormData = {
        ...emptyTemplateData,
        title: String(generated.title || collected.title || "AI Draft"),
        description: String(generated.description || ""),
        agreement_type: String(collected.agreement_type || "Other"),
        party_names: [
          String(collected.party_a || ""),
          String(collected.party_b || ""),
        ],
        start_date: today,
        end_date: endDate,
        business_objective: String(collected.purpose || ""),
        governing_law: String(collected.governing_law || "Laws of Kenya"),
        confidentiality: Boolean(collected.confidentiality),
        ip_terms: String(collected.ip_terms || ""),
        termination_clause: String(collected.termination_clause || ""),
        renewal_terms: String(collected.renewal_terms || ""),
        category: String(generated.category || "Generated"),
        content_html: String(generated.content_html),
        source_template_id: undefined,
      };

      onSelectTemplate(formData);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Generation failed. Please try again.",
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div class="flex flex-col h-full max-h-[80vh]">
      {/* Chat messages */}
      <div class="flex-1 overflow-y-auto px-6 py-4 space-y-4 min-h-0">
        {messages.map((msg, i) => (
          <div
            key={i}
            class={`flex items-start gap-3 ${
              msg.role === "user" ? "flex-row-reverse" : ""
            }`}
          >
            {/* Avatar */}
            <span
              class={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl text-sm ${
                msg.role === "assistant"
                  ? "bg-primary/10 text-primary"
                  : "bg-accent/10 text-accent"
              }`}
            >
              {msg.role === "assistant" ? <Bot size={18} /> : <User size={18} />}
            </span>

            {/* Bubble */}
            <div
              class={`max-w-[80%] rounded-3xl px-5 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === "assistant"
                  ? "border border-border/10 bg-background text-foreground shadow-sm"
                  : "bg-primary text-primary-foreground"
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {isLoading && (
          <div class="flex items-start gap-3">
            <span class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary text-sm">
              <Bot size={18} />
            </span>
            <div class="border border-border/10 bg-background rounded-3xl px-5 py-3 shadow-sm">
              <div class="flex gap-1.5">
                <span class="w-2 h-2 bg-foreground/30 rounded-full animate-bounce [animation-delay:0ms]" />
                <span class="w-2 h-2 bg-foreground/30 rounded-full animate-bounce [animation-delay:150ms]" />
                <span class="w-2 h-2 bg-foreground/30 rounded-full animate-bounce [animation-delay:300ms]" />
              </div>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Error message */}
      {error && (
        <div class="px-6 py-2">
          <p class="text-sm text-rose-400 font-semibold">{error}</p>
        </div>
      )}

      {/* Generate button (appears when AI is ready) */}
      {isReady && (
        <div class="px-6 py-3 border-t border-border/10">
          <button
            type="button"
            onClick={generateMou}
            disabled={isGenerating}
            class="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-primary text-primary-foreground text-sm font-bold uppercase tracking-widest shadow-lg hover:shadow-primary/20 hover:bg-primary/90 transition-all disabled:opacity-50"
          >
            <Sparkles size={16} />
            {isGenerating ? "Generating MOU..." : "Generate MOU"}
          </button>
        </div>
      )}

      {/* Input area */}
      <div class="px-6 py-4 border-t border-border/10">
        <div class="flex items-end gap-3">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput((e.target as HTMLTextAreaElement).value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isReady
                ? "Add any final details, or click Generate MOU above..."
                : "Describe your agreement..."
            }
            rows={2}
            class="flex-1 resize-none rounded-2xl border border-border/20 bg-background/80 px-4 py-3 text-sm text-foreground focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
          />
          <button
            type="button"
            onClick={sendMessage}
            disabled={!input.trim() || isLoading}
            class="shrink-0 h-11 w-11 flex items-center justify-center rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all disabled:opacity-40"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
