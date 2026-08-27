import { useEffect, useState } from "preact/hooks";
import { Calendar, ClipboardList, Clock } from "lucide-preact";

interface Obligation {
  obligation_id: string;
  title: string;
  due_date: string;
  status: string;
}

interface Reminder {
  reminder_id: string;
  obligation_id: string;
  obligation_title: string;
  reminder_type: string;
  scheduled_for: string;
  status: string;
  message_body: string | null;
  created_at: string;
}

interface RemindersManagerProps {
  mouId: string;
  isOpen: boolean;
  onClose: () => void;
}

const REMINDER_TYPE_LABELS: Record<string, string> = {
  in_app: "🔔 In-App Alert",
  email: "📧 Email",
  sms: "💬 SMS",
};

const STATUS_STYLES: Record<string, string> = {
  Scheduled: "bg-primary/10 text-primary border-primary/20",
  Sent: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  Failed: "bg-red-500/10 text-red-400 border-red-500/20",
  Cancelled:
    "bg-foreground/5 text-muted-foreground border-border/10 line-through",
};

type TabId = "set" | "existing" | "calendar";

export default function RemindersManager(
  { mouId, isOpen, onClose }: RemindersManagerProps,
) {
  const [activeTab, setActiveTab] = useState<TabId>("set");
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form state
  const [selectedObligation, setSelectedObligation] = useState("");
  const [reminderType, setReminderType] = useState<"in_app" | "email" | "sms">(
    "in_app",
  );
  const [scheduledFor, setScheduledFor] = useState("");
  const [messageBody, setMessageBody] = useState("");

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen, mouId]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/reminders?mou_id=${mouId}`);
      if (res.ok) {
        const data = await res.json();
        setObligations(data.obligations || []);
        setReminders(data.reminders || []);
        if (data.obligations?.length > 0) {
          setSelectedObligation(data.obligations[0].obligation_id);
          // Auto-fill scheduled_for: 7 days before the first due date
          const firstDue = new Date(data.obligations[0].due_date);
          firstDue.setDate(firstDue.getDate() - 7);
          setScheduledFor(firstDue.toISOString().slice(0, 16));
        }
      }
    } catch {
      setError("Could not load reminder data.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateReminder = async (e: Event) => {
    e.preventDefault();
    if (!selectedObligation || !scheduledFor) {
      setError("Please select an obligation and a scheduled time.");
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mou_id: mouId,
          obligation_id: selectedObligation,
          reminder_type: reminderType,
          scheduled_for: new Date(scheduledFor).toISOString(),
          message_body: messageBody || null,
        }),
      });
      if (res.ok) {
        setSuccessMsg("Reminder set successfully!");
        setTimeout(() => setSuccessMsg(null), 3000);
        await loadData();
        setActiveTab("existing");
      } else {
        setError(await res.text());
      }
    } catch {
      setError("An unexpected error occurred.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelReminder = async (reminderId: string) => {
    try {
      await fetch(`/api/reminders?reminder_id=${reminderId}`, {
        method: "DELETE",
      });
      setReminders(
        reminders.map((r) =>
          r.reminder_id === reminderId ? { ...r, status: "Cancelled" } : r
        ),
      );
    } catch {
      console.error("Failed to cancel reminder");
    }
  };

  if (!isOpen) return null;

  const TABS: { id: TabId; label: string; icon: any }[] = [
    { id: "set", label: "Set Reminder", icon: <Clock class="w-4 h-4" /> },
    {
      id: "existing",
      label: `Active (${
        reminders.filter((r) => r.status === "Scheduled").length
      })`,
      icon: <ClipboardList class="w-4 h-4" />,
    },
    { id: "calendar", label: "Export", icon: <Calendar class="w-4 h-4" /> },
  ];

  return (
    <div
      class="fixed inset-0 bg-foreground/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div class="bg-background border border-border/10 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div class="flex items-center justify-between p-6 border-b border-border/10 bg-foreground/20 shrink-0">
          <div>
            <h2 class="text-xl font-serif font-bold text-foreground flex items-center gap-2">
              <Calendar class="w-5 h-5 text-primary" /> Reminders & Scheduling
            </h2>
            <p class="text-xs text-muted-foreground mt-1">
              Set alerts, track obligations, export to your calendar.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            class="text-muted-foreground hover:text-foreground text-xl transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div class="flex border-b border-border/10 shrink-0">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              class={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                activeTab === tab.id
                  ? "border-b-2 border-primary text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div class="flex-1 overflow-y-auto p-6">
          {isLoading
            ? (
              <div class="flex items-center justify-center h-40 text-muted-foreground text-sm">
                Loading...
              </div>
            )
            : (
              <>
                {/* --- SET REMINDER TAB --- */}
                {activeTab === "set" && (
                  <form onSubmit={handleCreateReminder} class="space-y-5">
                    {error && (
                      <div class="bg-red-500/10 border border-red-500/30 text-red-400 text-sm p-3 rounded-lg">
                        {error}
                      </div>
                    )}
                    {successMsg && (
                      <div class="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm p-3 rounded-lg">
                        {successMsg}
                      </div>
                    )}

                    <div>
                      <label class="block text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">
                        Obligation / Milestone
                      </label>
                      {obligations.length === 0
                        ? (
                          <p class="text-sm text-muted-foreground italic">
                            No pending obligations found for this MOU.
                          </p>
                        )
                        : (
                          <select
                            value={selectedObligation}
                            onChange={(e) => {
                              const ob = obligations.find((o) =>
                                o.obligation_id ===
                                  (e.target as HTMLSelectElement).value
                              );
                              setSelectedObligation(
                                (e.target as HTMLSelectElement).value,
                              );
                              if (ob) {
                                const d = new Date(ob.due_date);
                                d.setDate(d.getDate() - 7);
                                setScheduledFor(d.toISOString().slice(0, 16));
                              }
                            }}
                            class="w-full bg-foreground/40 border border-border/10 rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors"
                          >
                            {obligations.map((ob) => (
                              <option
                                key={ob.obligation_id}
                                value={ob.obligation_id}
                              >
                                {ob.title} — Due{" "}
                                {new Date(ob.due_date).toLocaleDateString(
                                  "en-KE",
                                )} [{ob.status}]
                              </option>
                            ))}
                          </select>
                        )}
                    </div>

                    <div>
                      <label class="block text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">
                        Reminder Channel
                      </label>
                      <div class="grid grid-cols-3 gap-3">
                        {(["in_app", "email", "sms"] as const).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() =>
                              setReminderType(t)}
                            class={`p-3 rounded-xl border text-sm font-semibold text-center transition-all ${
                              reminderType === t
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border/10 bg-background/5 text-muted-foreground hover:border-border/20"
                            }`}
                          >
                            {REMINDER_TYPE_LABELS[t]}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label class="block text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">
                        Remind Me At
                      </label>
                      <input
                        type="datetime-local"
                        value={scheduledFor}
                        onInput={(e) =>
                          setScheduledFor((e.target as HTMLInputElement).value)}
                        class="w-full bg-foreground/40 border border-border/10 rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors"
                      />
                    </div>

                    <div>
                      <label class="block text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">
                        Custom Message{" "}
                        <span class="normal-case font-normal">(optional)</span>
                      </label>
                      <textarea
                        value={messageBody}
                        onInput={(e) =>
                          setMessageBody(
                            (e.target as HTMLTextAreaElement).value,
                          )}
                        placeholder="e.g., Final payment of KES 500,000 is due in one week."
                        rows={3}
                        class="w-full bg-foreground/40 border border-border/10 rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSaving || obligations.length === 0}
                      class="w-full py-3 px-6 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm rounded-xl transition-all shadow-lg shadow-primary/20 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSaving ? "Scheduling..." : "Schedule Reminder"}
                    </button>
                  </form>
                )}

                {/* --- EXISTING REMINDERS TAB --- */}
                {activeTab === "existing" && (
                  <div class="space-y-3">
                    {reminders.length === 0
                      ? (
                        <div class="text-center py-12 text-muted-foreground text-sm italic">
                          No reminders scheduled yet. Set one in the first tab.
                        </div>
                      )
                      : (
                        reminders.map((r) => (
                          <div
                            key={r.reminder_id}
                            class="flex items-start justify-between gap-4 p-4 rounded-xl border border-border/10 bg-background/5 hover:bg-background/[0.07] transition-colors"
                          >
                            <div class="flex-1 min-w-0">
                              <div class="flex items-center gap-2 mb-1">
                                <span
                                  class={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border ${
                                    STATUS_STYLES[r.status] ||
                                    STATUS_STYLES.Scheduled
                                  }`}
                                >
                                  {r.status}
                                </span>
                                <span class="text-[10px] text-muted-foreground font-mono">
                                  {REMINDER_TYPE_LABELS[r.reminder_type]}
                                </span>
                              </div>
                              <p class="text-sm font-semibold text-foreground truncate">
                                {r.obligation_title}
                              </p>
                              {r.message_body && (
                                <p class="text-xs text-muted-foreground mt-1 line-clamp-2">
                                  {r.message_body}
                                </p>
                              )}
                              <p class="text-[10px] text-muted-foreground/60 mt-2 font-mono">
                                ⏰ {new Date(r.scheduled_for).toLocaleString(
                                  "en-KE",
                                  { dateStyle: "medium", timeStyle: "short" },
                                )}
                              </p>
                            </div>
                            {r.status === "Scheduled" && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleCancelReminder(r.reminder_id)}
                                class="text-xs text-muted-foreground hover:text-red-400 transition-colors shrink-0 mt-1"
                                title="Cancel reminder"
                              >
                                ✕
                              </button>
                            )}
                          </div>
                        ))
                      )}
                  </div>
                )}

                {/* --- CALENDAR EXPORT TAB --- */}
                {activeTab === "calendar" && (
                  <div class="space-y-4">
                    <p class="text-sm text-muted-foreground leading-relaxed">
                      Export this MOU's key deadlines directly to your external
                      calendar. The export includes all pending obligations and
                      milestones.
                    </p>

                    <div class="grid gap-3">
                      {/* Google Calendar */}
                      <a
                        href={`/api/reminders/calendar?mou_id=${mouId}&type=gcal`}
                        target="_blank"
                        rel="noopener noreferrer"
                        class="flex items-center gap-4 p-5 rounded-xl border border-border/10 bg-background/5 hover:bg-background/10 transition-all group cursor-pointer"
                      >
                        <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-foreground/80 to-foreground/60 flex items-center justify-center text-2xl shrink-0">
                          📆
                        </div>
                        <div>
                          <h4 class="font-bold text-foreground group-hover:text-primary transition-colors">
                            Add to Google Calendar
                          </h4>
                          <p class="text-xs text-muted-foreground mt-0.5">
                            Opens Google Calendar in a new tab with the MOU
                            deadline pre-filled.
                          </p>
                        </div>
                        <span class="ml-auto text-muted-foreground group-hover:text-primary transition-colors">
                          →
                        </span>
                      </a>

                      {/* ICS Download */}
                      <a
                        href={`/api/reminders/calendar?mou_id=${mouId}&type=ics`}
                        class="flex items-center gap-4 p-5 rounded-xl border border-border/10 bg-background/5 hover:bg-background/10 transition-all group cursor-pointer"
                      >
                        <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-slate-600 to-slate-400 flex items-center justify-center text-2xl shrink-0">
                          📁
                        </div>
                        <div>
                          <h4 class="font-bold text-foreground group-hover:text-primary transition-colors">
                            Download .ICS File
                          </h4>
                          <p class="text-xs text-muted-foreground mt-0.5">
                            Universal format for Apple Calendar, Outlook, and
                            Thunderbird.
                          </p>
                        </div>
                        <span class="ml-auto text-muted-foreground group-hover:text-primary transition-colors">
                          ↓
                        </span>
                      </a>

                      {/* Apple Calendar hint */}
                      <div class="flex items-start gap-3 p-4 rounded-xl border border-amber-500/20 bg-amber-500/5">
                        <span class="text-amber-400 text-lg mt-0.5">💡</span>
                        <p class="text-xs text-amber-400/80">
                          <strong>Tip:</strong>{" "}
                          For Apple Calendar or Outlook, download the .ICS file
                          and double-click it. It will be imported into your
                          default calendar automatically.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
        </div>
      </div>
    </div>
  );
}
