// database/models/notification_preference.ts
// Per-user notification preferences (channel toggles, quiet hours, timezone)
import { execute, queryObject } from "../connection.ts";

export type NotificationPreferences = {
  user_id: string;
  email_enabled: boolean;
  sms_enabled: boolean;
  whatsapp_enabled: boolean;
  whatsapp_number: string | null;
  in_app_enabled: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
  timezone: string;
  reminder_days_before: number;
  calendar_sync: boolean;
};

const DEFAULT_PREFS: NotificationPreferences = {
  user_id: "",
  email_enabled: true,
  sms_enabled: true,
  whatsapp_enabled: false,
  whatsapp_number: null,
  in_app_enabled: true,
  quiet_hours_start: "22:00",
  quiet_hours_end: "07:00",
  timezone: "Africa/Nairobi",
  reminder_days_before: 14,
  calendar_sync: false,
};

export async function getPreferences(
  userId: string,
): Promise<NotificationPreferences> {
  try {
    const rows = await queryObject<NotificationPreferences>(
      `SELECT user_id, email_enabled, sms_enabled, whatsapp_enabled, whatsapp_number, in_app_enabled,
              quiet_hours_start, quiet_hours_end, timezone, reminder_days_before, calendar_sync
       FROM notification_preferences
       WHERE user_id = $1`,
      [userId],
    );
    if (rows.length > 0) return rows[0];
  } catch (_) {
    // table may not exist yet
  }
  return { ...DEFAULT_PREFS, user_id: userId };
}

export async function upsertPreferences(
  prefs: NotificationPreferences,
): Promise<void> {
  try {
    await execute(
      `INSERT INTO notification_preferences (
        user_id, email_enabled, sms_enabled, whatsapp_enabled, whatsapp_number, in_app_enabled,
        quiet_hours_start, quiet_hours_end, timezone, reminder_days_before, calendar_sync,
        updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,NOW())
      ON CONFLICT (user_id) DO UPDATE SET
        email_enabled = EXCLUDED.email_enabled,
        sms_enabled = EXCLUDED.sms_enabled,
        whatsapp_enabled = EXCLUDED.whatsapp_enabled,
        whatsapp_number = EXCLUDED.whatsapp_number,
        in_app_enabled = EXCLUDED.in_app_enabled,
        quiet_hours_start = EXCLUDED.quiet_hours_start,
        quiet_hours_end = EXCLUDED.quiet_hours_end,
        timezone = EXCLUDED.timezone,
        reminder_days_before = EXCLUDED.reminder_days_before,
        calendar_sync = EXCLUDED.calendar_sync,
        updated_at = NOW()`,
      [
        prefs.user_id,
        prefs.email_enabled,
        prefs.sms_enabled,
        prefs.whatsapp_enabled,
        prefs.whatsapp_number,
        prefs.in_app_enabled,
        prefs.quiet_hours_start,
        prefs.quiet_hours_end,
        prefs.timezone,
        prefs.reminder_days_before,
        prefs.calendar_sync,
      ],
    );
  } catch (err) {
    console.error("Failed to save notification preferences:", err);
  }
}

/**
 * Check if the current time in the user's timezone falls within quiet hours.
 * If so, only critical notifications should be sent.
 */
export function isInQuietHours(prefs: NotificationPreferences): boolean {
  try {
    const now = new Date();
    const userTime = new Intl.DateTimeFormat("en-GB", {
      timeZone: prefs.timezone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(now);

    const [currentHour, currentMin] = userTime.split(":").map(Number);
    const currentMinutes = currentHour * 60 + currentMin;

    const [startH, startM] = prefs.quiet_hours_start.split(":").map(Number);
    const [endH, endM] = prefs.quiet_hours_end.split(":").map(Number);
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;

    if (startMinutes <= endMinutes) {
      // Same-day range (e.g., 22:00 -> 07:00 wraps around midnight)
      return currentMinutes >= startMinutes || currentMinutes < endMinutes;
    } else {
      // Wraps midnight (e.g., 22:00 -> 07:00)
      return currentMinutes >= startMinutes || currentMinutes < endMinutes;
    }
  } catch {
    return false;
  }
}
