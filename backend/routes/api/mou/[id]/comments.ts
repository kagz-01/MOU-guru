import { Handlers } from "$fresh/server.ts";
import { execute, queryObject } from "../../../../../database/connection.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { broadcastMouEvent } from "../../../../services/sse_bus.ts";
import { requireMOUAccess } from "../../../../../utils/mou_guard.ts";

export const handler: Handlers = {
  async GET(req, ctx) {
    const { id: mouId } = ctx.params;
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

      if (!token) {
        return new Response(
          JSON.stringify({ error: "Missing authorization" }),
          { status: 401 },
        );
      }

      const decoded = await verifyJWT(token);
      if (!decoded) {
        return new Response(JSON.stringify({ error: "Invalid token" }), {
          status: 401,
        });
      }

      // Verify tenant ownership
      const tenantId = (decoded as { tenant_id: string }).tenant_id;
      const access = await requireMOUAccess(mouId, tenantId);
      if ("error" in access) return access.error;

      const url = new URL(req.url);
      const partyIdParam = url.searchParams.get("party_id");
      const partyId = partyIdParam ? parseInt(partyIdParam) : null;

      const comments = await queryObject(
        `
        SELECT 
          c.comment_id, c.mou_id, c.user_id, c.author_party_id, c.parent_comment_id, 
          c.recipient_party_ids, c.clause_reference, c.comment_text, c.created_at,
          u.full_name as author_name
        FROM mou_comments c
        JOIN app_users u ON c.user_id = u.user_id
        WHERE c.mou_id = $1
        ORDER BY c.created_at ASC
      `,
        [mouId],
      );

      // Filter in memory for strict privacy
      const filteredComments = comments.filter((c: any) => {
        if (!c.recipient_party_ids) return true; // Global
        if (partyId && c.author_party_id === partyId) return true; // Sent by me
        if (
          partyId && Array.isArray(c.recipient_party_ids) &&
          c.recipient_party_ids.includes(partyId)
        ) return true; // Received by me
        return false; // Hidden from everyone else (strict no god mode)
      });

      return new Response(JSON.stringify(filteredComments), {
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
    const { id: mouId } = ctx.params;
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

      const {
        text,
        clause_reference,
        author_party_id,
        parent_comment_id,
        recipient_party_ids,
      } = await req.json();

      if (!text) {
        return new Response("Missing required fields", { status: 400 });
      }

      const recps = recipient_party_ids && recipient_party_ids.length > 0
        ? JSON.stringify(recipient_party_ids)
        : null;

      const res = await queryObject(
        `
        INSERT INTO mou_comments (
          mou_id, user_id, author_party_id, parent_comment_id, 
          recipient_party_ids, clause_reference, comment_text
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING comment_id, created_at
      `,
        [
          mouId,
          decoded.user_id,
          author_party_id || null,
          parent_comment_id || null,
          recps,
          clause_reference || null,
          text,
        ],
      );

      const newComment = res[0] as { comment_id: string; created_at: string };

      // Broadcast via SSE to connected viewers
      broadcastMouEvent(mouId, {
        type: "chat_message",
        party_id: author_party_id, // Who sent it
        comment_id: newComment.comment_id,
        comment_text: text,
        author_party_id,
        recipient_party_ids: recipient_party_ids || null,
        clause: clause_reference,
        created_at: newComment.created_at,
        party_name: decoded.name || "User",
      });

      return new Response(
        JSON.stringify({ success: true, comment_id: newComment.comment_id }),
        {
          headers: { "Content-Type": "application/json" },
        },
      );
    } catch (err) {
      console.error("Failed to post comment", err);
      return new Response("Internal Error", { status: 500 });
    }
  },
};
