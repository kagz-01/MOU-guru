// automation/cron/scheduler.ts
// Phase 3: Autonomous Obligation & Reminder Scheduler
import * as obligationModel from "../../database/models/obligation.ts";
import * as reminderModel from "../../database/models/reminder.ts";
import * as contactModel from "../../database/models/contact.ts";
import * as mouModel from "../../database/models/mou.ts";
import { sendReminderNotification } from "../../utils/notifications.ts";
import { runEngineCycle } from "../../backend/engine/orchestrator.ts";
import { createLogger } from "../../utils/logger.ts";

const ENABLE_GOOGLE_CALENDAR_REMINDERS = true;

const log = createLogger("Scheduler");

// Run every 6 hours
const INTERVAL_MS = 6 * 60 * 60 * 1000;
let schedulerTimer: ReturnType<typeof setTimeout> | undefined;
let isShuttingDown = false;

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

    // Task 6: Trigger MOU-GAE (Autonomous Engine)
    log.info("Task 6: Waking up MOU-GAE Autonomous Operatives...");
    await runEngineCycle();

    log.info("All cron tasks completed successfully");
  } catch (error) {
    log.error("Error in cron tasks:", error);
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

        const reminderType = ENABLE_GOOGLE_CALENDAR_REMINDERS
          ? "google_calendar"
          : "email";

        if (scheduledFor > new Date()) {
          try {
            await reminderModel.createReminder({
              obligation_id: obligation.obligation_id,
              mou_id: obligation.mou_id,
              recipient_contact_id: recipientContact.contact_id,
              reminder_type: reminderType,
              scheduled_for: scheduledFor,
              message_template: "obligation_reminder",
              message_body: `Reminder: ${obligation.title} is due on ${
                new Date(obligation.due_date).toLocaleDateString()
              }`,
              status: "Scheduled",
              retry_count: 0,
            });
            log.info(
              `Created ${reminderType} reminder for obligation: ${obligation.title}`,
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

        // Send notification based on reminder type
        const success = await sendReminderNotification(
          reminder,
          obligation,
          mou,
        );

        if (success) {
          // Mark as sent
          await reminderModel.updateReminderStatus(
            reminder.reminder_id,
            "Sent",
          );
          log.info(`Sent reminder for: ${obligation.title}`);
        } else {
          // Mark as failed but don't give up immediately
          await reminderModel.updateReminderStatus(
            reminder.reminder_id,
            "Failed",
            "Initial send attempt failed",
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

        // Retry sending
        const success = await sendReminderNotification(
          reminder,
          obligation,
          mou,
        );

        if (success) {
          await reminderModel.updateReminderStatus(
            reminder.reminder_id,
            "Sent",
          );
          log.info(`Retry successful for: ${obligation.title}`);
        } else {
          // Retry again next time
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
 * Task 4: Monitor overdue obligations and update their status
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

// Start the cron job immediately
log.info("Starting MOU-Guru Phase 3 Autonomous Reminder Scheduler...");
runCronTasks();

export function stopScheduler() {
  isShuttingDown = true;
  if (schedulerTimer !== undefined) {
    clearTimeout(schedulerTimer);
    schedulerTimer = undefined;
  }
}

// Export for testing
export { runCronTasks };
