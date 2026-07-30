import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../islands/AppLayout.tsx";
import {
  getPreferences,
  upsertPreferences,
} from "../../../database/models/notification_preference.ts";

interface NotificationsData {
  user: { name: string; role: string } | undefined;
  prefs: {
    email_enabled: boolean;
    sms_enabled: boolean;
    whatsapp_enabled: boolean;
    in_app_enabled: boolean;
    quiet_hours_start: string;
    quiet_hours_end: string;
    timezone: string;
    reminder_days_before: number;
    calendar_sync: boolean;
  };
}

export const handler: Handlers<NotificationsData> = {
  async GET(_req, ctx) {
    const user = ctx.state.user as {
      name: string;
      role: string;
      tenant_id: string;
      id: string;
    } | undefined;
    if (!user) {
      return new Response("", { status: 303, headers: { Location: "/login" } });
    }
    const prefs = await getPreferences(user.id);
    return ctx.render({ user, prefs });
  },

  async POST(req, ctx) {
    const user = ctx.state.user as {
      name: string;
      role: string;
      tenant_id: string;
      id: string;
    } | undefined;
    if (!user) {
      return new Response("", { status: 303, headers: { Location: "/login" } });
    }

    const form = await req.formData();
    await upsertPreferences({
      user_id: user.id,
      email_enabled: form.get("emailEnabled") === "on",
      sms_enabled: form.get("smsEnabled") === "on",
      whatsapp_enabled: form.get("whatsappEnabled") === "on",
      in_app_enabled: form.get("inAppEnabled") === "on",
      quiet_hours_start: form.get("quietHoursStart")?.toString() || "22:00",
      quiet_hours_end: form.get("quietHoursEnd")?.toString() || "07:00",
      timezone: form.get("timezone")?.toString() || "Africa/Nairobi",
      reminder_days_before: Number(form.get("reminderDaysBefore")) || 14,
      calendar_sync: form.get("calendarSync") === "on",
    });

    // Re-fetch and re-render with saved prefs
    const prefs = await getPreferences(user.id);
    return ctx.render({ user, prefs, success: true });
  },
};

