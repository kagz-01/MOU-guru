import { useState } from "preact/hooks";
import { ClipboardList, FileText, PenTool } from "lucide-preact";

interface WorkQueueItem {
  item_type: "signature" | "obligation" | "draft";
  mou_id: string;
  mou_title: string;
  mou_reference_no: string;
  mou_status: string;
  item_title: string;
  due_date: string | null;
  priority: "urgent" | "high" | "normal";
  action_label: string;
  action_url: string;
}

interface DashboardWorkQueueProps {
  items: WorkQueueItem[];
}

const TYPE_CONFIG: Record<string, { icon: any; color: string; bg: string }> = {
  signature: {
    icon: <PenTool class="w-4 h-4" />,
    color: "text-amber-accent",
    bg: "bg-amber-accent/10",
  },
  obligation: {
    icon: <ClipboardList class="w-4 h-4" />,
    color: "text-amber-500",
    bg: "bg-amber-500/10",
  },
  draft: {
    icon: <FileText class="w-4 h-4" />,
    color: "text-muted-foreground",
    bg: "bg-border/20",
  },
};

const PRIORITY_CONFIG: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  urgent: {
    label: "Urgent",
    color: "text-red-500",
    bg: "bg-red-500/10",
  },
  high: {
    label: "High",
    color: "text-amber-500",
    bg: "bg-amber-500/10",
  },
  normal: {
    label: "Normal",
    color: "text-muted-foreground",
    bg: "bg-border/10",
  },
};

export default function DashboardWorkQueue({ items }: DashboardWorkQueueProps) {
  const [completingId, setCompletingId] = useState<string | null>(null);

  if (items.length === 0) {
    return (
      <div class="text-center py-10">
        <div class="w-14 h-14 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-4">
          <span class="text-2xl">✨</span>
        </div>
        <p class="text-sm font-bold text-foreground mb-1">All caught up!</p>
        <p class="text-xs text-muted-foreground">
          No items need your attention right now
        </p>
      </div>
    );
  }

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return null;
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.ceil((date.getTime() - now.getTime()) / 86400000);

    if (diffDays < 0) return `${Math.abs(diffDays)}d overdue`;
    if (diffDays === 0) return "Due today";
    if (diffDays === 1) return "Due tomorrow";
    if (diffDays <= 7) return `Due in ${diffDays}d`;
    return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
  };

  const handleMarkComplete = (item: WorkQueueItem) => {
    if (item.item_type !== "obligation") return;
    setCompletingId(item.mou_id + item.item_title);
    // Optimistic UI - in production, this would call an API
    setTimeout(() => setCompletingId(null), 1000);
  };

  return (
    <div class="space-y-2">
      {items.map((item, idx) => {
        const typeConfig = TYPE_CONFIG[item.item_type] || TYPE_CONFIG.draft;
        const priorityConfig = PRIORITY_CONFIG[item.priority] ||
          PRIORITY_CONFIG.normal;
        const dueLabel = formatDate(item.due_date);
        const isCompleting = completingId === (item.mou_id + item.item_title);

        return (
          <div
            key={`${item.mou_id}-${item.item_title}-${idx}`}
            class={`flex flex-col sm:flex-row sm:items-center gap-3 p-3.5 sm:p-3 rounded-xl bg-background/30 border border-white/5 hover:bg-background/50 hover:border-primary/20 transition-all group ${
              item.priority === "urgent" ? "border-l-2 border-l-red-500" : ""
            }`}
          >
            {/* Type icon */}
            <div
              class={`hidden sm:flex w-9 h-9 rounded-lg ${typeConfig.bg} items-center justify-center shrink-0`}
            >
              <span class="text-sm">{typeConfig.icon}</span>
            </div>

            {/* Content */}
            <div class="flex-1 min-w-0">
              <div class="flex items-start sm:items-center justify-between gap-2 mb-1">
                <p class="text-sm sm:text-xs font-bold text-foreground line-clamp-2 sm:truncate">
                  {item.item_title}
                </p>
                <span
                  class={`text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${priorityConfig.bg} ${priorityConfig.color}`}
                >
                  {priorityConfig.label}
                </span>
              </div>
              <p class="text-xs sm:text-[10px] text-muted-foreground line-clamp-2 sm:truncate">
                {item.mou_title}
              </p>
            </div>

            {/* Due date */}
            {dueLabel && (
              <span
                class={`text-[11px] sm:text-[10px] font-mono shrink-0 ${
                  item.priority === "urgent"
                    ? "text-red-500 font-bold"
                    : "text-muted-foreground"
                }`}
              >
                {dueLabel}
              </span>
            )}

            {/* Action button */}
            <a
              href={item.action_url}
              class={`w-full sm:w-auto min-h-11 sm:min-h-0 text-center shrink-0 text-[10px] sm:text-[9px] font-bold uppercase tracking-wider px-3 py-2.5 sm:py-1.5 rounded-lg transition-all ${
                item.item_type === "obligation"
                  ? "bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-white"
                  : item.item_type === "signature"
                  ? "bg-amber-accent/10 text-amber-accent hover:bg-amber-accent hover:text-white"
                  : "bg-border/20 text-muted-foreground hover:bg-border/40"
              } ${isCompleting ? "opacity-50 pointer-events-none" : ""}`}
              onClick={(e) => {
                if (item.item_type === "obligation") {
                  e.preventDefault();
                  handleMarkComplete(item);
                }
              }}
            >
              {isCompleting ? "..." : item.action_label}
            </a>
          </div>
        );
      })}
    </div>
  );
}
