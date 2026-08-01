import { useEffect, useState } from "preact/hooks";
import type {
  NotificationPreferences as NotificationPreferencesModel,
} from "../database/models/notification_preference.ts";

type TabId = "preferences" | "reminders" | "hub";

type NotificationPreferences = Omit<NotificationPreferencesModel, "user_id">;

interface NotificationRow {
  notification_id: string;
  title: string;
  body: string;
  type: "info" | "warning" | "critical" | "success";
  is_read: boolean;
  created_at: string;
}

interface ScheduledReminder {
  reminder_id: string;
  mou_id: string;
  reminder_type: string;
  scheduled_for: string;
  status: "Scheduled" | "Failed";
  message_body: string | null;
  obligation_title: string;
  mou_title: string;
}

const CHANNEL_ICON: Record<string, string> = {
  email: "📧",
  in_app: "🔔",
  sms: "💬",
  whatsapp: "💚",
};

const NOTIFICATION_TYPE_STYLE: Record<string, string> = {
  critical: "border-rose-500/30 bg-rose-500/5",
  warning: "border-amber-500/30 bg-amber-500/5",
  success: "border-emerald-500/30 bg-emerald-500/5",
  info: "border-border/20 bg-background/40",
};

const NOTIFICATION_DOT: Record<string, string> = {
  critical: "bg-rose-500",
  warning: "bg-amber-400",
  success: "bg-emerald-500",
  info: "bg-primary",
};

interface NotificationManagerProps {
  initialPrefs: NotificationPreferences;
}

