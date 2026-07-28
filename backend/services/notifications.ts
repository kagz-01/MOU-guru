// backend/services/notifications.ts
// Unified notification dispatcher — Email (Resend), SMS (Africa's Talking), In-App (CockroachDB)

import { execute } from "../../database/connection.ts";
import type { Obligation as _Obligation } from "../../database/models/obligation.ts";
import type { MOU as _MOU } from "../../database/models/mou.ts";
import type { Reminder as _Reminder } from "../../database/models/reminder.ts";
import type { NotificationPreferences } from "../../database/models/notification_preference.ts";
import { isInQuietHours } from "../../database/models/notification_preference.ts";
import { createLogger } from "../../utils/logger.ts";
import { withRetry } from "../../utils/circuit_breaker.ts";
import { notifyUser } from "../routes/api/notifications/stream.ts";

const log = createLogger("Notifications");

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const AFRICAS_TALKING_API_KEY = Deno.env.get("AFRICAS_TALKING_API_KEY");
const AFRICAS_TALKING_USERNAME = Deno.env.get("AFRICAS_TALKING_USERNAME") ||
  "sandbox";
const FROM_EMAIL = Deno.env.get("FROM_EMAIL") ||
  "MOU-Guru <noreply@mou-guru.co.ke>";

// ─── Types ────────────────────────────────────────────────────────────────────

export type NotificationPayload = {
  userId: string;
  title: string;
  body: string;
  type?: "info" | "warning" | "critical" | "success";
  entityType?: "mou" | "obligation" | "milestone";
  entityId?: string;
};

export type DispatchResult = {
  email: boolean;
  sms: boolean;
  inApp: boolean;
};

// ─── Main dispatcher ──────────────────────────────────────────────────────────

/**
 * Dispatches a notification across all enabled channels.
 * Gracefully degrades — a failed channel doesn't block the others.
 * If preferences are provided, respects quiet hours and channel toggles.
 */
export async function dispatchNotification(
  channels: ("email" | "sms" | "in_app")[],
  payload: NotificationPayload,
  extras: {
    email?: string;
    phone?: string;
    preferences?: NotificationPreferences;
  } = {},
): Promise<DispatchResult> {
  const result: DispatchResult = { email: false, sms: false, inApp: false };
  const prefs = extras.preferences;

  // Filter channels based on user preferences
  const enabledChannels = channels.filter((ch) => {
    if (prefs) {
      if (ch === "email" && !prefs.email_enabled) return false;
      if (ch === "sms" && !prefs.sms_enabled) return false;
      if (ch === "in_app" && !prefs.in_app_enabled) return false;
    }
    return true;
  });

  // Check quiet hours — only allow critical notifications through
  const quietHours = prefs ? isInQuietHours(prefs) : false;
  if (quietHours && payload.type !== "critical") {
    log.info(
      `Quiet hours active — suppressing non-critical notification: ${payload.title}`,
    );
    // Still create in-app notification so it's visible when user checks
    if (enabledChannels.includes("in_app")) {
      await createInAppNotification(payload).then((ok) => {
        result.inApp = ok;
      });
    }
    return result;
  }

  await Promise.allSettled([
    enabledChannels.includes("email") && extras.email
      ? sendEmail(extras.email, payload.title, buildEmailBody(payload)).then(
        (ok) => {
          result.email = ok;
        },
      )
      : Promise.resolve(),

    enabledChannels.includes("sms") && extras.phone
      ? sendSMS(extras.phone, buildSMSMessage(payload)).then(
        (ok) => {
          result.sms = ok;
        },
      )
      : Promise.resolve(),

    enabledChannels.includes("in_app")
      ? createInAppNotification(payload).then(
        (ok) => {
          result.inApp = ok;
        },
      )
      : Promise.resolve(),
  ]);

  return result;
}

// ─── Email via Resend ─────────────────────────────────────────────────────────

export async function sendEmail(
  to: string,
  subject: string,
  html: string,
): Promise<boolean> {
  if (!RESEND_API_KEY) {
    log.warn(
      "RESEND_API_KEY not set — skipping. Set it in .env to enable email.",
    );
    return false;
  }

  try {
    return await withRetry(async () => {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: FROM_EMAIL,
          to: [to],
          subject,
          html,
        }),
      });

      if (response.ok) {
        log.info(`Sent to ${to}: "${subject}"`);
        return true;
      }

      const err = await response.text();
      throw new Error(`Resend API error (${response.status}): ${err}`);
    }, { serviceName: "Email", maxRetries: 3, fallback: false });
  } catch (err) {
    log.error("Email network error:", err);
    return false;
  }
}

// ─── SMS via Africa's Talking ─────────────────────────────────────────────────

