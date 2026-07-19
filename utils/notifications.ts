// utils/notifications.ts
// Phase 3: Autonomous Reminder Notifications
import type { Reminder } from "../database/models/reminder.ts";
import type { Obligation } from "../database/models/obligation.ts";
import type { MOU } from "../database/models/mou.ts";

const SMTP_HOST = Deno.env.get("SMTP_HOST");
const SMTP_USER = Deno.env.get("SMTP_USER");
const SLACK_WEBHOOK_URL = Deno.env.get("SLACK_WEBHOOK_URL");

/**
 * Send a reminder notification to the recipient
 * Supports: email, Slack, SMS, in-app, Google Calendar
 */
export async function sendReminderNotification(
  reminder: Reminder,
  obligation: Obligation,
  mou: MOU,
): Promise<boolean> {
  console.log(
    `  📬 Sending ${reminder.reminder_type} reminder for: ${obligation.title}`,
  );

  try {
    switch (reminder.reminder_type) {
      case "email":
        return await sendEmailReminder(reminder, obligation, mou);
      case "slack":
        return await sendSlackReminder(reminder, obligation, mou);
      case "sms":
        return await sendSMSReminder(reminder, obligation, mou);
      case "in_app":
        return await createInAppNotification(reminder, obligation, mou);
      case "google_calendar":
        return await createGoogleCalendarReminder(reminder, obligation, mou);
      default:
        console.error(`Unknown reminder type: ${reminder.reminder_type}`);
        return false;
    }
  } catch (error) {
    console.error("Error sending notification:", error);
    return false;
  }
}

/**
 * Send email reminder (SMTP-based)
 */
function sendEmailReminder(
  reminder: Reminder,
  obligation: Obligation,
  mou: MOU,
): Promise<boolean> {
  if (!SMTP_HOST || !SMTP_USER) {
    console.warn(
      "  ⚠️  SMTP not configured, skipping email send. Set SMTP_HOST, SMTP_USER, SMTP_PASSWORD",
    );
    // Return true anyway so we don't retry forever
    return Promise.resolve(true);
  }

  try {
    const subject = `Reminder: ${obligation.title} - Due ${
      new Date(obligation.due_date).toLocaleDateString()
    }`;
    const body = buildEmailTemplate(obligation, mou, reminder);

    // In production, use a real SMTP library or email service (SendGrid, Mailgun, etc.)
    console.log(`  ✉️  Would send email to: ${reminder.recipient_contact_id}`);
    console.log(`     Subject: ${subject}`);
    console.log(`     Body preview: ${body.substring(0, 100)}...`);

    // TODO: Integrate with actual SMTP service
    // For now, just log and return success
    return Promise.resolve(true);
  } catch (error) {
    console.error("  Error sending email:", error);
    return Promise.resolve(false);
  }
}

/**
 * Send Slack reminder
 */
async function sendSlackReminder(
  _reminder: Reminder,
  obligation: Obligation,
  mou: MOU,
): Promise<boolean> {
  if (!SLACK_WEBHOOK_URL) {
    console.warn(
      "  ⚠️  Slack webhook not configured. Set SLACK_WEBHOOK_URL",
    );
    return true;
  }

  try {
    const payload = {
      text: `📋 MOU Reminder: ${mou.title}`,
      blocks: [
        {
          type: "header",
          text: {
            type: "plain_text",
            text: `📋 ${mou.reference_no} - ${mou.title}`,
          },
        },
        {
          type: "section",
          fields: [
            {
              type: "mrkdwn",
              text: `*Obligation:*\n${obligation.title}`,
            },
            {
              type: "mrkdwn",
              text: `*Due Date:*\n${
                new Date(obligation.due_date).toLocaleDateString()
              }`,
            },
          ],
        },
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: `${obligation.description}`,
          },
        },
      ],
    };

    const response = await fetch(SLACK_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      console.log("  ✅ Slack notification sent");
      return true;
    } else {
      console.error("  Slack API error:", await response.text());
      return false;
    }
  } catch (error) {
    console.error("  Error sending Slack notification:", error);
    return false;
  }
}

/**
 * Send SMS reminder (placeholder)
 */
function sendSMSReminder(
  _reminder: Reminder,
  obligation: Obligation,
  _mou: MOU,
): Promise<boolean> {
  console.log(
    `  📱 SMS reminder (not yet implemented): ${obligation.title}`,
  );
  // TODO: Integrate with Twilio or similar SMS service
  return Promise.resolve(true);
}

