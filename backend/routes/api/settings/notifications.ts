import { Handlers } from "$fresh/server.ts";
import {
  getPreferences,
  upsertPreferences,
} from "../../../../database/models/notification_preference.ts";
import {
  getNotificationsForUser,
  markNotificationRead,
} from "../../../../database/models/notification.ts";

export const handler: Handlers = {
  async GET(req, ctx) {
    const userId = (ctx.state.user as { id?: string })?.id ||
      process.env.DEFAULT_TENANT_ID ||
      "11111111-1111-1111-1111-111111111111";

    const url = new URL(req.url);
    const action = url.searchParams.get("action");

    if (action === "history") {
      const limit = Number(url.searchParams.get("limit")) || 20;
      const history = await getNotificationsForUser(userId, limit);
      return new Response(JSON.stringify({ history }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    const prefs = await getPreferences(userId);
    return new Response(JSON.stringify({ prefs }), {
      headers: { "Content-Type": "application/json" },
    });
  },

  async POST(req, ctx) {
    const userId = (ctx.state.user as { id?: string })?.id ||
      process.env.DEFAULT_TENANT_ID ||
      "11111111-1111-1111-1111-111111111111";

    try {
      const data = await req.json();

      if (data.action === "mark_read") {
        if (data.notification_id) {
          await markNotificationRead(data.notification_id, userId);
          return new Response(JSON.stringify({ success: true }));
        }
        return new Response("Missing notification_id", { status: 400 });
      }

      if (data.action === "update_prefs") {
        await upsertPreferences({
          user_id: userId,
          email_enabled: data.prefs.email_enabled,
          sms_enabled: data.prefs.sms_enabled,
          whatsapp_enabled: data.prefs.whatsapp_enabled,
          whatsapp_number: data.prefs.whatsapp_number || null,
          in_app_enabled: data.prefs.in_app_enabled,
          quiet_hours_start: data.prefs.quiet_hours_start || "22:00",
          quiet_hours_end: data.prefs.quiet_hours_end || "07:00",
          timezone: data.prefs.timezone || "Africa/Nairobi",
          reminder_days_before: Number(data.prefs.reminder_days_before) || 14,
          calendar_sync: data.prefs.calendar_sync,
        });

        const newPrefs = await getPreferences(userId);
        return new Response(JSON.stringify({ prefs: newPrefs }), {
          headers: { "Content-Type": "application/json" },
        });
      }

      return new Response("Unknown action", { status: 400 });
    } catch (e: unknown) {
      console.error("API /api/settings/notifications POST Error:", e);
      const message = e instanceof Error ? e.message : "Internal server error";
      return new Response(message, { status: 500 });
    }
  },
};
