import { useEffect, useMemo, useState } from "preact/hooks";

type Notification = {
  notification_id: string;
  title: string;
  body: string;
  type: "info" | "warning" | "critical" | "success" | "mou_invite";
  entity_type: string | null;
  entity_id: string | null;
  action_url: string | null;
  is_read: boolean;
  created_at: string;
};

const filterTypes = [
  "all",
  "unread",
  "mou_invite",
  "critical",
  "warning",
  "info",
  "success",
] as const;

type FilterType = (typeof filterTypes)[number];

const typeStyles: Record<string, { dot: string; badge: string }> = {
  mou_invite: {
    dot: "bg-primary animate-pulse",
    badge: "border-primary text-primary",
  },
  critical: {
    dot: "bg-rose-500 animate-ping",
    badge: "border-rose-500 text-rose-400",
  },
  warning: { dot: "bg-amber-500", badge: "border-amber-500 text-amber-400" },
  success: {
    dot: "bg-emerald-500",
    badge: "border-emerald-500 text-emerald-400",
  },
  info: { dot: "bg-primary", badge: "border-primary text-primary" },
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<FilterType>("all");
  const [countsByType, setCountsByType] = useState<Record<string, number>>({});

  const activeType = filter === "all" || filter === "unread"
    ? undefined
    : filter;
  const showUnreadOnly = filter === "unread";

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (showUnreadOnly) params.set("unread", "true");
    if (activeType) params.set("type", activeType);
    params.set("limit", "50");
    return `/api/notifications?${params.toString()}`;
  }, [showUnreadOnly, activeType]);

  const fetchNotifications = async () => {
    try {
      const res = await fetch(queryString);
      if (!res.ok) return;
      const data = await res.json();
      setNotifications(data.notifications ?? []);
      setUnread(data.unread_count ?? 0);
      setCountsByType(data.counts_by_type ?? {});
    } catch {
      // Silently fail — bell is a non-critical UI element
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll every 90 seconds
    const interval = setInterval(fetchNotifications, 90000);
    return () => clearInterval(interval);
  }, [queryString]);

  const markAllRead = async () => {
    setLoading(true);
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_all_read" }),
      });
      if (showUnreadOnly) {
        setNotifications([]);
      } else {
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      }
      setUnread(0);
    } finally {
      setLoading(false);
    }
  };

  const clearAll = async () => {
    setLoading(true);
    try {
      await fetch("/api/notifications", { method: "DELETE" });
      setNotifications([]);
      setUnread(0);
      setCountsByType({});
    } finally {
      setLoading(false);
    }
  };

  const deleteOneNotification = async (
    id: string,
    notificationType?: string,
    wasUnread?: boolean,
  ) => {
    setLoading(true);
    try {
      await fetch(
        `/api/notifications?notification_id=${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        },
      );
      setNotifications((prev) => prev.filter((n) => n.notification_id !== id));
      if (wasUnread) {
        setUnread((prev) => Math.max(0, prev - 1));
      }
      if (notificationType) {
        setCountsByType((prev) => ({
          ...prev,
          [notificationType]: Math.max(0, (prev[notificationType] ?? 1) - 1),
        }));
      }
    } finally {
      setLoading(false);
    }
  };

  const markOneRead = async (id: string) => {
    setLoading(true);
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notification_id: id }),
      });
      setNotifications((prev) =>
        prev
          .map((n) => n.notification_id === id ? { ...n, is_read: true } : n)
          .filter((n) => !(showUnreadOnly && n.notification_id === id))
      );
      setUnread((prev) => Math.max(0, prev - 1));
    } finally {
      setLoading(false);
    }
  };

  const renderBody = (body: string) => {
    const parts = body.split(/(https?:\/\/[^\s]+)/g);
    return parts.map((part, index) => {
      if (/^https?:\/\//.test(part)) {
        return (
          <a
            key={index}
            href={part}
            target="_blank"
            rel="noreferrer noopener"
            class="text-primary underline"
          >
            {part}
          </a>
        );
      }
      return <span key={index}>{part}</span>;
    });
  };

  return (
    <div class="relative">
      {/* Bell button */}
      <button
        type="button"
        id="notification-bell"
        onClick={() => setOpen((o) => !o)}
        class="relative w-9 h-9 flex items-center justify-center border-2 border-border hover:border-primary transition-colors"
        aria-label="Notifications"
      >
        <svg
          class="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width={2}
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
        {unread > 0 && (
          <span class="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center border-2 border-background">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {/* Dropdown panel */}
      {open && (
        <div class="absolute right-0 top-12 w-[420px] rounded-2xl border border-white/10 bg-black/80 backdrop-blur-xl shadow-2xl z-[100] animate-fade-in overflow-hidden">
          {/* Header */}
          <div class="flex flex-col gap-3 px-5 py-4 border-b border-white/5">
            <div class="flex items-center justify-between gap-4">
              <h3 class="font-black uppercase tracking-widest text-sm font-serif">
                Notifications
                {unread > 0 && (
                  <span class="ml-2 text-[10px] px-2 py-0.5 bg-rose-500 text-white font-black rounded-full">
                    {unread} NEW
                  </span>
                )}
              </h3>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  onClick={markAllRead}
                  disabled={loading}
                  class="text-[10px] font-black uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
                >
                  Mark all read
                </button>
                <button
                  type="button"
                  onClick={clearAll}
                  disabled={loading}
                  class="text-[10px] font-black uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
                >
                  Clear all
                </button>
              </div>
            </div>

            <div class="flex flex-wrap gap-2">
              {filterTypes.map((typeOption) => {
                const label = typeOption === "all"
                  ? "All"
                  : typeOption === "unread"
                  ? "Unread"
                  : typeOption === "mou_invite"
                  ? "Invites"
                  : typeOption.charAt(0).toUpperCase() + typeOption.slice(1);
                const count = typeOption === "unread"
                  ? unread
                  : countsByType[typeOption] ?? 0;
                return (
                  <button
                    type="button"
                    key={typeOption}
                    onClick={() => setFilter(typeOption)}
                    class={`text-[10px] uppercase tracking-wider px-3 py-1 rounded-full border transition-colors ${
                      filter === typeOption
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border/50 hover:bg-white/5"
                    }`}
                  >
                    {label} {count > 0 ? `(${count})` : ""}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notification list */}
          <div class="max-h-[400px] overflow-y-auto divide-y divide-border">
            {notifications.length === 0
              ? (
                <div class="py-12 text-center">
                  <p class="text-sm font-serif text-muted-foreground">
                    All clear. No alerts.
                  </p>
                </div>
              )
              : (
                notifications.map((n) => {
                  const styles = typeStyles[n.type] ?? typeStyles.info;
                  const isInvite = n.type === "mou_invite";
                  return (
                    <div
                      key={n.notification_id}
                      class={`px-5 py-4 flex gap-3 transition-colors ${
                        !n.is_read ? "bg-primary/5" : ""
                      } ${isInvite ? "hover:bg-primary/10" : "hover:bg-muted/30"}`}
                      onClick={() =>
                        !n.is_read && markOneRead(n.notification_id)}
                    >
                      {/* Status dot */}
                      <div class="mt-1.5 shrink-0">
                        <div
                          class={`w-2 h-2 rounded-full ${
                            !n.is_read ? styles.dot : "bg-muted-foreground/30"
                          }`}
                        />
                      </div>

                      {/* Content */}
                      <div class="flex-1 min-w-0">
                        <div class="flex justify-between items-start gap-2 mb-0.5">
                          <p
                            class={`text-xs font-black uppercase tracking-wider ${
                              !n.is_read
                                ? "text-foreground"
                                : "text-muted-foreground"
                            }`}
                          >
                            {n.title}
                          </p>
                          <div class="flex items-center gap-2">
                            <span class="text-[9px] text-muted-foreground shrink-0 font-mono">
                              {timeAgo(n.created_at)}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteOneNotification(
                                  n.notification_id,
                                  n.type,
                                  !n.is_read,
                                );
                              }}
                              class="text-[9px] font-black uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
                              aria-label={`Delete notification ${n.title}`}
                            >
                              ×
                            </button>
                          </div>
                        </div>
                        <p class="text-xs text-muted-foreground leading-relaxed">
                          {renderBody(n.body)}
                        </p>
                        {/* MOU Invite CTA */}
                        {isInvite && n.action_url && (
                          <a
                            href={n.action_url}
                            onClick={(e) => {
                              e.stopPropagation();
                              markOneRead(n.notification_id);
                            }}
                            class="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-[10px] font-black uppercase tracking-widest transition-colors hover:bg-primary/80"
                          >
                            <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Open &amp; Sign MOU
                          </a>
                        )}
                        {!isInvite && n.entity_id && (
                          <a
                            href={`/mou/${n.entity_id}`}
                            class="text-[9px] font-black uppercase tracking-wider text-primary hover:underline mt-1 block"
                            onClick={(e) => e.stopPropagation()}
                          >
                            View Agreement →
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
          </div>

          {/* Footer */}
          <div class="px-5 py-3 border-t border-white/5">
            <button
              type="button"
              onClick={() => setOpen(false)}
              class="text-[10px] font-black uppercase tracking-wider text-muted-foreground hover:text-foreground w-full text-center transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
