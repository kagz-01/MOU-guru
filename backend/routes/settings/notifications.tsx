import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../components/AppLayout.tsx";

interface NotificationPrefs {
  emailEnabled: boolean;
  smsEnabled: boolean;
  whatsappEnabled: boolean;
  inAppEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  timezone: string;
  reminderDaysBefore: number;
  calendarSync: boolean;
}

interface NotificationsData {
  user: { name: string; role: string } | undefined;
  prefs: NotificationPrefs;
  success?: boolean;
}

const defaultPrefs: NotificationPrefs = {
  emailEnabled: true,
  smsEnabled: true,
  whatsappEnabled: false,
  inAppEnabled: true,
  quietHoursStart: "22:00",
  quietHoursEnd: "07:00",
  timezone: "Africa/Nairobi",
  reminderDaysBefore: 14,
  calendarSync: false,
};

export const handler: Handlers<NotificationsData> = {
  async GET(_req, ctx) {
    const user = ctx.state.user as { name: string; role: string; tenant_id: string } | undefined;
    if (!user) {
      return new Response("", { status: 303, headers: { Location: "/login" } });
    }
    return ctx.render({ user, prefs: defaultPrefs });
  },

  async POST(req, ctx) {
    const user = ctx.state.user as { name: string; role: string; tenant_id: string } | undefined;
    if (!user) {
      return new Response("", { status: 303, headers: { Location: "/login" } });
    }

    const form = await req.formData();
    const prefs: NotificationPrefs = {
      emailEnabled: form.get("emailEnabled") === "on",
      smsEnabled: form.get("smsEnabled") === "on",
      whatsappEnabled: form.get("whatsappEnabled") === "on",
      inAppEnabled: form.get("inAppEnabled") === "on",
      quietHoursStart: form.get("quietHoursStart")?.toString() || "22:00",
      quietHoursEnd: form.get("quietHoursEnd")?.toString() || "07:00",
      timezone: form.get("timezone")?.toString() || "Africa/Nairobi",
      reminderDaysBefore: Number(form.get("reminderDaysBefore")) || 14,
      calendarSync: form.get("calendarSync") === "on",
    };

    return ctx.render({ user, prefs, success: true });
  },
};

export default function NotificationsSettings({ data }: PageProps<NotificationsData>) {
  const { user, prefs, success } = data;

  return (
    <AppLayout user={user} active="settings-notifications">
      <div class="max-w-4xl mx-auto p-6 space-y-12">
        <header class="border-b-4 border-foreground pb-8">
          <h1 class="text-6xl md:text-7xl font-serif font-black tracking-tighter uppercase leading-none">
            Notifications.
          </h1>
          <p class="text-xl md:text-2xl font-bold text-muted-foreground mt-6 uppercase tracking-widest max-w-2xl">
            Control how and when you receive alerts.
          </p>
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
          <section class="border-4 border-foreground bg-background p-8 md:p-10 shadow-[12px_12px_0px_0px_currentColor] shadow-foreground">
            <h2 class="text-xs font-black uppercase tracking-[0.35em] text-muted-foreground mb-8 pb-4 border-b-2 border-foreground">
              Notification Channels
            </h2>
            <div class="grid gap-6 md:grid-cols-2">
              <ToggleCard
                name="emailEnabled"
                label="Email Notifications"
                description="Receive agreement alerts and reminders via email (Resend)"
                defaultChecked={prefs.emailEnabled}
              />
              <ToggleCard
                name="smsEnabled"
                label="SMS Notifications"
                description="Get critical alerts via SMS (Africa's Talking)"
                defaultChecked={prefs.smsEnabled}
              />
              <ToggleCard
                name="whatsappEnabled"
                label="WhatsApp Notifications"
                description="Receive updates via WhatsApp Business API"
                defaultChecked={prefs.whatsappEnabled}
              />
              <ToggleCard
                name="inAppEnabled"
                label="In-App Notifications"
                description="Bell icon alerts within the platform"
                defaultChecked={prefs.inAppEnabled}
              />
            </div>
          </section>

          {/* Quiet Hours */}
          <section class="border-4 border-foreground bg-background p-8 md:p-10 shadow-[12px_12px_0px_0px_currentColor] shadow-foreground">
            <h2 class="text-xs font-black uppercase tracking-[0.35em] text-muted-foreground mb-8 pb-4 border-b-2 border-foreground">
              Quiet Hours
            </h2>
            <p class="text-sm text-muted-foreground mb-6">
              Suppress non-critical notifications during these hours.
            </p>
            <div class="grid gap-6 md:grid-cols-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">
                  Start Time
                </label>
                <input
                  type="time"
                  name="quietHoursStart"
                  value={prefs.quietHoursStart}
                  class="w-full px-4 py-3 border-2 border-foreground bg-background text-foreground font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">
                  End Time
                </label>
                <input
                  type="time"
                  name="quietHoursEnd"
                  value={prefs.quietHoursEnd}
                  class="w-full px-4 py-3 border-2 border-foreground bg-background text-foreground font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">
                  Timezone
                </label>
                <select
                  name="timezone"
                  class="w-full px-4 py-3 border-2 border-foreground bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="Africa/Nairobi">East Africa Time (EAT)</option>
                  <option value="UTC">UTC</option>
                  <option value="Europe/London">GMT</option>
                  <option value="America/New_York">EST</option>
                </select>
              </div>
            </div>
          </section>

          {/* Reminder Defaults */}
          <section class="border-4 border-foreground bg-background p-8 md:p-10 shadow-[12px_12px_0px_0px_currentColor] shadow-foreground">
            <h2 class="text-xs font-black uppercase tracking-[0.35em] text-muted-foreground mb-8 pb-4 border-b-2 border-foreground">
              Reminder Defaults
            </h2>
            <div class="grid gap-6 md:grid-cols-2">
              <div>
                <label class="block text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">
                  Days Before Obligation Due
                </label>
                <select
                  name="reminderDaysBefore"
                  class="w-full px-4 py-3 border-2 border-foreground bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="7" selected={prefs.reminderDaysBefore === 7}>7 days</option>
                  <option value="14" selected={prefs.reminderDaysBefore === 14}>14 days</option>
                  <option value="30" selected={prefs.reminderDaysBefore === 30}>30 days</option>
                </select>
              </div>
              <ToggleCard
                name="calendarSync"
                label="Calendar Sync"
                description="Auto-add obligation deadlines to Google Calendar (ICS)"
                defaultChecked={prefs.calendarSync}
              />
            </div>
          </section>

          <div class="flex gap-4">
            <button
              type="submit"
              class="px-8 py-3 bg-primary text-primary-foreground font-bold uppercase tracking-widest text-sm border-2 border-foreground shadow-[4px_4px_0px_0px_currentColor] shadow-foreground hover:shadow-[2px_2px_0px_0px_currentColor] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
            >
              Save Preferences
            </button>
          </div>
        </form>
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
    <label class="flex items-start gap-4 p-4 border-2 border-border hover:border-primary/40 cursor-pointer transition-colors">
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
