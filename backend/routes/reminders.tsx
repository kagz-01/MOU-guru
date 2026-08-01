import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../islands/AppLayout.tsx";
import { queryObject } from "../../database/connection.ts";
import RemindersManager from "../islands/RemindersManager.tsx";

type ReminderRow = {
  reminder_id: string;
  obligation_id: string;
  mou_id: string;
  recipient_contact_id: string;
  reminder_type: string;
  scheduled_for: string;
  status: string;
  message_body: string | null;
  created_at: string;
  obligation_title: string;
  mou_title: string;
};

type RemindersPageData = {
  reminders: ReminderRow[];
  activeMouId?: string;
};

export const handler: Handlers<RemindersPageData> = {
  async GET(req, ctx) {
    // @ts-ignore: Fresh state
    const user = ctx.state.user as { tenant_id: string } | undefined;
    if (!user || !user.tenant_id) {
      return new Response("", {
        status: 303,
        headers: { Location: "/login" },
      });
    }

    const url = new URL(req.url);
    const activeMouId = url.searchParams.get("mou_id") || undefined;

    // Load all scheduled and recent reminders for the tenant
    const remindersRes = await queryObject<ReminderRow>(
      `SELECT r.reminder_id, r.obligation_id, r.mou_id, r.recipient_contact_id,
              r.reminder_type, r.scheduled_for::text, r.status, r.message_body, r.created_at::text,
              o.title as obligation_title, m.title as mou_title
       FROM reminders r
       JOIN obligations o ON r.obligation_id = o.obligation_id
       JOIN mous m ON r.mou_id = m.mou_id
       WHERE m.tenant_id = $1
       ORDER BY r.scheduled_for ASC`,
      [user.tenant_id],
    );

    return ctx.render({
      reminders: remindersRes.rows || [],
      activeMouId,
    });
  },
};

const CHANNEL_LABELS: Record<string, string> = {
  in_app: "🔔 In-App",
  email: "📧 Email",
  sms: "💬 SMS",
};

const STATUS_BADGES: Record<string, string> = {
  Scheduled: "bg-primary/10 text-primary border-primary/20",
  Sent: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  Failed: "bg-rose-500/10 text-rose-400 border-rose-500/20",
  Cancelled: "bg-foreground/5 text-muted-foreground border-border/10 line-through",
};

export default function RemindersPage({ data, state }: PageProps<RemindersPageData>) {
  const user = state.user as { name: string; role: string } | undefined;
  const { reminders } = data;

  const scheduled = reminders.filter((r) => r.status === "Scheduled");
  const sent = reminders.filter((r) => r.status === "Sent");
  const failed = reminders.filter((r) => r.status === "Failed");

  return (
    <AppLayout user={user} active="reminders">
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8 relative">
        <div class="fixed top-0 right-1/3 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[130px] pointer-events-none" />
        <div class="fixed bottom-0 left-1/4 w-[400px] h-[400px] bg-accent/5 rounded-full blur-[110px] pointer-events-none" />

        <div class="relative z-10 max-w-6xl mx-auto space-y-10 pb-20">
          <header class="flex flex-col md:flex-row md:items-center md:justify-between gap-6 border-b border-border/30 pb-8">
            <div>
              <p class="text-sm uppercase tracking-[0.35em] text-primary font-bold mb-3">
                Autonomous Alerts
              </p>
              <h1 class="text-3xl sm:text-4xl font-serif font-black tracking-tight text-foreground">
                Reminders & Obligations
              </h1>
              <p class="text-muted-foreground text-base max-w-2xl mt-3 leading-relaxed">
                Track scheduled email/in-app notifications, review milestone alerts, and ensure
                no contract terms slip through the cracks.
              </p>
            </div>
            <a
              href="/mou"
              class="btn-outline rounded-full px-6 py-3.5 text-xs font-bold uppercase tracking-widest text-center shrink-0 hover:bg-foreground/5"
            >
              Set from Agreements
            </a>
          </header>

          {/* Counts */}
          <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Total Reminders", count: reminders.length, color: "text-foreground" },
              { label: "Scheduled", count: scheduled.length, color: "text-primary" },
              { label: "Delivered", count: sent.length, color: "text-emerald-500" },
              { label: "Failed/Missed", count: failed.length, color: "text-rose-500" },
            ].map((stat) => (
              <div key={stat.label} class="glass-card p-5">
                <p class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2 truncate">
                  {stat.label}
                </p>
                <p class={`text-4xl font-serif font-black ${stat.color}`}>
                  {stat.count}
                </p>
              </div>
            ))}
          </div>

          {/* List section */}
          <div class="glass-card p-8">
            <h2 class="text-xl font-serif font-black mb-6">Upcoming & Recent Queue</h2>
            
            {reminders.length === 0 ? (
              <div class="py-20 flex flex-col items-center justify-center border border-dashed border-border/40 rounded-[2rem] bg-background/20 backdrop-blur-md">
                <div class="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center text-2xl mb-4 border border-primary/20">
                  🔔
                </div>
                <h3 class="text-lg font-bold mb-2">No active reminders</h3>
                <p class="text-muted-foreground text-sm text-center max-w-md">
                  We'll start tracking milestones once agreements are active and alerts are configured.
                </p>
                <a
                  href="/mou"
                  class="mt-6 px-6 py-2.5 rounded-full bg-primary/15 text-primary hover:bg-primary/25 transition-colors font-bold uppercase tracking-wider text-xs"
                >
                  Browse Agreements
                </a>
              </div>
            ) : (
              <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse">
                  <thead>
                    <tr class="border-b border-border/30 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      <th class="pb-3 pr-4">Obligation / Agreement</th>
                      <th class="pb-3 px-4">Channel</th>
                      <th class="pb-3 px-4">Scheduled For</th>
                      <th class="pb-3 px-4">Status</th>
                      <th class="pb-3 pl-4">Custom message</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-border/10">
                    {reminders.map((r) => (
                      <tr key={r.reminder_id} class="hover:bg-white/[0.01] transition-colors group">
                        <td class="py-4 pr-4">
                          <p class="font-semibold text-foreground text-sm">{r.obligation_title}</p>
                          <a href={`/mou/${r.mou_id}`} class="text-xs text-primary font-medium hover:underline mt-1 block">
                            📁 {r.mou_title}
                          </a>
                        </td>
                        <td class="py-4 px-4 text-xs font-mono text-muted-foreground">
                          {CHANNEL_LABELS[r.reminder_type] || r.reminder_type}
                        </td>
                        <td class="py-4 px-4 text-xs font-mono text-muted-foreground">
                          {new Date(r.scheduled_for).toLocaleString("en-KE", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </td>
                        <td class="py-4 px-4">
                          <span class={`text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full border ${STATUS_BADGES[r.status] || ""}`}>
                            {r.status}
                          </span>
                        </td>
                        <td class="py-4 pl-4 text-xs text-muted-foreground max-w-xs truncate" title={r.message_body || ""}>
                          {r.message_body || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