export default function NotificationManager({
  initialPrefs,
}: NotificationManagerProps) {
  const [activeTab, setActiveTab] = useState<TabId>("preferences");
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(
    initialPrefs,
  );
  const [history, setHistory] = useState<NotificationRow[]>([]);
  const [scheduled, setScheduled] = useState<ScheduledReminder[]>([]);
  const [hubLoading, setHubLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (activeTab === "hub") loadHub();
  }, [activeTab]);

  // Load both inbox history + scheduled reminders concurrently
  const loadHub = async () => {
    setHubLoading(true);
    try {
      const [histRes, schedRes] = await Promise.all([
        fetch("/api/settings/notifications?action=history"),
        fetch("/api/settings/scheduled_reminders"),
      ]);
      if (histRes.ok) {
        const d = await histRes.json();
        setHistory(d.history || []);
      }
      if (schedRes.ok) {
        const d = await schedRes.json();
        setScheduled(d.reminders || []);
      }
    } catch (e) {
      console.error("Failed to load Action Hub data", e);
    } finally {
      setHubLoading(false);
    }
  };

  const handleSave = async (e: Event) => {
    e.preventDefault();
    if (!prefs) return;
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      const res = await fetch("/api/settings/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_prefs", prefs }),
      });
      if (res.ok) {
        const data = await res.json();
        setPrefs(data.prefs);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } catch (e) {
      console.error("Failed to save settings", e);
    } finally {
      setIsSaving(false);
    }
  };

  const markRead = async (id: string) => {
    try {
      await fetch("/api/settings/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_read", notification_id: id }),
      });
      setHistory(
        history.map((h) =>
          h.notification_id === id ? { ...h, is_read: true } : h
        ),
      );
    } catch (e) {
      console.error("Failed to mark read", e);
    }
  };

  const markAllRead = async () => {
    const unread = history.filter((h) => !h.is_read);
    await Promise.all(unread.map((h) => markRead(h.notification_id)));
  };

  const handleReminderAction = async (
    reminder_id: string,
    action: "cancel" | "snooze",
    snooze_days?: number,
  ) => {
    try {
      await fetch("/api/settings/scheduled_reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reminder_id, snooze_days }),
      });
      await loadHub();
    } catch (e) {
      console.error("Reminder action failed", e);
    }
  };

  // Derived data for Action Hub
  const now = new Date();
  const dayMs = 86_400_000;
  const urgent = scheduled.filter((r) => {
    const d = new Date(r.scheduled_for);
    return d < new Date(now.getTime() + 7 * dayMs);
  });
  const unreadCount = history.filter((h) => !h.is_read).length;
  const hubBadge = urgent.length + unreadCount;

  if (isLoading) {
    return (
      <div class="p-8 text-center text-muted-foreground animate-pulse">
        Loading settings...
      </div>
    );
  }

  if (!prefs) {
    return (
      <div class="p-8 text-center text-red-500">
        Failed to load notification settings.
      </div>
    );
  }

  return (
    <div class="flex flex-col md:flex-row gap-8 min-h-[600px] relative">
      {/* Sidebar Navigation */}
      <div class="w-full md:w-64 shrink-0 flex flex-col gap-2 relative z-10">
        <h3 class="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/50 mb-2 pl-2">
          Notifications
        </h3>

        <NavButton
          active={activeTab === "preferences"}
          onClick={() => setActiveTab("preferences")}
          icon="⚙️"
          label="Channels & Preferences"
        />
        <NavButton
          active={activeTab === "reminders"}
          onClick={() => setActiveTab("reminders")}
          icon="⏰"
          label="Reminder Defaults"
        />
        <NavButton
          active={activeTab === "hub"}
          onClick={() => setActiveTab("hub")}
          icon="⚡"
          label="Action Hub"
          badge={hubBadge > 0 ? hubBadge : undefined}
        />
      </div>

      {/* Main Content Area */}
      <div class="flex-1 min-w-0 relative z-10">
        <div class="bg-background/40 backdrop-blur-3xl border border-border/20 rounded-[2rem] p-6 md:p-10 shadow-2xl relative overflow-hidden h-full">
          {/* Ambient glow */}
          <div class="absolute -top-40 -right-40 w-96 h-96 bg-primary/10 blur-[100px] rounded-full pointer-events-none" />

          <form onSubmit={handleSave} class="h-full flex flex-col">
            {/* ── PREFERENCES TAB ── */}
            {activeTab === "preferences" && (
              <div class="space-y-8 flex-1 animate-in fade-in slide-in-from-right-4 duration-300">
                <TabHeader
                  title="Notification Channels"
                  subtitle="Control how you receive updates and alerts."
                />

                <div class="grid gap-4 md:grid-cols-2">
                  <ToggleCard
                    label="Email Notifications"
                    description="Standard updates and alerts via Resend"
                    checked={prefs.email_enabled}
                    onChange={(v) => setPrefs({ ...prefs, email_enabled: v })}
                  />
                  <ToggleCard
                    label="In-App Notifications"
                    description="Bell icon alerts on the platform"
                    checked={prefs.in_app_enabled}
                    onChange={(v) => setPrefs({ ...prefs, in_app_enabled: v })}
                  />
                  <ToggleCard
                    label="SMS Notifications"
                    description="Critical updates via Africa's Talking"
                    checked={prefs.sms_enabled}
                    onChange={(v) => setPrefs({ ...prefs, sms_enabled: v })}
                  />
                  <div class="flex flex-col gap-2">
                    <ToggleCard
                      label="WhatsApp Notifications"
                      description="Updates via WhatsApp Business API"
                      checked={prefs.whatsapp_enabled}
                      onChange={(v) =>
                        setPrefs({ ...prefs, whatsapp_enabled: v })}
                    />
                    {prefs.whatsapp_enabled && (
                      <div class="pl-4 pt-2 border-l-2 border-primary/30 ml-4 animate-in fade-in duration-300">
                        <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                          WhatsApp Number
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. +254700000000"
                          value={prefs.whatsapp_number || ""}
                          onInput={(e) =>
                            setPrefs({
                              ...prefs,
                              whatsapp_number:
                                (e.target as HTMLInputElement).value,
                            })}
                          class="w-full bg-background/50 border border-border/20 rounded-xl px-4 py-2 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div class="border-t border-border/10 pt-8">
                  <h3 class="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-6">
                    Quiet Hours
                  </h3>
                  <div class="grid gap-6 md:grid-cols-3">
                    <div>
                      <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">
                        Start Time
                      </label>
                      <input
                        type="time"
                        value={prefs.quiet_hours_start}
                        onInput={(e) =>
                          setPrefs({
                            ...prefs,
                            quiet_hours_start:
                              (e.target as HTMLInputElement).value,
                          })}
                        class="w-full bg-background/50 border border-border/20 rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors font-mono"
                      />
                    </div>
                    <div>
                      <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">
                        End Time
                      </label>
                      <input
                        type="time"
                        value={prefs.quiet_hours_end}
                        onInput={(e) =>
                          setPrefs({
                            ...prefs,
                            quiet_hours_end:
                              (e.target as HTMLInputElement).value,
                          })}
                        class="w-full bg-background/50 border border-border/20 rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors font-mono"
                      />
                    </div>
                    <div>
                      <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">
                        Timezone
                      </label>
                      <select
                        value={prefs.timezone}
                        onChange={(e) =>
                          setPrefs({
                            ...prefs,
                            timezone: (e.target as HTMLSelectElement).value,
                          })}
                        class="w-full bg-background/50 border border-border/20 rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors"
                      >
                        <option value="Africa/Nairobi">EAT (Nairobi)</option>
                        <option value="UTC">UTC</option>
                        <option value="Europe/London">GMT (London)</option>
                        <option value="America/New_York">EST (New York)</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── REMINDER DEFAULTS TAB ── */}
            {activeTab === "reminders" && (
              <div class="space-y-8 flex-1 animate-in fade-in slide-in-from-right-4 duration-300">
                <TabHeader
                  title="Reminder Defaults"
                  subtitle="Set how early you want to receive obligation alerts globally."
                />

                <div class="grid gap-6 md:grid-cols-2">
                  <div>
                    <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">
                      Default Alert Lead Time
                    </label>
                    <select
                      value={prefs.reminder_days_before}
                      onChange={(e) =>
                        setPrefs({
                          ...prefs,
                          reminder_days_before: Number(
                            (e.target as HTMLSelectElement).value,
                          ),
                        })}
                      class="w-full bg-background/50 border border-border/20 rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors"
                    >
                      <option value="3">3 Days Before</option>
                      <option value="7">7 Days Before</option>
                      <option value="14">14 Days Before</option>
                      <option value="30">30 Days Before</option>
                    </select>
                    <p class="text-xs text-muted-foreground mt-2">
                      Applied automatically to all new obligations. Override
                      per-obligation inside a MOU.
                    </p>
                  </div>

                  <div class="pt-4">
                    <ToggleCard
                      label="Auto-Sync to Calendar"
                      description="Create ICS events for obligation deadlines"
                      checked={prefs.calendar_sync}
                      onChange={(v) => setPrefs({ ...prefs, calendar_sync: v })}
                    />
                  </div>
                </div>

                <div class="border-t border-border/10 pt-6">
                  <p class="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-3">
                    How reminders cascade
                  </p>
                  <div class="grid gap-3 md:grid-cols-3">
                    {[
                      {
                        step: "1",
                        title: "Obligation Created",
                        desc: "In a MOU, an obligation with a due date is set.",
                      },
                      {
                        step: "2",
                        title: "Reminder Auto-Scheduled",
                        desc:
                          `System schedules an alert ${prefs.reminder_days_before} days before the deadline.`,
                      },
                      {
                        step: "3",
                        title: "Alert Dispatched",
                        desc:
                          "Delivered via your enabled channels (Email, SMS, WhatsApp, In-App).",
                      },
                    ].map((s) => (
                      <div
                        key={s.step}
                        class="flex gap-4 p-4 rounded-2xl border border-border/15 bg-background/30"
                      >
                        <span class="w-7 h-7 rounded-full bg-primary/15 border border-primary/20 text-primary text-xs font-black flex items-center justify-center shrink-0">
                          {s.step}
                        </span>
                        <div>
                          <p class="font-bold text-sm text-foreground">
                            {s.title}
                          </p>
                          <p class="text-xs text-muted-foreground mt-1">
                            {s.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Save button for prefs/reminders */}
            {(activeTab === "preferences" || activeTab === "reminders") && (
              <div class="mt-8 pt-6 border-t border-border/10 flex items-center justify-end gap-4 shrink-0">
                {saveSuccess && (
                  <span class="text-emerald-500 text-sm font-bold animate-in fade-in">
                    ✓ Saved successfully
                  </span>
                )}
                <button
                  type="submit"
                  disabled={isSaving}
                  class="bg-foreground text-background px-6 py-2.5 rounded-xl text-sm font-bold hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {isSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            )}

            {/* ── ACTION HUB TAB ── */}
            {activeTab === "hub" && (
              <div class="flex-1 flex flex-col h-full animate-in fade-in slide-in-from-right-4 duration-300 overflow-hidden">
                <div class="border-b border-border/10 pb-4 mb-6 shrink-0 flex items-center justify-between">
                  <div>
                    <h2 class="text-2xl font-serif font-bold text-foreground">
                      Action Hub
                    </h2>
                    <p class="text-sm text-muted-foreground mt-1">
                      Upcoming alerts and recent activity — all in one place.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={loadHub}
                    class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5 border border-border/20 rounded-lg"
                  >
                    ↻ Refresh
                  </button>
                </div>

                {hubLoading
                  ? (
                    <div class="flex-1 flex items-center justify-center text-muted-foreground/50 text-sm animate-pulse">
                      Loading your activity...
                    </div>
                  )
                  : (
                    <div class="flex-1 overflow-y-auto pr-1 space-y-8 pb-6">
                      {/* ── URGENT SECTION ── */}
                      <section>
                        <div class="flex items-center justify-between mb-4">
                          <div class="flex items-center gap-2">
                            <span class="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                            <h3 class="text-[11px] font-black uppercase tracking-[0.2em] text-amber-400">
                              Upcoming & Overdue
                            </h3>
                            {urgent.length > 0 && (
                              <span class="text-[10px] text-muted-foreground/50">
                                ({urgent.length})
                              </span>
                            )}
                          </div>
                          <a
                            href="/mou?source=hub"
                            class="text-[10px] font-bold uppercase tracking-wider text-primary hover:text-primary/70 transition-colors"
                          >
                            + Add from MOU →
                          </a>
                        </div>

                        {urgent.length === 0
                          ? (
                            <div class="py-8 text-center border border-dashed border-border/20 rounded-2xl text-muted-foreground/40 text-sm">
                              🎉 No overdue or imminent reminders this week.
                            </div>
                          )
                          : (
                            <div class="space-y-2">
                              {urgent.map((r) => {
                                const isOverdue =
                                  new Date(r.scheduled_for) < now;
                                return (
                                  <div
                                    key={r.reminder_id}
                                    class={`flex items-start justify-between gap-4 p-4 rounded-2xl border transition-all ${
                                      isOverdue
                                        ? "border-rose-500/25 bg-rose-500/5"
                                        : "border-amber-500/20 bg-amber-500/5"
                                    }`}
                                  >
                                    <div class="flex gap-3 flex-1 min-w-0">
                                      <span class="text-lg shrink-0">
                                        {CHANNEL_ICON[r.reminder_type] || "🔔"}
                                      </span>
                                      <div class="min-w-0">
                                        <div class="flex items-center gap-2 flex-wrap">
                                          <span class="font-bold text-sm text-foreground truncate">
                                            {r.obligation_title}
                                          </span>
                                          {isOverdue
                                            ? (
                                              <span class="text-[9px] font-black px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 uppercase tracking-widest">
                                                Overdue
                                              </span>
                                            )
                                            : (
                                              <span class="text-[9px] font-black px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase tracking-widest">
                                                This Week
                                              </span>
                                            )}
                                          {r.status === "Failed" && (
                                            <span class="text-[9px] font-black px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 uppercase tracking-widest">
                                              Failed
                                            </span>
                                          )}
                                        </div>
                                        <a
                                          href={`/mou/${r.mou_id}`}
                                          class="text-[11px] text-primary hover:underline font-medium"
                                        >
                                          📁 {r.mou_title}
                                        </a>
                                        <p class="text-[10px] font-mono text-muted-foreground/50 mt-1">
                                          {new Date(r.scheduled_for)
                                            .toLocaleString("en-KE", {
                                              dateStyle: "medium",
                                              timeStyle: "short",
                                            })}
                                        </p>
                                      </div>
                                    </div>
                                    <div class="flex gap-1.5 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleReminderAction(
                                            r.reminder_id,
                                            "snooze",
                                            3,
                                          )}
                                        class="text-[10px] font-bold uppercase text-amber-400 hover:text-amber-300 px-2.5 py-1 bg-amber-500/10 border border-amber-500/20 rounded-lg transition-colors"
                                      >
                                        +3d
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleReminderAction(
                                            r.reminder_id,
                                            "cancel",
                                          )}
                                        class="text-[10px] font-bold uppercase text-rose-400 hover:text-rose-300 px-2.5 py-1 bg-rose-500/10 border border-rose-500/20 rounded-lg transition-colors"
                                      >
                                        ✕
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                      </section>

                      {/* Divider */}
                      <div class="relative">
                        <div class="absolute inset-0 flex items-center">
                          <div class="w-full border-t border-border/15" />
                        </div>
                        <div class="relative flex justify-center">
                          <span class="px-3 bg-background/80 text-[10px] text-muted-foreground/40 font-bold uppercase tracking-widest">
                            Recent Activity
                          </span>
                        </div>
                      </div>

                      {/* ── ACTIVITY FEED SECTION ── */}
                      <section>
                        <div class="flex items-center justify-between mb-4">
                          <div class="flex items-center gap-2">
                            <span
                              class={`w-2 h-2 rounded-full ${
                                unreadCount > 0
                                  ? "bg-primary animate-pulse"
                                  : "bg-muted-foreground/30"
                              }`}
                            />
                            <h3 class="text-[11px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                              Inbox
                            </h3>
                            {unreadCount > 0 && (
                              <span class="text-[10px] font-black bg-primary/15 text-primary border border-primary/20 rounded-full px-2 py-0.5">
                                {unreadCount} unread
                              </span>
                            )}
                          </div>
                          {unreadCount > 0 && (
                            <button
                              type="button"
                              onClick={markAllRead}
                              class="text-[10px] font-bold uppercase tracking-wider text-primary hover:text-primary/70 transition-colors"
                            >
                              Mark all read
                            </button>
                          )}
                        </div>

                        {history.length === 0
                          ? (
                            <div class="py-8 text-center border border-dashed border-border/20 rounded-2xl text-muted-foreground/40 text-sm">
                              Your inbox is clear! 🎉
                            </div>
                          )
                          : (
                            <div class="space-y-2">
                              {history.map((h) => (
                                <div
                                  key={h.notification_id}
                                  class={`flex items-start gap-4 p-4 rounded-2xl border transition-all ${
                                    h.is_read
                                      ? "opacity-50 border-border/10 bg-background/20"
                                      : (NOTIFICATION_TYPE_STYLE[h.type] ||
                                        NOTIFICATION_TYPE_STYLE.info)
                                  }`}
                                >
                                  <div class="mt-1.5 shrink-0">
                                    {!h.is_read && (
                                      <span
                                        class={`w-2 h-2 rounded-full block ${
                                          NOTIFICATION_DOT[h.type] ||
                                          "bg-primary"
                                        }`}
                                      />
                                    )}
                                    {h.is_read && (
                                      <span class="w-2 h-2 block" />
                                    )}
                                  </div>
                                  <div class="flex-1 min-w-0">
                                    <p class="font-bold text-sm text-foreground">
                                      {h.title}
                                    </p>
                                    <p class="text-xs text-muted-foreground leading-relaxed mt-1">
                                      {h.body}
                                    </p>
                                    <p class="text-[10px] font-mono text-muted-foreground/40 mt-2">
                                      {new Date(h.created_at).toLocaleString()}
                                    </p>
                                  </div>
                                  {!h.is_read && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        markRead(h.notification_id)}
                                      class="text-[10px] font-bold uppercase tracking-wider text-primary hover:text-primary/70 transition-colors shrink-0 px-2 py-1 bg-primary/10 rounded-lg"
                                    >
                                      Mark Read
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                      </section>
                    </div>
                  )}
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

function NavButton(
  { active, onClick, icon, label, badge }: {
    active: boolean;
    onClick: () => void;
    icon: string;
    label: string;
    badge?: number;
  },
) {
  return (
    <button
      type="button"
      onClick={onClick}
      class={`flex items-center gap-3 w-full p-4 rounded-2xl text-sm font-bold tracking-wide transition-all ${
        active
          ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20 translate-x-2"
          : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
      }`}
    >
      <span>{icon}</span>
      <span class="flex-1 text-left">{label}</span>
      {badge !== undefined && (
        <span
          class={`text-[10px] font-black rounded-full px-2 py-0.5 border ${
            active
              ? "bg-white/20 text-white border-white/20"
              : "bg-amber-500/20 text-amber-400 border-amber-500/30"
          }`}
        >
          {badge}
        </span>
      )}
    </button>
  );
}

function TabHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div class="border-b border-border/10 pb-6 mb-2">
      <h2 class="text-2xl font-serif font-bold text-foreground">{title}</h2>
      <p class="text-sm text-muted-foreground mt-2">{subtitle}</p>
    </div>
  );
}

function ToggleCard(
  { label, description, checked, onChange }: {
    label: string;
    description: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
  },
) {
  return (
    <label class="flex items-start gap-4 p-5 rounded-2xl border border-border/20 bg-background/40 hover:bg-background/60 hover:border-primary/40 cursor-pointer transition-colors">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange((e.target as HTMLInputElement).checked)}
        class="mt-1 w-5 h-5 accent-primary shrink-0 cursor-pointer"
      />
      <div>
        <p class="font-bold text-sm text-foreground">{label}</p>
        <p class="text-xs text-muted-foreground mt-1">{description}</p>
      </div>
    </label>
  );
}
