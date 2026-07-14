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
  mou_title: string;
  title: string;
  description: string;
  created_at: string;
}

export default function CommandCenterIsland(props: {
  notifications: Notification[];
  drafts: Draft[];
}) {
  const [notifications, setNotifications] = useState(props.notifications);
  const [drafts, setDrafts] = useState(props.drafts);

  const markRead = async (id: string) => {
    // Optimistic UI update
    setNotifications((prev) => prev.filter((n) => n.notification_id !== id));

    // API Call
    await fetch("/api/engine/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "read_notification", id }),
    });
  };

  const approveDraft = async (id: string) => {
    // Optimistic UI update
    setDrafts((prev) => prev.filter((d) => d.amendment_id !== id));

    // API Call
    await fetch("/api/engine/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "approve_draft", id }),
    });
  };

  return (
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* ── Intelligence Feed ── */}
      <section class="space-y-6">
        <h2 class="text-xl font-bold text-gray-100 flex items-center gap-2">
          <span class="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
          Intelligence Feed
        </h2>

        {notifications.length === 0
          ? (
            <div class="glass-panel p-8 text-center text-gray-400 rounded-xl border border-gray-800">
              No new intelligence.
            </div>
          )
          : (
            <div class="space-y-4">
              {notifications.map((notif) => (
                <div
                  key={notif.notification_id}
                  class={`p-5 rounded-xl border backdrop-blur-md transition-all hover:bg-white/5
                  ${
                    notif.type === "critical"
                      ? "bg-rose-900/10 border-rose-500/30"
                      : notif.type === "warning"
                      ? "bg-amber-900/10 border-amber-500/30"
                      : "bg-slate-800/50 border-slate-700/50"
                  }
                `}
                >
                  <div class="flex justify-between items-start gap-4">
                    <div>
                      <h3
                        class={`font-semibold mb-1 
                      ${
                          notif.type === "critical"
                            ? "text-rose-400"
                            : notif.type === "warning"
                            ? "text-amber-400"
                            : "text-cyan-400"
                        }
                    `}
                      >
                        {notif.title}
                      </h3>
                      <p class="text-gray-300 text-sm leading-relaxed">
                        {notif.body}
                      </p>
                      <p class="text-gray-500 text-xs mt-3">
                        {new Date(notif.created_at).toLocaleString()}
                      </p>
                    </div>
                    <button
                      onClick={() => markRead(notif.notification_id)}
                      class="text-xs px-3 py-1.5 rounded-full bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors border border-gray-700 shrink-0"
                    >
                      Acknowledge
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
      </section>

      {/* ── Approval Queue ── */}
      <section class="space-y-6">
        <h2 class="text-xl font-bold text-gray-100 flex items-center gap-2">
          <span class="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
          Approval Queue
        </h2>

        {drafts.length === 0
          ? (
            <div class="glass-panel p-8 text-center text-gray-400 rounded-xl border border-gray-800">
              No pending drafts awaiting approval.
            </div>
          )
          : (
            <div class="space-y-4">
              {drafts.map((draft) => (
                <div
                  key={draft.amendment_id}
                  class="p-5 rounded-xl bg-slate-800/50 border border-slate-700/50 backdrop-blur-md transition-all hover:border-amber-500/30"
                >
                  <div class="flex justify-between items-start gap-4">
                    <div>
                      <div class="text-xs font-medium text-amber-400/80 mb-1 uppercase tracking-wider">
                        Target: {draft.mou_title}
                      </div>
                      <h3 class="font-semibold text-gray-100 mb-2">
                        {draft.title}
                      </h3>
                      <p class="text-gray-300 text-sm">{draft.description}</p>
                    </div>
                  </div>
                  <div class="mt-5 flex gap-3">
                    <button
                      onClick={() => approveDraft(draft.amendment_id)}
                      class="text-sm px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold transition-colors"
                    >
                      Approve Draft
                    </button>
                    <button class="text-sm px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors border border-gray-700">
                      Review Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
      </section>
    </div>
  );
}
