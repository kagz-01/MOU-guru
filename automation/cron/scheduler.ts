// automation/cron/scheduler.ts
// Phase 3: Autonomous Obligation & Reminder Scheduler
import * as obligationModel from "../../database/models/obligation.ts";
import * as reminderModel from "../../database/models/reminder.ts";
import * as contactModel from "../../database/models/contact.ts";
import * as mouModel from "../../database/models/mou.ts";
import { dispatchNotification } from "../../backend/services/notifications.ts";
import { getPreferences } from "../../database/models/notification_preference.ts";
import { queryObject } from "../../database/connection.ts";
import { runEngineCycle } from "../../backend/engine/orchestrator.ts";
import { createLogger } from "../../utils/logger.ts";

const log = createLogger("Scheduler");

// Run every 6 hours
const INTERVAL_MS = 6 * 60 * 60 * 1000;
let schedulerTimer: ReturnType<typeof setTimeout> | undefined;
let isShuttingDown = false;
let isRunning = false; // Prevent concurrent runs
const LOCK_KEY = "scheduler_lock";

/**
 * Acquire a distributed lock to prevent multiple instances from running simultaneously.
 * Uses a simple DB-based lock with TTL.
 */
async function acquireLock(): Promise<boolean> {
  try {
    // Try to insert a lock record with TTL (30 minutes)
    const result = await queryObject<{ lock_id: string }>(
      `INSERT INTO scheduler_locks (lock_key, locked_at, expires_at)
       VALUES ($1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '30 minutes')
       ON CONFLICT (lock_key) DO UPDATE
       SET locked_at = CURRENT_TIMESTAMP,
           expires_at = CURRENT_TIMESTAMP + INTERVAL '30 minutes'
       WHERE scheduler_locks.expires_at < CURRENT_TIMESTAMP
       RETURNING lock_key as lock_id`,
      [LOCK_KEY],
    );
    return result[0]?.lock_id === LOCK_KEY;
  } catch {
    // If table doesn't exist, allow run (single instance mode)
    return true;
  }
}

/**
 * Release the distributed lock.
 */
async function releaseLock(): Promise<void> {
  try {
    await queryObject(
      `DELETE FROM scheduler_locks WHERE lock_key = $1`,
      [LOCK_KEY],
    );
  } catch {
    // Ignore errors on lock release
  }
}

/**
 * Get the first admin user for a tenant to use their notification preferences.
 * Falls back to default preferences if no admin found.
 */
async function getTenantAdminUserId(tenantId: string): Promise<string | null> {
  try {
    const rows = await queryObject<{ user_id: string }>(
      `SELECT user_id FROM app_users WHERE tenant_id = $1 AND role = 'admin' AND is_active = true LIMIT 1`,
      [tenantId],
    );
    return rows[0]?.user_id ?? null;
  } catch {
    return null;
  }
}

function scheduleNextRun() {
  if (isShuttingDown) {
    return;
  }

  if (schedulerTimer !== undefined) {
    clearTimeout(schedulerTimer);
  }

  schedulerTimer = setTimeout(() => {
    schedulerTimer = undefined;
    runCronTasks();
  }, INTERVAL_MS);
}

async function runCronTasks() {
  // Prevent concurrent runs
  if (isRunning) {
    log.warn("Cron tasks already running, skipping this cycle");
    scheduleNextRun();
    return;
  }

  // Try to acquire distributed lock
  const lockAcquired = await acquireLock();
  if (!lockAcquired) {
    log.warn("Could not acquire distributed lock, another instance may be running");
    scheduleNextRun();
    return;
  }

  isRunning = true;
  log.info("Starting automated cron tasks...");

  try {
    // Task 1: Create reminders for upcoming obligations
    log.info("Task 1: Creating reminders for upcoming obligations...");
    await createUpcomingObligationReminders();

    // Task 2: Send scheduled reminders
    log.info("Task 2: Sending scheduled reminders...");
    await sendScheduledReminders();

    // Task 3: Retry failed reminders
    log.info("Task 3: Retrying failed reminders...");
    await retryFailedReminders();

    // Task 4: Check for overdue obligations
    log.info("Task 4: Checking for overdue obligations...");
    await checkOverdueObligations();

    // Task 5: Clean up old reminders
    log.info("Task 5: Cleaning up old processed reminders...");
    await reminderModel.deleteOldReminders(30);

    // Task 6: Check for expired signing deadlines
    log.info("Task 6: Checking for expired signing deadlines...");
    await checkExpiredSigningDeadlines();

    // Task 7: Check for expired invites and notify creators
    log.info("Task 7: Checking for expired invites...");
    await checkExpiredInvites();

    // Task 8: Trigger MOU-GAE (Autonomous Engine)
    log.info("Task 8: Waking up MOU-GAE Autonomous Operatives...");
    await runEngineCycle();

    log.info("All cron tasks completed successfully");
  } catch (error) {
    log.error("Error in cron tasks:", error);
  } finally {
    isRunning = false;
    await releaseLock();
  }

  // Schedule the next run
  scheduleNextRun();
}

