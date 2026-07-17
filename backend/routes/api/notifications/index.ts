import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../utils/auth.ts";
import { execute, queryObject } from "../../../../database/connection.ts";

type Notification = {
  notification_id: string;
  title: string;
  body: string;
  type: string;
  entity_type: string | null;
  entity_id: string | null;
  is_read: boolean;
  created_at: string;
};

export const handler: Handlers = {
  // GET /api/notifications — fetch unread notifications for current user
  async GET(req) {
    const cookies = req.headers.get("cookie");
    const token = cookies?.match(/auth_token=([^;]+)/)?.[1];
    if (!token) return new Response("Unauthorized", { status: 401 });

    const user = await verifyJWT(token) as unknown as
      | { user_id: string }
      | null;
    if (!user) return new Response("Unauthorized", { status: 401 });

    try {
      const result = await queryObject<Notification>(
        `SELECT * FROM notifications 
         WHERE user_id = $1 
         ORDER BY created_at DESC 
         LIMIT 50`,
        [user.user_id],
      );

      const unreadCount = result.filter((n) => !n.is_read).length;

      return new Response(
        JSON.stringify({ notifications: result, unread_count: unreadCount }),
        { headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("[Notifications API] GET failed:", err);
      return new Response(
        JSON.stringify({ notifications: [], unread_count: 0 }),
        {
          headers: { "Content-Type": "application/json" },
        },
      );
    }
  },

  // PATCH /api/notifications — mark all as read
  async PATCH(req) {
    const cookies = req.headers.get("cookie");
    const token = cookies?.match(/auth_token=([^;]+)/)?.[1];
    if (!token) return new Response("Unauthorized", { status: 401 });

    const user = await verifyJWT(token) as unknown as
      | { user_id: string }
      | null;
    if (!user) return new Response("Unauthorized", { status: 401 });

    try {
      const body = await req.json().catch(() => ({}));
      const notificationId = body?.notification_id;

      if (notificationId) {
        // Mark single notification as read
        await execute(
          "UPDATE notifications SET is_read = TRUE WHERE notification_id = $1 AND user_id = $2",
          [notificationId, user.user_id],
        );
      } else {
        // Mark all as read
        await execute(
          "UPDATE notifications SET is_read = TRUE WHERE user_id = $1",
          [user.user_id],
        );
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("[Notifications API] PATCH failed:", err);
      return new Response("Internal Error", { status: 500 });
    }
  },
};
