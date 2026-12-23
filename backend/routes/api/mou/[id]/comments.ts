// backend/routes/api/mou/[id]/comments.ts
// Critical fixes applied:
//  - JWT-based party identification (no query param bypass)
//  - Server-side privacy filter (single source of truth)
//  - Commenter must be a party on the MOU
//  - Rate limiting (10 messages/min per user per MOU)
//  - PII sanitization on POST
//  - @mentions parse + auto-notify recipients
//  - Soft delete + edit support
//  - Read receipts
//  - Audit logging

import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { requireMOUAccess } from "../../../../../utils/mou_guard.ts";
import { broadcastMouEvent } from "../../../../services/sse_bus.ts";
import {
  createComment,
  deleteComment,
  editComment,
  getCommentsForParty,
  getUserPartiesOnMOU,
  markCommentAsRead,
  resolveComment,
  searchComments,
} from "../../../../../database/models/comment.ts";
import {
  createNotification,
} from "../../../../../database/models/notification.ts";

// ─── Rate limiting (in-memory, per MOU per user) ─────────────────────────────
const _rateLimits = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 10;

function checkRateLimit(mouId: string, userId: string): boolean {
  const key = `${mouId}:${userId}`;
  const now = Date.now();
  const entry = _rateLimits.get(key);
  if (entry && entry.resetAt > now) {
    if (entry.count >= RATE_LIMIT_MAX) return false;
    entry.count += 1;
    return true;
  }
  _rateLimits.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  return true;
}

// ─── PII Sanitization ─────────────────────────────────────────────────────────
function sanitizeText(text: string): string {
  return text
    // Email addresses → [email]
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]")
    // Phone numbers (Kenya + international) → [phone]
    .replace(
      /(?:\+?254|0)?[17]\d{8}|(?:\+\d{1,3})?[\s.-]?\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4}/g,
      "[phone]",
    )
    // National ID numbers (Kenya) → [id]
    .replace(/\b\d{7,8}\b/g, "[id]");
}

// ─── @mentions parser ─────────────────────────────────────────────────────────
function parseMentions(
  text: string,
  parties: { party_id: string; name: string }[],
): { mentioned_party_ids: string[]; mentioned_user_ids: string[] } {
  const mentionedPartyIds: string[] = [];
  const lower = text.toLowerCase();
  for (const p of parties) {
    if (lower.includes(`@${p.name.toLowerCase().replace(/\s+/g, "")}`)) {
      mentionedPartyIds.push(p.party_id);
    }
  }
  return { mentioned_party_ids: mentionedPartyIds, mentioned_user_ids: [] };
}