/**
 * Task 1: Create reminders for obligations due in the next 14 days
 */
async function createUpcomingObligationReminders() {
  try {
    const upcomingDays = 14;
    const obligations = await obligationModel.getUpcomingObligations(
      upcomingDays,
    );
    log.info(`Found ${obligations.length} upcoming obligations`);

    for (const obligation of obligations) {
      // Check if reminder already exists for this obligation
      const existingReminders = await reminderModel.getRemindersByObligation(
        obligation.obligation_id,
      );
      const hasScheduledReminder = existingReminders.some(
        (r) => r.status === "Scheduled",
      );

      if (!hasScheduledReminder) {
        const recipientContact = await contactModel.getPrimaryContactByParty(
          obligation.responsible_party_id,
        );
        if (!recipientContact) {
          log.warn(
            `Skipping reminder for ${obligation.title}: no primary contact found for responsible party ${obligation.responsible_party_id}`,
          );
          continue;
        }

        const scheduledFor = new Date(obligation.due_date);
        scheduledFor.setDate(
          scheduledFor.getDate() - (obligation.reminder_days_before || 7),
        );

        if (scheduledFor > new Date()) {
          try {
            await reminderModel.createReminder({
              obligation_id: obligation.obligation_id,
              mou_id: obligation.mou_id,
              recipient_contact_id: recipientContact.contact_id,
              reminder_type: "email",
              scheduled_for: scheduledFor,
              message_template: "obligation_reminder",
              message_body: `Reminder: ${obligation.title} is due on ${
                new Date(obligation.due_date).toLocaleDateString()
              }`,
              status: "Scheduled",
              retry_count: 0,
            });
            log.info(
              `Created reminder for obligation: ${obligation.title}`,
            );
          } catch (err) {
            log.error(
              `Failed to create reminder for ${obligation.title}:`,
              err,
            );
          }
        }
      }
    }
  } catch (error) {
    log.error("Error creating upcoming obligation reminders:", error);
  }
}

/**
 * Task 2: Send all scheduled reminders that are due
 */
async function sendScheduledReminders() {
  try {
    const scheduledReminders = await reminderModel.getScheduledReminders();
    log.info(`Found ${scheduledReminders.length} reminders to send`);

    for (const reminder of scheduledReminders) {
      try {
        const obligation = await obligationModel.getObligationById(
          reminder.obligation_id,
        );
        const mou = await mouModel.getMOUById(reminder.mou_id);

        if (!obligation || !mou) {
          log.warn(
            `Missing obligation or MOU for reminder ${reminder.reminder_id}`,
          );
          continue;
        }

        // Look up contact info for the recipient
        const contact = await contactModel.getPrimaryContactByParty(
          obligation.responsible_party_id,
        );

        // Look up user preferences for quiet hours / channel toggles
        const adminUserId = mou.tenant_id
          ? await getTenantAdminUserId(mou.tenant_id)
          : null;
        const preferences = adminUserId
          ? await getPreferences(adminUserId)
          : undefined;

        const daysUntilDue = Math.ceil(
          (new Date(obligation.due_date).getTime() - Date.now()) /
            (1000 * 60 * 60 * 24),
        );
        const urgency = daysUntilDue <= 3
          ? "critical"
          : daysUntilDue <= 7
          ? "warning"
          : "info";

        // Dispatch via all enabled channels
        const result = await dispatchNotification(
          ["email", "sms", "in_app"],
          {
            userId: obligation.responsible_party_id,
            title: daysUntilDue <= 0
              ? `OVERDUE: ${obligation.title}`
              : `Due in ${daysUntilDue}d: ${obligation.title}`,
            body: `${mou.reference_no} — ${obligation.title}\nDue: ${
              new Date(obligation.due_date).toLocaleDateString()
            }\n${obligation.description}`,
            type: urgency,
            entityType: "obligation",
            entityId: obligation.obligation_id,
          },
          {
            email: contact?.email ?? undefined,
            phone: contact?.phone ?? undefined,
            preferences,
          },
        );

        const success = result.email || result.sms || result.inApp;

        if (success) {
          await reminderModel.updateReminderStatus(
            reminder.reminder_id,
            "Sent",
          );
          log.info(
            `Sent reminder for: ${obligation.title} (email=${result.email}, sms=${result.sms}, inApp=${result.inApp})`,
          );
        } else {
          await reminderModel.updateReminderStatus(
            reminder.reminder_id,
            "Failed",
            "All channels failed",
          );
          log.warn(`Failed to send reminder for: ${obligation.title}`);
        }
      } catch (err) {
        log.error(`Error sending reminder:`, err);
      }
    }
  } catch (error) {
    log.error("Error in sendScheduledReminders:", error);
  }
}

