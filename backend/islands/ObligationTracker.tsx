import { useState } from "preact/hooks";

interface Obligation {
  obligation_id: string;
  mou_id: string;
  title: string;
  description?: string;
  due_date: string;
  status: string;
  assigned_party?: string;
  reminder_count?: number;
}

const STATUS_OPTIONS = [
  "Pending",
  "In Progress",
  "Completed",
  "Overdue",
  "Waived",
];

const STATUS_STYLE: Record<string, string> = {
  "Pending": "bg-amber-500/10 text-amber-400 border-amber-500/20",
  "In Progress": "bg-primary/10 text-primary border-primary/20",
  "Completed": "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  "Overdue": "bg-rose-500/10 text-rose-400 border-rose-500/20",
  "Waived": "bg-muted-foreground/10 text-muted-foreground border-border/20",
};

function daysUntil(date: string) {
  return Math.ceil((new Date(date).getTime() - Date.now()) / 86_400_000);
}

export default function ObligationTracker(
  { initialObligations, mouId }: {
    initialObligations: Obligation[];
    mouId: string;
  },
) {
  const [obligations, setObligations] = useState<Obligation[]>(
    initialObligations,
  );
  const [savingId, setSavingId] = useState<string | null>(null);
  const [reminderSettingId, setReminderSettingId] = useState<string | null>(
    null,
  );
  const [reminderSuccess, setReminderSuccess] = useState<string | null>(null);

  const updateStatus = async (obligation_id: string, newStatus: string) => {
    setSavingId(obligation_id);
    try {
      const res = await fetch(`/api/obligations/${obligation_id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setObligations(
          obligations.map((o) =>
            o.obligation_id === obligation_id ? { ...o, status: newStatus } : o
          ),
        );
      }
    } catch (e) {
      console.error("Failed to update status", e);
    } finally {
      setSavingId(null);
    }
  };

  const setReminder = async (obligation_id: string, days_before: number) => {
    setReminderSettingId(obligation_id);
    try {
      const res = await fetch("/api/obligations/set_reminder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          obligation_id,
          mou_id: mouId,
          reminder_type: "in_app",
          days_before,
        }),
      });
      if (res.ok) {
        setObligations(
          obligations.map((o) =>
            o.obligation_id === obligation_id
              ? { ...o, reminder_count: (o.reminder_count ?? 0) + 1 }
              : o
          ),
        );
        setReminderSuccess(obligation_id);
        setTimeout(() => setReminderSuccess(null), 3000);
      }
    } catch (e) {
      console.error("Failed to set reminder", e);
    } finally {
      setReminderSettingId(null);
    }
  };

  if (obligations.length === 0) {
    return (
      <div class="py-16 text-center border border-dashed border-border/30 rounded-2xl">
        <p class="text-3xl mb-3">📋</p>
        <h4 class="font-bold text-foreground mb-1">No obligations defined</h4>
        <p class="text-sm text-muted-foreground">
          Obligations are added when creating or editing this agreement.
        </p>
      </div>
    );
  }

  const completed = obligations.filter((o) => o.status === "Completed").length;
  const pct = Math.round((completed / obligations.length) * 100);

  return (
    <div class="space-y-4">
      {/* Progress Summary */}
      <div class="flex items-center gap-4 p-4 rounded-2xl bg-background/40 border border-border/20">
        <div class="flex-1">
          <div class="flex justify-between mb-2">
            <span class="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
              Overall Progress
            </span>
            <span class="text-sm font-black text-foreground">{pct}%</span>
          </div>
          <div class="h-2 rounded-full bg-border/30 overflow-hidden">
            <div
              class={`h-full rounded-full transition-all duration-700 ${
                pct === 100
                  ? "bg-emerald-500"
                  : pct >= 50
                  ? "bg-primary"
                  : "bg-amber-400"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
        <div class="text-right shrink-0">
          <p class="text-2xl font-serif font-black text-foreground">
            {completed}
          </p>
          <p class="text-[10px] text-muted-foreground">
            of {obligations.length}
          </p>
        </div>
      </div>

      {/* Obligation Rows */}
      <div class="space-y-3">
        {obligations.map((o) => {
          const days = daysUntil(o.due_date);
          const isOverdue = days < 0 && o.status !== "Completed";
          const isSoon = days >= 0 && days <= 14 && o.status !== "Completed";
          const hasReminder = (o.reminder_count ?? 0) > 0;
          const isSaving = savingId === o.obligation_id;
          const isSettingReminder = reminderSettingId === o.obligation_id;
          const justSet = reminderSuccess === o.obligation_id;

          return (
            <div
              key={o.obligation_id}
              class={`p-5 rounded-2xl border transition-all ${
                isOverdue
                  ? "border-rose-500/25 bg-rose-500/5"
                  : isSoon
                  ? "border-amber-500/20 bg-amber-500/5"
                  : "border-border/20 bg-background/30 hover:border-border/40"
              }`}
            >
              <div class="flex flex-col md:flex-row md:items-center gap-4">
                {/* Left: title & meta */}
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2 flex-wrap mb-1">
                    <h4 class="font-bold text-foreground text-sm truncate">
                      {o.title}
                    </h4>
                    {isOverdue && (
                      <span class="text-[9px] font-black px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 uppercase tracking-widest">
                        Overdue
                      </span>
                    )}
                    {isSoon && !isOverdue && (
                      <span class="text-[9px] font-black px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase tracking-widest">
                        Due soon
                      </span>
                    )}
                  </div>
                  <div class="flex items-center gap-3 flex-wrap">
                    <span
                      class={`text-[10px] font-mono ${
                        isOverdue
                          ? "text-rose-400"
                          : isSoon
                          ? "text-amber-400"
                          : "text-muted-foreground"
                      }`}
                    >
                      Due: {new Date(o.due_date).toLocaleDateString("en-KE", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                      {days >= 0 && ` (${days}d)`}
                    </span>
                    {o.assigned_party && (
                      <span class="text-[10px] text-muted-foreground/60">
                        · {o.assigned_party}
                      </span>
                    )}
                  </div>
                </div>

                {/* Right: status dropdown + reminder */}
                <div class="flex items-center gap-2 shrink-0">
                  {/* Reminder chip/button */}
                  {justSet
                    ? (
                      <span class="text-[10px] font-bold text-emerald-400 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                        ✓ Reminder set
                      </span>
                    )
                    : hasReminder
                    ? (
                      <span class="text-[10px] font-bold text-primary/70 px-2.5 py-1.5 bg-primary/10 border border-primary/20 rounded-lg">
                        🔔 {o.reminder_count}{" "}
                        reminder{(o.reminder_count ?? 0) > 1 ? "s" : ""}
                      </span>
                    )
                    : (
                      <button
                        type="button"
                        disabled={isSettingReminder}
                        onClick={() => setReminder(o.obligation_id, 7)}
                        class="text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20 transition-colors rounded-lg disabled:opacity-50"
                        title="Set a reminder 7 days before due date"
                      >
                        {isSettingReminder ? "Setting..." : "+ Set Reminder"}
                      </button>
                    )}

                  {/* Status dropdown */}
                  <select
                    value={o.status}
                    disabled={isSaving}
                    onChange={(e) =>
                      updateStatus(
                        o.obligation_id,
                        (e.target as HTMLSelectElement).value,
                      )}
                    class={`text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg border transition-all appearance-none cursor-pointer disabled:opacity-50 ${
                      STATUS_STYLE[o.status] ??
                        "bg-border/20 text-muted-foreground border-border/20"
                    }`}
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option
                        key={s}
                        value={s}
                        class="bg-background text-foreground normal-case font-normal tracking-normal text-sm"
                      >
                        {s}
                      </option>
                    ))}
                  </select>

                  {isSaving && (
                    <svg
                      class="w-4 h-4 text-primary animate-spin shrink-0"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        class="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        stroke-width="4"
                      />
                      <path
                        class="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      />
                    </svg>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
