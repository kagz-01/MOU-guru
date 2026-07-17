import { Handlers } from "$fresh/server.ts";
import { execute, queryObject } from "../../../../../database/connection.ts";

export const handler: Handlers = {
  async GET(_, ctx) {
    const { id } = ctx.params;
    try {
      const comments = await queryObject(
        `
        SELECT c.*, u.full_name as user_name 
        FROM mou_comments c 
        JOIN app_users u ON c.user_id = u.user_id 
        WHERE c.mou_id = $1 
        ORDER BY c.created_at DESC
      `,
        [id],
      );

      return new Response(JSON.stringify(comments), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("Failed to fetch comments", err);
      return new Response(JSON.stringify([]), {
        headers: { "Content-Type": "application/json" },
      });
    }
  },

  async POST(req, ctx) {
    const { id } = ctx.params;
    try {
      const { text, clause_reference, user_id } = await req.json();

      // Basic validation
      if (!text || !user_id) {
        return new Response("Missing required fields", { status: 400 });
      }

      await execute(
        `
        INSERT INTO mou_comments (mou_id, user_id, comment_text, clause_reference)
        VALUES ($1, $2, $3, $4)
      `,
        [id, user_id, text, clause_reference || "general"],
      );

      return new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("Failed to post comment", err);
      return new Response("Internal Error", { status: 500 });
    }
  },
};
