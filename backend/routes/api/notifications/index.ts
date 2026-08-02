import { Handlers } from "$fresh/server.ts";
import { authenticateRequest } from "../../../../utils/auth_helpers.ts";
import {
  deleteAllNotifications,
  getNotificationsForUser,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../../../database/models/notification.ts";

export const handler: Handlers = {
  async GET(req) {
    try {
      const decoded = await authenticateRequest(req);
      if (!decoded?.user_id) {
        return new Response("Unauthorized", { status: 401 });
      }

      const notifications = await getNotificationsForUser(decoded.user_id, 50);

      return new Response(JSON.stringify({ success: true, notifications }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("Failed to fetch notifications", err);
      return new Response("Internal Error", { status: 500 });
    }
  },

  async PUT(req) {
    try {
      const decoded = await authenticateRequest(req);
      if (!decoded?.user_id) {
        return new Response("Unauthorized", { status: 401 });
      }

      const { notification_id, action } = await req.json();

      if (action === "mark_all_read") {
        await markAllNotificationsRead(decoded.user_id);
      } else if (action === "mark_read" && notification_id) {
        await markNotificationRead(notification_id, decoded.user_id);
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("Failed to update notification", err);
      return new Response("Internal Error", { status: 500 });
    }
  },

  async DELETE(req) {
    try {
      const decoded = await authenticateRequest(req);
      if (!decoded?.user_id) {
        return new Response("Unauthorized", { status: 401 });
      }

      const url = new URL(req.url);
      const action = url.searchParams.get("action");

      if (action === "clear_all") {
        await deleteAllNotifications(decoded.user_id);
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("Failed to delete notifications", err);
      return new Response("Internal Error", { status: 500 });
    }
  },
};
