// database/models/notification.ts
// In-app notification model for MOU-Guru platform events
import { execute, queryObject } from "../connection.ts";

export type NotificationType =
  | "mou_invite"
  | "mou_signed"
  | "mou_finalized"
  | "mou_amended"
  | "info"
  | "warning"
  | "critical";

export type Notification = {
  notification_id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  entity_type: string | null;
  entity_id: string | null;
  is_read: boolean;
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
        notification_id, user_id, type, title, body,
        entity_type, entity_id, is_read, created_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        record.notification_id,
        record.user_id,
        record.type,
        record.title,
        record.body,
        record.entity_type,
        record.entity_id,
        record.is_read,
        record.created_at,
      ],
    );
  } catch (_) {
    // DB may not be available; use in-memory fallback
  }

  notificationsCache.set(record.notification_id, record);
  return record;
}

/**
 * Dispatch an in-app notification to all parties in an MOU except the actor.
 */
export async function dispatchMouNotification(
  mouId: string,
  actorUserId: string,
  title: string,
  body: string,
  type: NotificationType,
  entityType: string,
  entityId: string,
): Promise<void> {
  try {
    const recipients = await queryObject(
      `SELECT DISTINCT c.user_id
       FROM parties pa
       JOIN contacts c ON c.party_id = pa.party_id
       WHERE pa.mou_id = $1 AND c.user_id IS NOT NULL AND c.user_id != $2`,
      [mouId, actorUserId],
    ) as { user_id: string }[];

    for (const r of recipients) {
      await createNotification({
        user_id: r.user_id,
        type,
        title,
        body,
        entity_type: entityType,
        entity_id: entityId,
        is_read: false,
      });
    }
  } catch (err) {
    console.error("Failed to dispatch notifications:", err);
  }
}

export async function getNotificationsForUser(
  userId: string,
  limit = 20,
): Promise<Notification[]> {
  try {
    const rows = await queryObject<Notification>(
      `SELECT notification_id, user_id, type, title, body,
              entity_type, entity_id, is_read, created_at
       FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [userId, limit],
    );
    return rows;
  } catch (_) {
    // fallback to cache
  }
  return Array.from(notificationsCache.values())
    .filter((n) => n.user_id === userId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit);
}

export async function markNotificationRead(
  notificationId: string,
  userId: string,
): Promise<void> {
  try {
    await execute(
      `UPDATE notifications SET is_read = true WHERE notification_id = $1 AND user_id = $2`,
      [notificationId, userId],
    );
  } catch (_) {
    // fallback
  }
  const cached = notificationsCache.get(notificationId);
  if (cached) {
    notificationsCache.set(notificationId, { ...cached, is_read: true });
  }
}

export async function markAllNotificationsRead(
  userId: string,
): Promise<void> {
  await execute(
    `UPDATE notifications SET is_read = true WHERE user_id = $1`,
    [userId],
  );
}

export async function deleteAllNotifications(userId: string): Promise<void> {
  await execute(
    `DELETE FROM notifications WHERE user_id = $1`,
    [userId],
  );
}
