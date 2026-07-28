// utils/reminders.ts
import { getConnection } from "../database/connection.ts";
import { createReminder, Reminder } from "../database/models/reminder.ts";

export async function createMOUExpiryReminders() {
  const conn = await getConnection();
  try {
    // Get MOUs expiring in the next 30 days without existing expiry reminders
    const result = await conn.queryObject<{ mou_id: string; end_date: Date }>(
      `SELECT m.mou_id, m.end_date
      FROM mous m
      LEFT JOIN reminders r ON m.mou_id = r.mou_id AND r.reminder_type = 'Expiry'
      WHERE m.status IN ('Active', 'Pending Approval')
      AND m.end_date BETWEEN now() AND now() + INTERVAL '30 days'
      AND r.reminder_id IS NULL`,
    );

    for (const row of result.rows) {
      const fireDate = new Date(row.end_date);
      fireDate.setDate(fireDate.getDate() - 7);

      await createReminder({
        obligation_id: "",
        mou_id: row.mou_id,
        recipient_contact_id: "",
        reminder_type: "in_app",
        scheduled_for: fireDate,
        status: "Scheduled",
        retry_count: 0,
        message_body:
          `MOU ${row.mou_id} expires on ${
            row.end_date.toISOString().split("T")[0]
          }. ` +
          "Please review and finalize before the expiry date.",
      });
    }
  } finally {
    conn.release();
  }
}