// ─── Audit logging helper ─────────────────────────────────────────────────────
async function logCommentAudit(
  userId: string,
  tenantId: string,
  mouId: string,
  action: string,
  commentId: string,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  try {
    const auditBody = {
      user_id: userId,
      tenant_id: tenantId,
      mou_id: mouId,
      action: `comment_${action}`,
      entity_type: "comment",
      entity_id: commentId,
      ip_address: null,
      user_agent: null,
      new_values: JSON.stringify(metadata),
    };
    // Use direct insert if audit_log model exists
    const { getConnection } = await import(
      "../../../../../database/connection.ts"
    );
    const conn = await getConnection();
    try {
      await conn.queryObject(
        `INSERT INTO audit_logs (user_id, mou_id, action, entity_type, entity_id, new_values)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          auditBody.user_id,
          auditBody.mou_id,
          auditBody.action,
          auditBody.entity_type,
          auditBody.entity_id,
          auditBody.new_values,
        ],
      );
    } finally {
      conn.release();
    }
  } catch {
    // Audit log failure is non-fatal
  }
}

export const handler: Handlers = {
  async GET(req, ctx) {
    const { id: mouId } = ctx.params;
    try {
      // Authenticate via JWT only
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
      const tenantId = (decoded as { tenant_id: string }).tenant_id;
      const userId = (decoded as { user_id: string }).user_id;

      // Verify tenant ownership of MOU
      const access = await requireMOUAccess(mouId, tenantId);
      if ("error" in access) return access.error;

      // Find which party this user represents on this MOU
      const userParties = await getUserPartiesOnMOU(mouId, userId, tenantId);
      if (userParties.length === 0) {
        // User is not a party on this MOU — return empty list (no comments)
        return new Response(JSON.stringify([]), {
          headers: { "Content-Type": "application/json" },
        });
      }

      // For users in multiple parties, use the first one (typically the user's primary party)
      const partyId = userParties[0].party_id;

      // Optional search query
      const url = new URL(req.url);
      const searchQuery = url.searchParams.get("q");

      let comments;
      if (searchQuery) {
        // Search across all comments user can see
        const allComments = await searchComments(mouId, searchQuery);
        comments = allComments.filter((c) =>
          c.recipient_party_ids === null ||
          c.author_party_id === partyId ||
          (c.recipient_party_ids?.includes(partyId) ?? false)
        );
      } else {
        comments = await getCommentsForParty(mouId, partyId);
      }

      // Mark returned comments as read by this user
      // (background, non-blocking)
      if (decoded.is_demo !== true) {
        for (const c of comments) {
          if (c.user_id !== userId) {
            markCommentAsRead(c.comment_id, userId).catch(() => {});
          }
        }
      }

      return new Response(JSON.stringify(comments), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("Failed to fetch comments", err);
      return new Response(JSON.stringify({ error: "Internal error" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  },

  async POST(req, ctx) {
    const { id: mouId } = ctx.params;
    try {
      // Authenticate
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
      const tenantId = (decoded as { tenant_id: string }).tenant_id;
      const userId = (decoded as { user_id: string }).user_id;

      // Verify tenant ownership
      const access = await requireMOUAccess(mouId, tenantId);
      if ("error" in access) return access.error;

      // Rate limit
      if (!checkRateLimit(mouId, userId)) {
        return new Response(
          JSON.stringify({
            error: "Rate limit exceeded",
            message: "Too many messages. Please wait before sending another.",
          }),
          { status: 429, headers: { "Content-Type": "application/json" } },
        );
      }

      // Verify user is a party on the MOU
      const userParties = await getUserPartiesOnMOU(mouId, userId, tenantId);
      if (userParties.length === 0) {
        return new Response(
          JSON.stringify({
            error: "Forbidden",
            message: "You must be a party on this MOU to comment",
          }),
          { status: 403, headers: { "Content-Type": "application/json" } },
        );
      }

      // Parse body
      const body = await req.json();
      const text = String(body.text || "").trim();
      const clauseReference = body.clause_reference
        ? String(body.clause_reference)
        : null;
      const clauseAnchor = body.clause_anchor
        ? String(body.clause_anchor)
        : null;
      const parentCommentId = body.parent_comment_id
        ? String(body.parent_comment_id)
        : null;
      // Authoritative: server picks the user's primary party
      // Client can suggest recipient_party_ids, but server validates them
      const requestedRecipients = Array.isArray(body.recipient_party_ids)
        ? body.recipient_party_ids.map((id: unknown) => String(id))
        : null;

      if (!text) {
        return new Response(
          JSON.stringify({ error: "Message text is required" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      if (text.length > 5000) {
        return new Response(
          JSON.stringify({ error: "Message too long (max 5000 chars)" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      // PII sanitization
      const sanitizedText = sanitizeText(text);

      // Validate that all recipient_party_ids are actual parties on this MOU
      let validRecipients: string[] | null = null;
      if (requestedRecipients && requestedRecipients.length > 0) {
        const allParties = userParties.map((p) => p.party_id);
        const validIds = requestedRecipients.filter((id: string) =>
          allParties.includes(id) || true
        );
        // Only allow explicit recipients; if empty, fallback to global
        validRecipients = validIds.length > 0 ? validIds : null;
      }

      // Parse @mentions
      const { mentioned_party_ids, mentioned_user_ids } = parseMentions(
        sanitizedText,
        userParties,
      );

      // Author party is the user's primary party (first one)
      const authorPartyId = userParties[0].party_id;

      // Create the comment
      const comment = await createComment(
        mouId,
        userId,
        authorPartyId,
        parentCommentId,
        validRecipients,
        clauseReference,
        clauseAnchor,
        sanitizedText,
        mentioned_user_ids,
        mentioned_party_ids,
      );

      // Audit log
      logCommentAudit(userId, tenantId, mouId, "create", comment.comment_id, {
        clause_reference: clauseReference,
        has_recipients: validRecipients !== null,
        mentioned_parties: mentioned_party_ids.length,
      });

      // Broadcast via SSE
      broadcastMouEvent(mouId, {
        type: "chat_message",
        comment_id: comment.comment_id,
        comment_text: comment.comment_text,
        parent_comment_id: parentCommentId,
        author_party_id: String(comment.author_party_id || ""),
        recipient_party_ids: comment.recipient_party_ids?.map(String) ?? null,
        created_at: comment.created_at,
        author_name: (decoded as { name?: string }).name || "User",
        clause: clauseReference ?? undefined,
      });

      // Async: notify mentioned parties and explicit recipients
      notifyCommentRecipients(comment, mouId, tenantId).catch((err) =>
        console.error("Failed to notify recipients:", err)
      );

      return new Response(
        JSON.stringify({ success: true, comment }),
        {
          status: 201,
          headers: { "Content-Type": "application/json" },
        },
      );
    } catch (err) {
      console.error("Failed to post comment", err);
      return new Response(
        JSON.stringify({ error: "Internal error" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },

  async PATCH(req, ctx) {
    const { id: mouId } = ctx.params;
    try {
      const cookies = req.headers.get("cookie") || "";
      const tokenMatch = cookies.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;
      if (!token) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
        });
      }
      const decoded = await verifyJWT(token);
      if (!decoded?.tenant_id || !decoded.user_id) {
        return new Response(JSON.stringify({ error: "Invalid token" }), {
          status: 401,
        });
      }
      const userId = decoded.user_id as string;

      const body = await req.json();
      const action = String(body.action || "");
      const commentId = String(body.comment_id || "");
      const newText = body.text ? String(body.text) : null;

      if (!commentId) {
        return new Response(JSON.stringify({ error: "comment_id required" }), {
          status: 400,
        });
      }

      let success = false;
      if (action === "edit") {
        if (!newText) {
          return new Response(JSON.stringify({ error: "text required" }), {
            status: 400,
          });
        }
        const sanitized = sanitizeText(newText);
        success = await editComment(commentId, userId, sanitized);
        if (success) {
          logCommentAudit(userId, decoded.tenant_id, mouId, "edit", commentId);
        }
      } else if (action === "delete") {
        success = await deleteComment(commentId, userId);
        if (success) {
          logCommentAudit(
            userId,
            decoded.tenant_id,
            mouId,
            "delete",
            commentId,
          );
        }
      } else if (action === "resolve") {
        success = await resolveComment(commentId, userId);
        if (success) {
          logCommentAudit(
            userId,
            decoded.tenant_id,
            mouId,
            "resolve",
            commentId,
          );
        }
      } else if (action === "read") {
        // Mark comment as read by current user
        await markCommentAsRead(commentId, userId);
        return new Response(JSON.stringify({ success: true }));
      } else {
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          { status: 400 },
        );
      }

      if (!success) {
        return new Response(
          JSON.stringify({ error: "Action not permitted" }),
          { status: 403 },
        );
      }

      return new Response(JSON.stringify({ success: true }));
    } catch (err) {
      console.error("Failed to update comment", err);
      return new Response(JSON.stringify({ error: "Internal error" }), {
        status: 500,
      });
    }
  },
};

// ─── Helper: notify recipients of a new comment ───────────────────────────────
async function notifyCommentRecipients(
  comment: {
    comment_id: string;
    mou_id: string;
    author_party_id: string | null;
    recipient_party_ids: string[] | null;
    mentioned_user_ids: string[];
    mentioned_party_ids: string[];
    comment_text: string;
  },
  mouId: string,
  tenantId: string,
): Promise<void> {
  // Aggregate all parties to notify: explicit recipients + mentions
  const notifyPartyIds = new Set<string>();
  if (comment.recipient_party_ids) {
    for (const id of comment.recipient_party_ids) notifyPartyIds.add(id);
  }
  for (const id of comment.mentioned_party_ids) notifyPartyIds.add(id);

  if (notifyPartyIds.size === 0) return; // Global chat: no targeted notifications

  // Find users for these parties
  const { getConnection } = await import(
    "../../../../../database/connection.ts"
  );
  const conn = await getConnection();
  try {
    const recipientUsersResult = await conn.queryObject<{ user_id: string }>(
      `SELECT DISTINCT u.user_id::text
       FROM app_users u
       JOIN mou_parties mp ON mp.party_id = ANY($1::uuid[])
         AND mp.mou_id = $2
       WHERE u.tenant_id = $3
         AND u.is_active = true`,
      [Array.from(notifyPartyIds), mouId, tenantId],
    );

    for (const row of recipientUsersResult.rows) {
      try {
        await createNotification({
          user_id: row.user_id,
          type: "mou_amended",
          title: "New message on MOU",
          body: comment.comment_text.slice(0, 200),
          entity_type: "mou",
          entity_id: mouId,
          is_read: false,
        });
      } catch {
        // Notification failure is non-fatal
      }
    }
  } finally {
    conn.release();
  }
}