function createGoogleCalendarReminder(
  reminder: Reminder,
  obligation: Obligation,
  mou: MOU,
): Promise<boolean> {
  try {
    const title = `${mou.reference_no} • ${obligation.title}`;
    const start = new Date(reminder.scheduled_for);
    const end = new Date(start.getTime() + 60 * 60 * 1000);

    const formatDate = (date: Date) =>
      date.toISOString().replace(/-|:|\.\d+Z$/g, "") + "Z";

    const details =
      `Reminder for MOU ${mou.reference_no} - ${mou.title}.\n\nObligation: ${obligation.title}\nDue: ${
        new Date(obligation.due_date).toLocaleString()
      }\n\n${obligation.description}`;
    const url =
      `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${
        encodeURIComponent(title)
      }&dates=${encodeURIComponent(formatDate(start))}/${
        encodeURIComponent(formatDate(end))
      }&details=${encodeURIComponent(details)}&location=${
        encodeURIComponent(mou.reference_no)
      }&trp=true`;

    const _subject = `Add to Google Calendar: ${obligation.title}`;
    const body = buildGoogleCalendarEmail(obligation, mou, url);

    console.log(`  📅 Google Calendar reminder link: ${url}`);
    console.log(`  ✉️  Calendar email preview: ${body.substring(0, 180)}...`);

    // If SMTP were available, this is where we'd send the email with the calendar link.
    return Promise.resolve(true);
  } catch (error) {
    console.error("Error creating Google Calendar reminder:", error);
    return Promise.resolve(false);
  }
}

function buildGoogleCalendarEmail(
  obligation: Obligation,
  mou: MOU,
  calendarLink: string,
): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <title>Google Calendar Reminder</title>
</head>
<body style="font-family:Arial,Helvetica,sans-serif;color:#111;line-height:1.5;">
  <div style="max-width:600px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px;">
    <h1 style="margin-bottom:16px;color:#0f172a;font-size:22px;">Add this obligation to Google Calendar</h1>
    <p style="margin-bottom:14px;">The following obligation is due soon and a calendar reminder has been prepared for you.</p>
    <p style="margin:0 0 12px;"><strong>MOU:</strong> ${mou.reference_no} — ${mou.title}</p>
    <p style="margin:0 0 12px;"><strong>Obligation:</strong> ${obligation.title}</p>
    <p style="margin:0 0 20px;"><strong>Due date:</strong> ${
    new Date(obligation.due_date).toLocaleString()
  }</p>
    <p style="margin-bottom:22px;">Click the button below to add the reminder to your Google Calendar:</p>
    <a href="${calendarLink}" style="display:inline-block;padding:14px 22px;background:#2563eb;color:#fff;text-decoration:none;border-radius:999px;font-weight:700;">Add to Google Calendar</a>
    <p style="margin-top:24px;color:#64748b;font-size:13px;">If the button does not work, copy and paste this link into your browser:</p>
    <p style="word-break:break-all;color:#2563eb;font-size:13px;">${calendarLink}</p>
  </div>
</body>
</html>`;
}

/**
 * Create in-app notification (store in database)
 */
function createInAppNotification(
  _reminder: Reminder,
  obligation: Obligation,
  mou: MOU,
): Promise<boolean> {
  console.log(
    `  📲 In-app notification created: ${mou.reference_no} - ${obligation.title}`,
  );
  // TODO: Store notification in a notifications table for in-app display
  return Promise.resolve(true);
}

/**
 * Build HTML email template
 */
function buildEmailTemplate(
  obligation: Obligation,
  mou: MOU,
  _reminder: Reminder,
): string {
  const daysUntilDue = Math.ceil(
    (new Date(obligation.due_date).getTime() - Date.now()) /
      (1000 * 60 * 60 * 24),
  );

  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #007bff; color: white; padding: 15px; border-radius: 5px 5px 0 0; }
    .content { background-color: #f9f9f9; padding: 20px; border-radius: 0 0 5px 5px; }
    .alert { background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 10px; margin-bottom: 15px; }
    .details { background-color: white; padding: 15px; border-radius: 3px; margin: 15px 0; }
    .footer { text-align: center; color: #666; font-size: 12px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>📋 Obligation Reminder</h2>
    </div>
    <div class="content">
      <div class="alert">
        <strong>${
    daysUntilDue <= 0
      ? "OVERDUE"
      : `Due in ${daysUntilDue} day${daysUntilDue !== 1 ? "s" : ""}`
  }</strong>
      </div>
      
      <h3>${obligation.title}</h3>
      
      <div class="details">
        <p><strong>MOU:</strong> ${mou.reference_no} - ${mou.title}</p>
        <p><strong>Description:</strong> ${obligation.description}</p>
        <p><strong>Type:</strong> ${obligation.obligation_type || "General"}</p>
        <p><strong>Due Date:</strong> ${
    new Date(obligation.due_date).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }</p>
        <p><strong>Status:</strong> ${obligation.status}</p>
      </div>
      
      <p>Please ensure this obligation is completed on time. Contact your MOU coordinator if you have any questions.</p>
      
      <div class="footer">
        <p>MOU-Guru Autonomous Reminder System</p>
        <p>This is an automated message. Please do not reply to this email.</p>
      </div>
    </div>
  </div>
</body>
</html>
  `;
}