/**
 * Task 3: Retry failed reminders (max 3 attempts)
 */
async function retryFailedReminders() {
  try {
    const failedReminders = await reminderModel.getFailedReminders();
    log.info(`Found ${failedReminders.length} failed reminders to retry`);

    for (const reminder of failedReminders) {
      try {
        const obligation = await obligationModel.getObligationById(
          reminder.obligation_id,
        );
        const mou = await mouModel.getMOUById(reminder.mou_id);

        if (!obligation || !mou) continue;

        const contact = await contactModel.getPrimaryContactByParty(
          obligation.responsible_party_id,
        );

        // Look up user preferences for quiet hours / channel toggles
        const adminUserId = mou.tenant_id
          ? await getTenantAdminUserId(mou.tenant_id)
          : null;
        const preferences = adminUserId
          ? await getPreferences(adminUserId)
          : undefined;

        const daysUntilDue = Math.ceil(
          (new Date(obligation.due_date).getTime() - Date.now()) /
            (1000 * 60 * 60 * 24),
        );
        const urgency = daysUntilDue <= 3
          ? "critical"
          : daysUntilDue <= 7
          ? "warning"
          : "info";

        const result = await dispatchNotification(
          ["email", "sms", "in_app"],
          {
            userId: obligation.responsible_party_id,
            title: daysUntilDue <= 0
              ? `OVERDUE: ${obligation.title}`
              : `Due in ${daysUntilDue}d: ${obligation.title}`,
            body: `${mou.reference_no} — ${obligation.title}\nDue: ${
              new Date(obligation.due_date).toLocaleDateString()
            }\n${obligation.description}`,
            type: urgency,
            entityType: "obligation",
            entityId: obligation.obligation_id,
          },
          {
            email: contact?.email ?? undefined,
            phone: contact?.phone ?? undefined,
            preferences,
          },
        );

        const success = result.email || result.sms || result.inApp;

        if (success) {
          await reminderModel.updateReminderStatus(
            reminder.reminder_id,
            "Sent",
          );
          log.info(`Retry successful for: ${obligation.title}`);
        } else {
          await reminderModel.retryFailedReminder(reminder.reminder_id);
          log.warn(`Retrying next cycle for: ${obligation.title}`);
        }
      } catch (err) {
        log.error(`Error retrying reminder:`, err);
      }
    }
  } catch (error) {
    log.error("Error in retryFailedReminders:", error);
  }
}

/**
 * Task 4: Monitor overdue obligations, update status, and escalate notifications
 */
async function checkOverdueObligations() {
  try {
    const overdue = await obligationModel.getOverdueObligations();
    log.info(`Found ${overdue.length} overdue obligations`);

    for (const obligation of overdue) {
      if (obligation.status !== "Overdue") {
        try {
          await obligationModel.updateObligationStatus(
            obligation.obligation_id,
            "Overdue",
            "Automatically marked as overdue by system",
          );
          log.info(`Marked overdue: ${obligation.title}`);

          // Send escalation notification to responsible party
          if (obligation.responsible_party_id && obligation.mou_id) {
            try {
              await dispatchNotification(
                ["email", "sms", "in_app"],
                {
                  userId: obligation.responsible_party_id,
                  title: "⚠️ Obligation Overdue",
                  body: `Obligation "${obligation.title}" is now overdue. Due date was ${new Date(obligation.due_date).toLocaleDateString()}.`,
                  type: "warning",
                  entityType: "obligation",
                  entityId: obligation.obligation_id,
                },
              );
              log.info(`Sent overdue escalation for: ${obligation.title}`);
            } catch (notifyErr) {
              log.error(`Failed to send overdue notification for ${obligation.obligation_id}:`, notifyErr);
            }
          }
        } catch (err) {
          log.error(
            `Error updating obligation ${obligation.obligation_id}:`,
            err,
          );
        }
      }
    }
  } catch (error) {
    log.error("Error checking overdue obligations:", error);
  }
}

