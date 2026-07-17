// automation/cron/scheduler.ts
// Phase 3: Autonomous Obligation & Reminder Scheduler
import * as obligationModel from "../../database/models/obligation.ts";
import * as reminderModel from "../../database/models/reminder.ts";
import * as mouModel from "../../database/models/mou.ts";
import { sendReminderNotification } from "../../utils/notifications.ts";
import { runEngineCycle } from "../../backend/engine/orchestrator.ts";

// Run every 6 hours
const INTERVAL_MS = 6 * 60 * 60 * 1000;

async function runCronTasks() {
  console.log(
    "\n🕐 Starting automated cron tasks at:",
    new Date().toISOString(),
  );

  try {
    // Task 1: Create reminders for upcoming obligations
    console.log("📅 Task 1: Creating reminders for upcoming obligations...");
    await createUpcomingObligationReminders();

    // Task 2: Send scheduled reminders
    console.log("📧 Task 2: Sending scheduled reminders...");
    await sendScheduledReminders();

    // Task 3: Retry failed reminders
    console.log("🔄 Task 3: Retrying failed reminders...");
    await retryFailedReminders();

    // Task 4: Check for overdue obligations
    console.log("⚠️ Task 4: Checking for overdue obligations...");
    await checkOverdueObligations();

    // Task 5: Clean up old reminders
    console.log("🧹 Task 5: Cleaning up old processed reminders...");
    await reminderModel.deleteOldReminders(30);

    // Task 6: Trigger MOU-GAE (Autonomous Engine)
    console.log("🤖 Task 6: Waking up MOU-GAE Autonomous Operatives...");
    await runEngineCycle();

    console.log("✅ All cron tasks completed successfully\n");
  } catch (error) {
    console.error("❌ Error in cron tasks:", error);
  }

  // Schedule the next run
  setTimeout(runCronTasks, INTERVAL_MS);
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
    console.log(`  Found ${obligations.length} upcoming obligations`);

    for (const obligation of obligations) {
      // Check if reminder already exists for this obligation
      const existingReminders = await reminderModel.getRemindersByObligation(
        obligation.obligation_id,
      );
      const hasScheduledReminder = existingReminders.some(
        (r) => r.status === "Scheduled",
      );

      if (!hasScheduledReminder) {
        // Get contact for the responsible party
        // For now, we'll create a generic reminder
        // In a real app, you'd fetch the contact from the party
        const scheduledFor = new Date(obligation.due_date);
        scheduledFor.setDate(
          scheduledFor.getDate() - (obligation.reminder_days_before || 7),
        );

        // Only create if scheduled date is in the future
        if (scheduledFor > new Date()) {
          try {
            await reminderModel.createReminder({
              obligation_id: obligation.obligation_id,
              mou_id: obligation.mou_id,
              recipient_contact_id: "00000000-0000-0000-0000-000000000000", // Placeholder - would get real contact
              reminder_type: "email",
              scheduled_for: scheduledFor,
              message_template: "obligation_reminder",
              message_body: `Reminder: ${obligation.title} is due on ${
                new Date(obligation.due_date).toLocaleDateString()
              }`,
              status: "Scheduled",
              retry_count: 0,
            });
            console.log(
              `  ✓ Created reminder for obligation: ${obligation.title}`,
            );
          } catch (err) {
            console.error(
              `  ✗ Failed to create reminder for ${obligation.title}:`,
              err,
            );
          }
        }
      }
    }
  } catch (error) {
    console.error("  Error creating upcoming obligation reminders:", error);
  }
}

/**
 * Task 2: Send all scheduled reminders that are due
 */
async function sendScheduledReminders() {
  try {
    const scheduledReminders = await reminderModel.getScheduledReminders();
    console.log(`  Found ${scheduledReminders.length} reminders to send`);

    for (const reminder of scheduledReminders) {
      try {
        const obligation = await obligationModel.getObligationById(
          reminder.obligation_id,
        );
        const mou = await mouModel.getMOUById(reminder.mou_id);

        if (!obligation || !mou) {
          console.log(
            `  ⚠️  Missing obligation or MOU for reminder ${reminder.reminder_id}`,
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
          console.log(`  ✓ Sent reminder for: ${obligation.title}`);
        } else {
          // Mark as failed but don't give up immediately
          await reminderModel.updateReminderStatus(
            reminder.reminder_id,
            "Failed",
            "Initial send attempt failed",
          );
          console.log(`  ✗ Failed to send reminder for: ${obligation.title}`);
        }
      } catch (err) {
        console.error(`  Error sending reminder:`, err);
      }
    }
  } catch (error) {
    console.error("  Error in sendScheduledReminders:", error);
  }
}

/**
 * Task 3: Retry failed reminders (max 3 attempts)
 */
async function retryFailedReminders() {
  try {
    const failedReminders = await reminderModel.getFailedReminders();
    console.log(`  Found ${failedReminders.length} failed reminders to retry`);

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
          console.log(`  ✓ Retry successful for: ${obligation.title}`);
        } else {
          // Retry again next time
          await reminderModel.retryFailedReminder(reminder.reminder_id);
          console.log(`  ⟳ Retrying next cycle for: ${obligation.title}`);
        }
      } catch (err) {
        console.error(`  Error retrying reminder:`, err);
      }
    }
  } catch (error) {
    console.error("  Error in retryFailedReminders:", error);
  }
}

/**
 * Task 4: Monitor overdue obligations and update their status
 */
async function checkOverdueObligations() {
  try {
    const overdue = await obligationModel.getOverdueObligations();
    console.log(`  Found ${overdue.length} overdue obligations`);

    for (const obligation of overdue) {
      if (obligation.status !== "Overdue") {
        try {
          await obligationModel.updateObligationStatus(
            obligation.obligation_id,
            "Overdue",
            "Automatically marked as overdue by system",
          );
          console.log(`  ⚠️  Marked overdue: ${obligation.title}`);
        } catch (err) {
          console.error(
            `  Error updating obligation ${obligation.obligation_id}:`,
            err,
          );
        }
      }
    }
  } catch (error) {
    console.error("  Error checking overdue obligations:", error);
  }
}

// Start the cron job immediately
console.log("🚀 Starting MOU-Guru Phase 3 Autonomous Reminder Scheduler...");
runCronTasks();

// Export for testing
export { runCronTasks };
