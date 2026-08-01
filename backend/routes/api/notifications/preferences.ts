// backend/routes/api/notifications/preferences.ts
// API endpoint for reading and writing notification preferences
import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../utils/auth.ts";
import {
  getPreferences,
  upsertPreferences,
} from "../../../../database/models/notification_preference.ts";

async function getUserFromRequest(
  req: Request,
): Promise<{ user_id: string } | null> {
  const authHeader = req.headers.get("Authorization");
  let token: string | null = null;
  if (authHeader?.startsWith("Bearer ")) {
    token = authHeader.substring(7);
  } else {
    const cookies = req.headers.get("cookie") || "";
    const tokenMatch = cookies.match(/auth_token=([^;]+)/);
    token = tokenMatch ? tokenMatch[1] : null;
  }
  if (!token) return null;
  const decoded = await verifyJWT(token);
  if (!decoded) return null;
  return decoded as { user_id: string };
}

export const handler: Handlers = {
  async GET(req) {
    const user = await getUserFromRequest(req);
    if (!user) return new Response("Unauthorized", { status: 401 });

    const prefs = await getPreferences(user.user_id);
    return new Response(JSON.stringify({ success: true, prefs }), {
      headers: { "Content-Type": "application/json" },
    });
  },

  async POST(req) {
    const user = await getUserFromRequest(req);
    if (!user) return new Response("Unauthorized", { status: 401 });

    const body = await req.json();
    await upsertPreferences({
      user_id: user.user_id,
      email_enabled: body.emailEnabled ?? true,
      sms_enabled: body.smsEnabled ?? true,
      whatsapp_enabled: body.whatsappEnabled ?? false,
      whatsapp_number: body.whatsappNumber ?? null,
      in_app_enabled: body.inAppEnabled ?? true,
      quiet_hours_start: body.quietHoursStart ?? "22:00",
      quiet_hours_end: body.quietHoursEnd ?? "07:00",
      timezone: body.timezone ?? "Africa/Nairobi",
      reminder_days_before: body.reminderDaysBefore ?? 14,
      calendar_sync: body.calendarSync ?? false,
    });

    return new Response(JSON.stringify({ success: true }), {
      headers: { "Content-Type": "application/json" },
    });
  },
};
