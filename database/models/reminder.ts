// db/models/reminder.ts
// Phase 3: Autonomous Reminders & Notifications
import { getConnection } from "../connection.ts";

export type Reminder = {
  reminder_id: string; // UUID
  obligation_id: string; // UUID
  mou_id: string; // UUID
  recipient_contact_id: string; // UUID
  reminder_type: "email" | "slack" | "sms" | "in_app" | "google_calendar";
  scheduled_for: Date;
  sent_at?: Date;
  read_at?: Date;
  message_template?: string;
  message_body?: string;
  status: "Scheduled" | "Sent" | "Failed" | "Cancelled";
  retry_count: number;
  error_message?: string;
  created_at: Date;
};

export async function createReminder(
  reminder: Omit<Reminder, "reminder_id" | "created_at">,
): Promise<Reminder> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      INSERT INTO reminders (
        obligation_id, mou_id, recipient_contact_id, reminder_type,
        scheduled_for, message_template, message_body, status, retry_count
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
      `,
      [
        reminder.obligation_id,
        reminder.mou_id,
        reminder.recipient_contact_id,
        reminder.reminder_type,
        reminder.scheduled_for,
        reminder.message_template,
        reminder.message_body,
        reminder.status,
        reminder.retry_count,
      ],
    );
    return result.rows[0] as Reminder;
  } finally {
    conn.release();
  }
}

export async function getScheduledReminders(): Promise<Reminder[]> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT * FROM reminders
      WHERE status = 'Scheduled'
      AND scheduled_for <= CURRENT_TIMESTAMP
      ORDER BY scheduled_for ASC
      `,
    );
    return result.rows as Reminder[];
  } finally {
    conn.release();
  }
}

export async function getFailedReminders(): Promise<Reminder[]> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT * FROM reminders
      WHERE status = 'Failed'
      AND retry_count < 3
      ORDER BY created_at ASC
      `,
    );
    return result.rows as Reminder[];
  } finally {
    conn.release();
  }
}

export async function getRemindersByObligation(
  obligationId: string,
): Promise<Reminder[]> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT * FROM reminders
      WHERE obligation_id = $1
      ORDER BY created_at DESC
      `,
      [obligationId],
    );
    return result.rows as Reminder[];
  } finally {
    conn.release();
  }
}

export async function updateReminderStatus(
  reminderId: string,
  status: Reminder["status"],
  errorMessage?: string,
): Promise<Reminder> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      UPDATE reminders
      SET status = $2,
          sent_at = CASE WHEN $2 = 'Sent' THEN CURRENT_TIMESTAMP ELSE sent_at END,
          error_message = $3
      WHERE reminder_id = $1
      RETURNING *
      `,
      [reminderId, status, errorMessage],
    );
    return result.rows[0] as Reminder;
  } finally {
    conn.release();
  }
}

export async function retryFailedReminder(
  reminderId: string,
): Promise<Reminder> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      UPDATE reminders
      SET retry_count = retry_count + 1,
          status = 'Scheduled',
          error_message = NULL,
          scheduled_for = CURRENT_TIMESTAMP
      WHERE reminder_id = $1
      RETURNING *
      `,
      [reminderId],
    );
    return result.rows[0] as Reminder;
  } finally {
    conn.release();
  }
}

export async function markReminderAsRead(
  reminderId: string,
): Promise<Reminder> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      UPDATE reminders
      SET read_at = CURRENT_TIMESTAMP
      WHERE reminder_id = $1
      RETURNING *
      `,
      [reminderId],
    );
    return result.rows[0] as Reminder;
  } finally {
    conn.release();
  }
}

export async function deleteOldReminders(daysOld: number): Promise<number> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      DELETE FROM reminders
      WHERE status IN ('Sent', 'Failed', 'Cancelled')
      AND created_at < CURRENT_TIMESTAMP - (INTERVAL '1 day' * $1::integer)
      `,
      [daysOld],
    );
    return result.rowCount || 0;
  } finally {
    conn.release();
  }
}