export async function sendSMS(
  to: string,
  message: string,
): Promise<boolean> {
  if (!AFRICAS_TALKING_API_KEY) {
    log.warn(
      "AFRICAS_TALKING_API_KEY not set — skipping. Set it in .env to enable SMS.",
    );
    return false;
  }

  try {
    return await withRetry(async () => {
      // Africa's Talking expects E.164 format, e.g. +254712345678
      const normalised = to.startsWith("+")
        ? to
        : `+254${to.replace(/^0/, "")}`;

      const body = new URLSearchParams({
        username: AFRICAS_TALKING_USERNAME,
        to: normalised,
        message,
      });

      const response = await fetch(
        "https://api.africastalking.com/version1/messaging",
        {
          method: "POST",
          headers: {
            "apiKey": AFRICAS_TALKING_API_KEY,
            "Content-Type": "application/x-www-form-urlencoded",
            "Accept": "application/json",
          },
          body: body.toString(),
        },
      );

      const json = await response.json();

      if (
        response.ok &&
        json.SMSMessageData?.Recipients?.[0]?.status === "Success"
      ) {
        log.info(`Sent SMS to ${normalised}`);
        return true;
      }

      throw new Error(`Africa's Talking error: ${JSON.stringify(json)}`);
    }, { serviceName: "SMS", maxRetries: 3, fallback: false });
  } catch (err) {
    log.error("SMS network error:", err);
    return false;
  }
}

// ─── In-App notification (stored in CockroachDB) ─────────────────────────────

export async function createInAppNotification(
  payload: NotificationPayload,
): Promise<boolean> {
  try {
    await execute(
      `INSERT INTO notifications (user_id, title, body, type, entity_type, entity_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        payload.userId,
        payload.title,
        payload.body,
        payload.type ?? "info",
        payload.entityType ?? null,
        payload.entityId ?? null,
      ],
    );
    log.info(`Notification stored for user ${payload.userId}`);

    // Notify via SSE for real-time update
    notifyUser(payload.userId, {
      type: "new_notification",
      notification: {
        notification_id: crypto.randomUUID(),
        user_id: payload.userId,
        title: payload.title,
        body: payload.body,
        type: payload.type ?? "info",
        entity_type: payload.entityType ?? null,
        entity_id: payload.entityId ?? null,
        is_read: false,
        created_at: new Date().toISOString(),
      },
    });

    return true;
  } catch (err) {
    log.error("Failed to store in-app notification:", err);
    return false;
  }
}

// ─── Message builders ─────────────────────────────────────────────────────────

function buildSMSMessage(payload: NotificationPayload): string {
  return `MOU-Guru Alert:\n${payload.title}\n${payload.body}\nLogin: https://mou-guru.co.ke`;
}

function buildEmailBody(payload: NotificationPayload): string {
  const urgencyColor = payload.type === "critical"
    ? "#DC2626"
    : payload.type === "warning"
    ? "#D97706"
    : "#1E3A8A";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${payload.title}</title>
</head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Georgia,serif;">
  <div style="max-width:600px;margin:40px auto;background:#ffffff;border-top:6px solid ${urgencyColor};">
    <div style="padding:32px 40px;border-bottom:1px solid #e2e8f0;">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
        <span style="font-family:monospace;font-size:12px;font-weight:900;letter-spacing:0.2em;color:${urgencyColor};text-transform:uppercase;">
          MOU//GURU
        </span>
        <span style="font-size:10px;font-weight:700;letter-spacing:0.15em;color:#94a3b8;text-transform:uppercase;border:1px solid #e2e8f0;padding:2px 8px;">
          ${(payload.type ?? "info").toUpperCase()}
        </span>
      </div>
      <h1 style="font-size:28px;font-weight:700;color:#0f172a;margin:0;line-height:1.2;">
        ${payload.title}
      </h1>
    </div>
    <div style="padding:32px 40px;">
      <p style="font-size:16px;color:#334155;line-height:1.7;margin:0 0 24px;">
        ${payload.body}
      </p>
      ${
    payload.entityId
      ? `
      <a href="https://mou-guru.co.ke/mou/${payload.entityId}"
         style="display:inline-block;background:${urgencyColor};color:#ffffff;font-family:Arial,sans-serif;font-size:13px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;text-decoration:none;padding:14px 28px;">
        View Agreement →
      </a>`
      : ""
  }
    </div>
    <div style="padding:20px 40px;background:#f8fafc;border-top:1px solid #e2e8f0;">
      <p style="font-size:11px;color:#94a3b8;margin:0;font-family:Arial,sans-serif;">
        MOU-Guru Autonomous Notification System · Kenya CLM Platform<br>
        This is an automated alert. Do not reply to this email.
      </p>
    </div>
  </div>
</body>
</html>`;
}
