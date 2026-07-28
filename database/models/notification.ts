// database/models/notification.ts
// In-app notification model for MOU-Guru platform events
import { execute, queryObject } from "../connection.ts";

export type NotificationType =
  | "mou_invite"
  | "mou_signed"
  | "mou_finalized"
  | "mou_amended";

export type Notification = {
  notification_id: string;
  recipient_user_id: string;
  sender_user_id: string | null;
  type: NotificationType;
  title: string;
  body: string;
  action_url: string | null;
  is_read: boolean;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

// In-memory fallback for mock/test environments
const notificationsCache = new Map<string, Notification>();

export async function createNotification(
  notification: Omit<Notification, "notification_id" | "created_at">,
): Promise<Notification> {
  const record: Notification = {
    notification_id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
    ...notification,
  };

  try {
    await execute(
      `INSERT INTO notifications (
        notification_id, recipient_user_id, sender_user_id, type,
        title, body, action_url, is_read, metadata, created_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        record.notification_id,
        record.recipient_user_id,
        record.sender_user_id,
        record.type,
        record.title,
        record.body,
        record.action_url,
        record.is_read,
        record.metadata ? JSON.stringify(record.metadata) : null,
        record.created_at,
      ],
    );
  } catch (_) {
    // DB may not be available; use in-memory fallback
  }

  notificationsCache.set(record.notification_id, record);
  return record;
}

export async function getNotificationsForUser(
  userId: string,
  limit = 20,
): Promise<Notification[]> {
  try {
    const rows = await queryObject<Notification>(
      `SELECT notification_id, recipient_user_id, sender_user_id, type,
              title, body, action_url, is_read, metadata, created_at
       FROM notifications
       WHERE recipient_user_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [userId, limit],
    );
    return rows;
  } catch (_) {
    // fallback to cache
  }
  return Array.from(notificationsCache.values())
    .filter((n) => n.recipient_user_id === userId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit);
}

export async function markNotificationRead(
  notificationId: string,
): Promise<void> {
  try {
    await execute(
      `UPDATE notifications SET is_read = true WHERE notification_id = $1`,
      [notificationId],
    );
  } catch (_) {
    // fallback
  }
  const cached = notificationsCache.get(notificationId);
  if (cached) {
    notificationsCache.set(notificationId, { ...cached, is_read: true });
  }
}
