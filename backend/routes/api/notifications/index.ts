import { Handlers } from "$fresh/server.ts";
import { queryObject } from "../../../../database/connection.ts";
import { verifyJWT } from "../../../../utils/auth.ts";

export const handler: Handlers = {
  async GET(req) {
    try {
      const authHeader = req.headers.get("Authorization");
      let token: string | null = null;
      if (authHeader?.startsWith("Bearer ")) {
        token = authHeader.substring(7);
      } else {
        const cookies = req.headers.get("cookie") || "";
        const tokenMatch = cookies.match(/auth_token=([^;]+)/);
        token = tokenMatch ? tokenMatch[1] : null;
      }

      if (!token) return new Response("Unauthorized", { status: 401 });
      const decoded = await verifyJWT(token);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const notifications = await queryObject(
        `SELECT notification_id, title, body, type, entity_type, entity_id, is_read, created_at 
         FROM notifications 
         WHERE user_id = $1 
         ORDER BY created_at DESC 
         LIMIT 50`,
        [decoded.user_id],
      );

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
      const authHeader = req.headers.get("Authorization");
      let token: string | null = null;
      if (authHeader?.startsWith("Bearer ")) {
        token = authHeader.substring(7);
      } else {
        const cookies = req.headers.get("cookie") || "";
        const tokenMatch = cookies.match(/auth_token=([^;]+)/);
        token = tokenMatch ? tokenMatch[1] : null;
      }

      if (!token) return new Response("Unauthorized", { status: 401 });
      const decoded = await verifyJWT(token);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const { notification_id, action } = await req.json();

      if (action === "mark_all_read") {
        await queryObject(
          `UPDATE notifications SET is_read = TRUE WHERE user_id = $1`,
          [decoded.user_id],
        );
      } else if (action === "mark_read" && notification_id) {
        await queryObject(
          `UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND notification_id = $2`,
          [decoded.user_id, notification_id],
        );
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
      const authHeader = req.headers.get("Authorization");
      let token: string | null = null;
      if (authHeader?.startsWith("Bearer ")) {
        token = authHeader.substring(7);
      } else {
        const cookies = req.headers.get("cookie") || "";
        const tokenMatch = cookies.match(/auth_token=([^;]+)/);
        token = tokenMatch ? tokenMatch[1] : null;
      }

      if (!token) return new Response("Unauthorized", { status: 401 });
      const decoded = await verifyJWT(token);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const url = new URL(req.url);
      const action = url.searchParams.get("action");

      if (action === "clear_all") {
        await queryObject(
          `DELETE FROM notifications WHERE user_id = $1`,
          [decoded.user_id],
        );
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
