import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { requireMOUAccess } from "../../../../../utils/mou_guard.ts";
import { broadcastMouEvent } from "../../../../services/sse_bus.ts";
import { getConnection } from "../../../../../database/connection.ts";

const ALLOWED_EMOJIS = new Set([
  "👍",
  "👎",
  "❤️",
  "🔥",
  "✅",
  "❌",
  "💡",
  "❓",
  "🚀",
  "⚠️",
  "🎯",
  "📝",
  "👀",
  "🔒",
  "📎",
  "🏷️",
]);

export const handler: Handlers = {
  async POST(req, ctx) {
    const { id: mouId } = ctx.params;
    try {
      const cookies = req.headers.get("cookie") || "";
      const tokenMatch = cookies.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;
      if (!token) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }
      const decoded = await verifyJWT(token);
      if (!decoded?.tenant_id || !decoded.user_id) {
        return new Response(JSON.stringify({ error: "Invalid token" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }
      const tenantId = decoded.tenant_id as string;
      const userId = decoded.user_id as string;

      const access = await requireMOUAccess(mouId, tenantId);
      if ("error" in access) return access.error;

      const body = await req.json();
      const commentId = String(body.comment_id || "");
      const emoji = String(body.emoji || "");
      const action = String(body.action || "toggle");

      if (!commentId || !emoji) {
        return new Response(
          JSON.stringify({ error: "comment_id and emoji required" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }
      if (!ALLOWED_EMOJIS.has(emoji)) {
        return new Response(
          JSON.stringify({ error: "Emoji not allowed" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      const conn = await getConnection();
      try {
        if (action === "toggle") {
          await conn.queryObject(
            `DELETE FROM comment_reactions
             WHERE comment_id = $1 AND user_id = $2 AND emoji = $3`,
            [commentId, userId, emoji],
          );
        } else {
          await conn.queryObject(
            `INSERT INTO comment_reactions (comment_id, user_id, emoji)
             VALUES ($1, $2, $3)
             ON CONFLICT (comment_id, user_id, emoji) DO NOTHING`,
            [commentId, userId, emoji],
          );
        }
      } finally {
        conn.release();
      }

      broadcastMouEvent(mouId, {
        type: "chat_message",
        comment_id: commentId,
        comment_text: "",
        author_party_id: null,
        created_at: new Date().toISOString(),
        party_name: decoded.name || "User",
        _reaction: { comment_id: commentId, emoji, action, user_id: userId },
      });

      return new Response(
        JSON.stringify({ success: true, action }),
        { headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("Failed to update reaction", err);
      return new Response(
        JSON.stringify({ error: "Internal error" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};
