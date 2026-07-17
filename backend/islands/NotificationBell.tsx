import { useEffect, useState } from "preact/hooks";

type Notification = {
  notification_id: string;
  title: string;
  body: string;
  type: "info" | "warning" | "critical" | "success";
  entity_type: string | null;
  entity_id: string | null;
  is_read: boolean;
  created_at: string;
};

const typeStyles: Record<string, { dot: string; badge: string }> = {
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

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (!res.ok) return;
      const data = await res.json();
      setNotifications(data.notifications ?? []);
      setUnread(data.unread_count ?? 0);
    } catch {
      // Silently fail — bell is a non-critical UI element
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll every 90 seconds
    const interval = setInterval(fetchNotifications, 90000);
    return () => clearInterval(interval);
  }, []);

  const markAllRead = async () => {
    setLoading(true);
    try {
      await fetch("/api/notifications", { method: "PATCH" });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnread(0);
    } finally {
      setLoading(false);
    }
  };

  const markOneRead = async (id: string) => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notification_id: id }),
    });
    setNotifications((prev) =>
      prev.map((n) => n.notification_id === id ? { ...n, is_read: true } : n)
    );
    setUnread((prev) => Math.max(0, prev - 1));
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
        <div class="absolute right-0 top-12 w-[380px] bg-background border-4 border-foreground shadow-[8px_8px_0px_0px_currentColor] z-[100] animate-fade-in">
          {/* Header */}
          <div class="flex justify-between items-center px-5 py-4 border-b-2 border-border">
            <h3 class="font-black uppercase tracking-widest text-sm">
              Alerts
              {unread > 0 && (
                <span class="ml-2 text-[10px] px-2 py-0.5 bg-rose-500 text-white font-black rounded-none">
                  {unread} NEW
                </span>
              )}
            </h3>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                disabled={loading}
                class="text-[10px] font-black uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
              >
                Mark all read
              </button>
            )}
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
                  return (
                    <div
                      key={n.notification_id}
                      class={`px-5 py-4 flex gap-3 hover:bg-muted/30 transition-colors cursor-default ${
                        !n.is_read ? "bg-primary/5" : ""
                      }`}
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
                          <span class="text-[9px] text-muted-foreground shrink-0 font-mono">
                            {timeAgo(n.created_at)}
                          </span>
                        </div>
                        <p class="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                          {n.body}
                        </p>
                        {n.entity_id && (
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
          <div class="px-5 py-3 border-t-2 border-border">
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
