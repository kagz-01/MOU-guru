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
  // GET /api/notifications — fetch notifications for current user
  async GET(req) {
    const cookies = req.headers.get("cookie");
    const token = cookies?.match(/auth_token=([^;]+)/)?.[1];
    if (!token) return new Response("Unauthorized", { status: 401 });

    const user = await verifyJWT(token) as unknown as
      | { user_id: string }
      | null;
    if (!user) return new Response("Unauthorized", { status: 401 });

    const url = new URL(req.url);
    const unread = url.searchParams.get("unread");
    const type = url.searchParams.get("type");
    const entityType = url.searchParams.get("entity_type");
    const limit = Number(url.searchParams.get("limit") ?? 50);

    try {
      const conditions = ["user_id = $1"];
      const values: Array<string | number> = [user.user_id];
      let index = 2;

      if (unread === "true") {
        conditions.push("is_read = FALSE");
      }
      if (type) {
        conditions.push(`type = $${index}`);
        values.push(type);
        index += 1;
      }
      if (entityType) {
        conditions.push(`entity_type = $${index}`);
        values.push(entityType);
        index += 1;
      }

      const query = `SELECT * FROM notifications
        WHERE ${conditions.join(" AND ")}
        ORDER BY created_at DESC
        LIMIT $${index}`;
      values.push(limit);

      const result = await queryObject<Notification>(query, values);
      const unreadCount = result.filter((n) => !n.is_read).length;

      const countsByType = await queryObject<{ type: string; count: number }>(
        `SELECT type, COUNT(*) as count FROM notifications WHERE user_id = $1 GROUP BY type`,
        [user.user_id],
      );

      const typeCounts = countsByType.reduce((acc, row) => {
        acc[row.type] = Number(row.count);
        return acc;
      }, {} as Record<string, number>);

      return new Response(
        JSON.stringify({
          notifications: result,
          unread_count: unreadCount,
          total_count: result.length,
          counts_by_type: typeCounts,
        }),
        { headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("[Notifications API] GET failed:", err);
      return new Response(
        JSON.stringify({
          notifications: [],
          unread_count: 0,
          total_count: 0,
          counts_by_type: {},
        }),
        {
          headers: { "Content-Type": "application/json" },
        },
      );
    }
  },

  // PATCH /api/notifications — mark notifications as read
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
      const action = body?.action;

      if (action === "mark_all_read") {
        await execute(
          "UPDATE notifications SET is_read = TRUE WHERE user_id = $1",
          [user.user_id],
        );
      } else if (notificationId) {
        await execute(
          "UPDATE notifications SET is_read = TRUE WHERE notification_id = $1 AND user_id = $2",
          [notificationId, user.user_id],
        );
      } else {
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

  // DELETE /api/notifications — delete notifications for current user
  async DELETE(req) {
    const cookies = req.headers.get("cookie");
    const token = cookies?.match(/auth_token=([^;]+)/)?.[1];
    if (!token) return new Response("Unauthorized", { status: 401 });

    const user = await verifyJWT(token) as unknown as
      | { user_id: string }
      | null;
    if (!user) return new Response("Unauthorized", { status: 401 });

    try {
      const url = new URL(req.url);
      const notificationId = url.searchParams.get("notification_id");

      if (notificationId) {
        await execute(
          "DELETE FROM notifications WHERE notification_id = $1 AND user_id = $2",
          [notificationId, user.user_id],
        );
      } else {
        await execute(
          "DELETE FROM notifications WHERE user_id = $1",
          [user.user_id],
        );
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("[Notifications API] DELETE failed:", err);
      return new Response("Internal Error", { status: 500 });
    }
  },
};
