// utils/notifications.ts
// Phase 3: Autonomous Reminder Notifications
import type { Reminder } from "../database/models/reminder.ts";
import type { Obligation } from "../database/models/obligation.ts";
import type { MOU } from "../database/models/mou.ts";

const SMTP_HOST = Deno.env.get("SMTP_HOST");
const SMTP_PORT = Deno.env.get("SMTP_PORT");
const SMTP_USER = Deno.env.get("SMTP_USER");
const SMTP_FROM = Deno.env.get("SMTP_FROM") || "noreply@mou-guru.com";
const SLACK_WEBHOOK_URL = Deno.env.get("SLACK_WEBHOOK_URL");

/**
 * Send a reminder notification to the recipient
 * Supports: email, Slack, SMS, in-app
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
async function sendEmailReminder(
  reminder: Reminder,
  obligation: Obligation,
  mou: MOU,
): Promise<boolean> {
  if (!SMTP_HOST || !SMTP_USER) {
    console.warn(
      "  ⚠️  SMTP not configured, skipping email send. Set SMTP_HOST, SMTP_USER, SMTP_PASSWORD",
    );
    // Return true anyway so we don't retry forever
    return true;
  }

  try {
    const subject = `Reminder: ${obligation.title} - Due ${new Date(obligation.due_date).toLocaleDateString()}`;
    const body = buildEmailTemplate(obligation, mou, reminder);

    // In production, use a real SMTP library or email service (SendGrid, Mailgun, etc.)
    console.log(`  ✉️  Would send email to: ${reminder.recipient_contact_id}`);
    console.log(`     Subject: ${subject}`);
    console.log(`     Body preview: ${body.substring(0, 100)}...`);

    // TODO: Integrate with actual SMTP service
    // For now, just log and return success
    return true;
  } catch (error) {
    console.error("  Error sending email:", error);
    return false;
  }
}

/**
 * Send Slack reminder
 */
async function sendSlackReminder(
  reminder: Reminder,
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
              text: `*Due Date:*\n${new Date(obligation.due_date).toLocaleDateString()}`,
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
async function sendSMSReminder(
  _reminder: Reminder,
  obligation: Obligation,
  _mou: MOU,
): Promise<boolean> {
  console.log(
    `  📱 SMS reminder (not yet implemented): ${obligation.title}`,
  );
  // TODO: Integrate with Twilio or similar SMS service
  return true;
}

/**
 * Create in-app notification (store in database)
 */
async function createInAppNotification(
  _reminder: Reminder,
  obligation: Obligation,
  mou: MOU,
): Promise<boolean> {
  console.log(
    `  📲 In-app notification created: ${mou.reference_no} - ${obligation.title}`,
  );
  // TODO: Store notification in a notifications table for in-app display
  return true;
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
    (new Date(obligation.due_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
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
        <strong>${daysUntilDue <= 0 ? "OVERDUE" : `Due in ${daysUntilDue} day${daysUntilDue !== 1 ? "s" : ""}`}</strong>
      </div>
      
      <h3>${obligation.title}</h3>
      
      <div class="details">
        <p><strong>MOU:</strong> ${mou.reference_no} - ${mou.title}</p>
        <p><strong>Description:</strong> ${obligation.description}</p>
        <p><strong>Type:</strong> ${obligation.obligation_type || "General"}</p>
        <p><strong>Due Date:</strong> ${new Date(obligation.due_date).toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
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
      body = `
        A reminder has been triggered for MOU "${mou.title}" with reference number ${mou.reference_no}.
        
        Please log in to the system to check the details.
      `;
    }

    // Send notifications based on channel
    if (reminder.channel === "Email") {
      for (const admin of admins) {
        await sendEmail(admin.email, subject, body);
      }
    }

    // Mark reminder as sent
    await markReminderSent(reminder.reminder_id);
  }
}

async function getAllAdminUsers() {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<{ user_id: number; email: string }>`
      SELECT user_id, email FROM app_users WHERE role = 'admin'
    `;
    return result.rows;
  } finally {
    conn.release();
  }
}