export default function NotificationsSettings(
  { data }: PageProps<NotificationsData & { success?: boolean }>,
) {
  const { user, prefs, success } = data;

  return (
    <AppLayout user={user} active="settings-notifications">
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8 relative">
        <div class="fixed top-0 right-1/3 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[130px] pointer-events-none" />
        <div class="fixed bottom-0 left-1/4 w-[400px] h-[400px] bg-accent/5 rounded-full blur-[110px] pointer-events-none" />
        <div class="relative z-10 max-w-6xl mx-auto space-y-10 pb-20">
          <header class="animate-fade-in">
            <div class="relative overflow-hidden p-8 md:p-12 rounded-[2.5rem] bg-background/40 backdrop-blur-2xl border border-border/30 shadow-2xl group">
              <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-50 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
              <div class="relative z-10">
                <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest mb-4">
                  Communication
                </div>
                <h1 class="text-2xl sm:text-xl sm:text-lg sm:text-xl md:text-2xl font-serif font-black tracking-tight mb-3">
                  Notifications
                </h1>
                <p class="text-muted-foreground text-base max-w-2xl leading-relaxed">
                  Control how and when you receive alerts.
                </p>
              </div>
            </div>
          </header>

          {success && (
            <div class="p-4 bg-primary/10 border-2 border-primary/30 rounded-lg">
              <p class="text-primary font-bold uppercase tracking-widest text-sm">
                Preferences saved successfully.
              </p>
            </div>
          )}

          <form method="POST" class="space-y-10">
            {/* Channel Toggles */}
            <section class="p-8 md:p-12 rounded-[2rem] glass-card border border-border/40 shadow-2xl relative overflow-hidden bg-background/50 backdrop-blur-xl">
              <h2 class="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground pb-4 border-b border-border/20 mb-6">
                Notification Channels
              </h2>
              <div class="grid gap-6 md:grid-cols-2">
                <ToggleCard
                  name="emailEnabled"
                  label="Email Notifications"
                  description="Receive agreement alerts and reminders via email (Resend)"
                  defaultChecked={prefs.email_enabled}
                />
                <ToggleCard
                  name="smsEnabled"
                  label="SMS Notifications"
                  description="Get critical alerts via SMS (Africa's Talking)"
                  defaultChecked={prefs.sms_enabled}
                />
                <ToggleCard
                  name="whatsappEnabled"
                  label="WhatsApp Notifications"
                  description="Receive updates via WhatsApp Business API"
                  defaultChecked={prefs.whatsapp_enabled}
                />
                <ToggleCard
                  name="inAppEnabled"
                  label="In-App Notifications"
                  description="Bell icon alerts within the platform"
                  defaultChecked={prefs.in_app_enabled}
                />
              </div>
            </section>

            {/* Quiet Hours */}
            <section class="p-8 md:p-12 rounded-[2rem] glass-card border border-border/40 shadow-2xl relative overflow-hidden bg-background/50 backdrop-blur-xl">
              <h2 class="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground pb-4 border-b border-border/20 mb-6">
                Quiet Hours
              </h2>
              <p class="text-sm text-muted-foreground mb-6">
                Suppress non-critical notifications during these hours.
              </p>
              <div class="grid gap-6 md:grid-cols-3">
                <div>
                  <label class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2">
                    Start Time
                  </label>
                  <input
                    type="time"
                    name="quietHoursStart"
                    value={prefs.quiet_hours_start}
                    class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm text-sm font-mono appearance-none"
                  />
                </div>
                <div>
                  <label class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2">
                    End Time
                  </label>
                  <input
                    type="time"
                    name="quietHoursEnd"
                    value={prefs.quiet_hours_end}
                    class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm text-sm font-mono appearance-none"
                  />
                </div>
                <div>
                  <label class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2">
                    Timezone
                  </label>
                  <select
                    name="timezone"
                    class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm text-sm appearance-none"
                  >
                    <option
                      value="Africa/Nairobi"
                      selected={prefs.timezone === "Africa/Nairobi"}
                    >
                      East Africa Time (EAT)
                    </option>
                    <option value="UTC" selected={prefs.timezone === "UTC"}>
                      UTC
                    </option>
                    <option
                      value="Europe/London"
                      selected={prefs.timezone === "Europe/London"}
                    >
                      GMT
                    </option>
                    <option
                      value="America/New_York"
                      selected={prefs.timezone === "America/New_York"}
                    >
                      EST
                    </option>
                  </select>
                </div>
              </div>
            </section>

            {/* Reminder Defaults */}
            <section class="p-8 md:p-12 rounded-[2rem] glass-card border border-border/40 shadow-2xl relative overflow-hidden bg-background/50 backdrop-blur-xl">
              <h2 class="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground pb-4 border-b border-border/20 mb-6">
                Reminder Defaults
              </h2>
              <div class="grid gap-6 md:grid-cols-2">
                <div>
                  <label class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2">
                    Days Before Obligation Due
                  </label>
                  <select
                    name="reminderDaysBefore"
                    class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm text-sm appearance-none"
                  >
                    <option
                      value="7"
                      selected={prefs.reminder_days_before === 7}
                    >
                      7 days
                    </option>
                    <option
                      value="14"
                      selected={prefs.reminder_days_before === 14}
                    >
                      14 days
                    </option>
                    <option
                      value="30"
                      selected={prefs.reminder_days_before === 30}
                    >
                      30 days
                    </option>
                  </select>
                </div>
                <ToggleCard
                  name="calendarSync"
                  label="Calendar Sync"
                  description="Auto-add obligation deadlines to Google Calendar (ICS)"
                  defaultChecked={prefs.calendar_sync}
                />
              </div>
            </section>

            <div class="flex gap-4">
              <button
                type="submit"
                class="btn bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-8 py-3 rounded-xl transition-all shadow-lg shadow-primary/20 text-sm disabled:opacity-50"
              >
                Save Preferences
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}

function ToggleCard(
  { name, label, description, defaultChecked }: {
    name: string;
    label: string;
    description: string;
    defaultChecked: boolean;
  },
) {
  return (
    <label class="flex items-start gap-4 p-5 rounded-2xl border border-border/40 bg-background/40 hover:bg-background/60 hover:border-primary/40 cursor-pointer transition-colors backdrop-blur-sm">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        class="mt-1 w-5 h-5 accent-primary shrink-0"
      />
      <div>
        <p class="font-bold text-sm text-foreground">{label}</p>
        <p class="text-xs text-muted-foreground mt-1">{description}</p>
      </div>
    </label>
  );
}
