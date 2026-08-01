import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../islands/AppLayout.tsx";
import NotificationManager from "../../islands/NotificationManager.tsx";
import type {
  NotificationPreferences as NotificationPreferencesModel,
} from "../../../database/models/notification_preference.ts";
import { getPreferences } from "../../../database/models/notification_preference.ts";

type NotificationPreferences = Omit<NotificationPreferencesModel, "user_id">;

interface NotificationsData {
  user:
    | { name: string; role: string; tenant_id: string; id: string }
    | undefined;
  prefs: NotificationPreferences;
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
};

export default function NotificationsSettings(
  { data }: PageProps<NotificationsData>,
) {
  const { user, prefs } = data;

  return (
    <AppLayout user={user} active="settings-notifications">
      <div class="bg-background text-foreground p-4 md:p-8 relative">
        <div class="relative z-10 max-w-6xl mx-auto space-y-10 pb-20">
          <NotificationManager initialPrefs={prefs} />
        </div>
      </div>
    </AppLayout>
  );
}
