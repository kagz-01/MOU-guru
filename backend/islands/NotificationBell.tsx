import { useEffect, useRef, useState } from "preact/hooks";

interface Notification {
  notification_id: string;
  title: string;
  body: string;
  type: "info" | "warning" | "critical" | "success";
  entity_type: string | null;
  entity_id: string | null;
  is_read: boolean;
  created_at: string;
}

export default function NotificationBell() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    fetchNotifications();
    connectSSE();

    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current && !dropdownRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      eventSourceRef.current?.close();
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const connectSSE = () => {
    const source = new EventSource("/api/notifications/stream");
    eventSourceRef.current = source;

    source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "unread_count") {
          setUnreadCount(data.count);
        } else if (data.type === "new_notification") {
          setNotifications((prev) => [data.notification, ...prev]);
          setUnreadCount((prev) => prev + 1);
        }
      } catch {
        // Ignore malformed SSE payloads
      }
    };

    source.onerror = () => {
      source.close();
      // Reconnect after 5s
      setTimeout(connectSSE, 5000);
    };
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        const notifs = data.notifications || [];
        setNotifications(notifs);
        setUnreadCount(notifs.filter((n: Notification) => !n.is_read).length);
      }
    } catch (err) {
      console.error("Failed to fetch notifications", err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await fetch("/api/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_all_read" }),
      });
      setNotifications(notifications.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearAll = async () => {
    try {
      await fetch("/api/notifications?action=clear_all", { method: "DELETE" });
      setNotifications([]);
      setUnreadCount(0);
    } catch (err) {
      console.error(err);
    }
  };

  const handleNotificationClick = async (notif: Notification) => {
    if (!notif.is_read) {
      try {
        await fetch("/api/notifications", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "mark_read",
            notification_id: notif.notification_id,
          }),
        });
        setNotifications(
          notifications.map((n) =>
            n.notification_id === notif.notification_id
              ? { ...n, is_read: true }
              : n
          ),
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (err) {
        console.error(err);
      }
    }

    setIsOpen(false);

    // Smart Routing Logic
    if (notif.entity_type === "mou" && notif.entity_id) {
      globalThis.location.href = `/mou/${notif.entity_id}`;
    } else if (notif.entity_type === "milestone" && notif.entity_id) {
      globalThis.location.href = `/mou/${notif.entity_id}/milestones`;
    } else if (notif.entity_type === "obligation" && notif.entity_id) {
      globalThis.location.href = `/mou/${notif.entity_id}/milestones`;
    }
  };

  return (
    <div class="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        class="relative p-2 rounded-full bg-background/5 hover:bg-background/10 transition-colors border border-border/10 flex items-center justify-center"
      >
        <span class="text-xl">🔔</span>
        {unreadCount > 0 && (
          <span class="absolute top-0 right-0 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center translate-x-1 -translate-y-1 shadow-[0_0_10px_rgba(239,68,68,0.5)] animate-pulse">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div class="absolute right-0 mt-3 w-80 sm:w-96 bg-background border border-border/10 rounded-xl shadow-2xl z-50 overflow-hidden animate-slide-in-down origin-top-right">
          <div class="p-4 border-b border-border/10 bg-background/5 flex justify-between items-center">
            <h3 class="font-serif font-bold text-foreground">Notifications</h3>
            <div class="flex gap-3 text-xs">
              <button
                type="button"
                onClick={handleMarkAllRead}
                class="text-primary hover:text-primary/80 transition-colors"
              >
                Mark all read
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                class="text-muted-foreground hover:text-red-400 transition-colors"
              >
                Clear
              </button>
            </div>
          </div>

          <div class="max-h-[400px] overflow-y-auto">
            {notifications.length === 0
              ? (
                <div class="p-8 text-center text-sm text-muted-foreground italic">
                  You're all caught up!
                </div>
              )
              : (
                <ul class="divide-y divide-border/5">
                  {notifications.map((notif) => (
                    <li
                      key={notif.notification_id}
                      onClick={() => handleNotificationClick(notif)}
                      class={`p-4 cursor-pointer hover:bg-background/5 transition-colors flex gap-3 ${
                        !notif.is_read ? "bg-primary/5" : ""
                      }`}
                    >
                      <div class="text-2xl mt-1">
                        {notif.type === "critical"
                          ? "🔴"
                          : notif.type === "success"
                          ? "🟢"
                          : notif.type === "warning"
                          ? "🟠"
                          : "🔵"}
                      </div>
                      <div>
                        <h4
                          class={`text-sm font-semibold ${
                            !notif.is_read
                              ? "text-foreground"
                              : "text-foreground/80"
                          }`}
                        >
                          {notif.title}
                        </h4>
                        <p class="text-xs text-muted-foreground mt-1 line-clamp-2">
                          {notif.body}
                        </p>
                        <p class="text-[10px] text-muted-foreground/60 mt-2">
                          {new Date(notif.created_at).toLocaleString()}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
          </div>
        </div>
      )}
    </div>
  );
}
