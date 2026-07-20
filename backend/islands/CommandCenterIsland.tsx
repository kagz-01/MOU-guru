import { useState } from "preact/hooks";

interface Notification {
  notification_id: string;
  title: string;
  body: string;
  type: "info" | "warning" | "critical" | "success";
  created_at: string;
}

interface Draft {
  amendment_id: string;
  mou_id: string;
  mou_title: string;
  title: string;
  description: string;
  created_at: string;
}

const typeStyles: Record<
  string,
  { card: string; title: string; badge: string }
> = {
  critical: {
    card: "border-rose-500/30 bg-rose-500/5",
    title: "text-rose-400",
    badge: "bg-rose-500/10 text-rose-400",
  },
  warning: {
    card: "border-amber-500/30 bg-amber-500/5",
    title: "text-amber-400",
    badge: "bg-amber-500/10 text-amber-400",
  },
  success: {
    card: "border-primary/30 bg-primary/5",
    title: "text-primary",
    badge: "bg-primary/10 text-primary",
  },
  info: {
    card: "border-border/50 bg-background/40",
    title: "text-foreground",
    badge: "bg-muted/40 text-muted-foreground",
  },
};

export default function CommandCenterIsland(props: {
  notifications: Notification[];
  drafts: Draft[];
}) {
  const [notifications, setNotifications] = useState(props.notifications);
  const [drafts, setDrafts] = useState(props.drafts);
  const [approving, setApproving] = useState<string | null>(null);

  const markRead = async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.notification_id !== id));
    await fetch("/api/engine/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "read_notification", id }),
    });
  };

  const approveDraft = async (id: string) => {
    setApproving(id);
    await fetch("/api/engine/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "approve_draft", id }),
    });
    setDrafts((prev) => prev.filter((d) => d.amendment_id !== id));
    setApproving(null);
  };

  return (
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* ── Intelligence Feed ── */}
      <section class="space-y-4">
        <div class="flex items-center gap-3 mb-6">
          <span class="w-2 h-2 rounded-full bg-primary animate-pulse" />
          <h2 class="text-sm font-bold uppercase tracking-widest text-muted-foreground">
            Intelligence Feed
          </h2>
          {notifications.length > 0 && (
            <span class="text-[10px] font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
              {notifications.length}
            </span>
          )}
        </div>

        {notifications.length === 0
          ? (
            <div class="glass-card p-8 text-center">
              <div class="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <svg
                  class="w-6 h-6 text-primary"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <p class="text-muted-foreground font-bold text-sm">
                All clear. No new intelligence signals.
              </p>
            </div>
          )
          : (
            <div class="space-y-3">
              {notifications.map((notif) => {
                const style = typeStyles[notif.type] ?? typeStyles.info;
                return (
                  <div
                    key={notif.notification_id}
                    class={`glass-card p-5 border transition-all hover:-translate-y-0.5 ${style.card}`}
                  >
                    <div class="flex justify-between items-start gap-4">
                      <div class="flex-1">
                        <div class="flex items-center gap-2 mb-2">
                          <span
                            class={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${style.badge}`}
                          >
                            {notif.type}
                          </span>
                          <span class="text-[10px] text-muted-foreground font-mono">
                            {new Date(notif.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <h3 class={`font-bold text-sm mb-1 ${style.title}`}>
                          {notif.title}
                        </h3>
                        <p class="text-muted-foreground text-sm leading-relaxed">
                          {notif.body}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => markRead(notif.notification_id)}
                        class="text-xs px-3 py-1.5 rounded-full border border-border/50 hover:bg-primary/5 hover:border-primary/30 text-muted-foreground hover:text-primary transition-colors shrink-0"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
      </section>

      {/* ── Approval Queue ── */}
      <section class="space-y-4">
        <div class="flex items-center gap-3 mb-6">
          <span class="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          <h2 class="text-sm font-bold uppercase tracking-widest text-muted-foreground">
            Approval Queue
          </h2>
          {drafts.length > 0 && (
            <span class="text-[10px] font-bold bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full">
              {drafts.length}
            </span>
          )}
        </div>

        {drafts.length === 0
          ? (
            <div class="glass-card p-8 text-center">
              <div class="w-12 h-12 rounded-full bg-amber-400/10 flex items-center justify-center mx-auto mb-4">
                <svg
                  class="w-6 h-6 text-amber-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  />
                </svg>
              </div>
              <p class="text-muted-foreground font-bold text-sm">
                No amendments awaiting approval.
              </p>
            </div>
          )
          : (
            <div class="space-y-3">
              {drafts.map((draft) => (
                <div
                  key={draft.amendment_id}
                  class="glass-card p-5 border border-amber-500/20 bg-amber-500/5 hover:-translate-y-0.5 transition-all"
                >
                  <div class="mb-3">
                    <div class="text-[10px] font-bold uppercase tracking-widest text-amber-400 mb-1">
                      Agreement: {draft.mou_title}
                    </div>
                    <h3 class="font-bold text-foreground">{draft.title}</h3>
                    <p class="text-sm text-muted-foreground mt-1 leading-relaxed">
                      {draft.description}
                    </p>
                  </div>
                  <div class="flex gap-3 pt-3 border-t border-border/30">
                    <button
                      type="button"
                      onClick={() => approveDraft(draft.amendment_id)}
                      disabled={approving === draft.amendment_id}
                      class="text-xs px-4 py-2 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold transition-colors disabled:opacity-50"
                    >
                      {approving === draft.amendment_id
                        ? "Approving..."
                        : "Approve"}
                    </button>
                    <a
                      href={`/mou/${draft.mou_id}`}
                      class="text-xs px-4 py-2 rounded-full border border-border/50 text-muted-foreground hover:text-foreground hover:border-border transition-colors"
                    >
                      Review Details
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
      </section>
    </div>
  );
}

{/* aria-label */}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