/**
 * Task 6: Auto-expire MOUs that have passed their signing deadline
 */
async function checkExpiredSigningDeadlines() {
  try {
    // Find MOUs in Pending Approval with expired signing deadlines
    const expiredMOUs = await queryObject<{ mou_id: string; reference_no: string; title: string; signing_deadline: string }>(
      `SELECT mou_id, reference_no, title, signing_deadline::text
       FROM mous
       WHERE status = 'Pending Approval'
       AND signing_deadline IS NOT NULL
       AND signing_deadline < CURRENT_TIMESTAMP`,
    );

    log.info(`Found ${expiredMOUs.length} MOUs with expired signing deadlines`);

    for (const mou of expiredMOUs) {
      try {
        await mouModel.updateMOU(mou.mou_id, { status: "Expired" as never });
        log.info(`Auto-expired MOU ${mou.reference_no} (${mou.title}) - signing deadline was ${mou.signing_deadline}`);

        // Notify all parties
        const parties = await queryObject<{ name: string }>(
          `SELECT p.name FROM parties p
           JOIN mou_parties mp ON mp.party_id = p.party_id
           WHERE mp.mou_id = $1`,
          [mou.mou_id],
        );

        for (const party of parties) {
          await dispatchNotification(
            ["email", "sms", "in_app"],
            {
              userId: party.name,
              title: "MOU Expired - Signing Deadline Passed",
              body: `The MOU "${mou.title}" (${mou.reference_no}) has expired because the signing deadline of ${new Date(mou.signing_deadline).toLocaleDateString()} has passed.`,
              type: "warning",
              entityType: "mou",
              entityId: mou.mou_id,
            },
          );
        }
      } catch (err) {
        log.error(`Error auto-expiring MOU ${mou.mou_id}:`, err);
      }
    }
  } catch (error) {
    log.error("Error checking signing deadlines:", error);
  }
}

/**
 * Task 7: Notify MOU creators about expired invites
 */
async function checkExpiredInvites() {
  try {
    // Find expired invites that haven't been notified about
    const expiredInvites = await queryObject<{
      mou_id: string;
      reference_no: string;
      title: string;
      invited_by: string;
      party_name: string;
      created_at: string;
    }>(
      `SELECT it.mou_id, m.reference_no, m.title, it.invited_by,
              p.name as party_name, it.created_at::text
       FROM invite_tokens it
       JOIN mous m ON m.mou_id = it.mou_id
       JOIN parties p ON p.party_id = it.party_id
       WHERE it.expires_at < CURRENT_TIMESTAMP
       AND it.status != 'expired'
       AND it.notified_of_expiry IS NULL`,
    );

    log.info(`Found ${expiredInvites.length} expired invites to notify about`);

    for (const invite of expiredInvites) {
      try {
        // Mark as notified
        await queryObject(
          `UPDATE invite_tokens SET notified_of_expiry = CURRENT_TIMESTAMP, status = 'expired'
           WHERE mou_id = $1 AND invited_by = $2 AND expires_at < CURRENT_TIMESTAMP AND notified_of_expiry IS NULL`,
          [invite.mou_id, invite.invited_by],
        );

        // Notify the creator
        await dispatchNotification(
          ["email", "in_app"],
          {
            userId: invite.invited_by,
            title: "⏰ Invite Expired",
            body: `The invite to ${invite.party_name} for MOU "${invite.title}" (${invite.reference_no}) has expired. Consider resending the invite.`,
            type: "warning",
            entityType: "mou",
            entityId: invite.mou_id,
          },
        );
        log.info(`Notified creator about expired invite for ${invite.party_name}`);
      } catch (err) {
        log.error(`Error notifying about expired invite:`, err);
      }
    }
  } catch (error) {
    log.error("Error checking expired invites:", error);
  }
}

export function startScheduler() {
  log.info("Starting MOU-Guru Phase 3 Autonomous Reminder Scheduler...");
  runCronTasks();
}

export function stopScheduler() {
  isShuttingDown = true;
  if (schedulerTimer !== undefined) {
    clearTimeout(schedulerTimer);
    schedulerTimer = undefined;
  }
}

// Export for testing
export { runCronTasks };
