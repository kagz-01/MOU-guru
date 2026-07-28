// database/models/comment.ts
// Comment model for MOU collaboration chat.
// Fields are tenant-scoped via mou_id (which has tenant_id).

import { getConnection } from "../connection.ts";

export type Comment = {
  comment_id: string;
  mou_id: string;
  user_id: string;
  author_party_id: string | null;
  parent_comment_id: string | null;
  recipient_party_ids: string[] | null;
  clause_reference: string | null;
  clause_anchor: string | null;
  comment_text: string;
  status: "open" | "resolved" | "dismissed";
  is_edited: boolean;
  is_deleted: boolean;
  read_by: string[];
  mentioned_user_ids: string[];
  mentioned_party_ids: string[];
  created_at: string;
  updated_at: string;
  edited_at: string | null;
};

export type CommentWithAuthor = Comment & {
  author_name: string;
  author_email: string;
};

/**
 * Fetch comments visible to a specific party on an MOU.
 * Comments are visible if:
 *  - They are global (recipient_party_ids IS NULL)
 *  - They were sent by the party (author_party_id = partyId)
 *  - They were sent TO the party (recipient_party_ids @> [partyId])
 *  - They are a response to a comment the party can see (parent comments thread)
 */
export async function getCommentsForParty(
  mouId: string,
  partyId: string,
  limit: number = 200,
): Promise<CommentWithAuthor[]> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<{
      comment_id: string;
      mou_id: string;
      user_id: string;
      author_party_id: string | null;
      parent_comment_id: string | null;
      recipient_party_ids: string[] | null;
      clause_reference: string | null;
      clause_anchor: string | null;
      comment_text: string;
      status: string;
      is_edited: boolean;
      is_deleted: boolean;
      read_by: string[] | null;
      mentioned_user_ids: string[] | null;
      mentioned_party_ids: string[] | null;
      created_at: string;
      updated_at: string;
      edited_at: string | null;
      author_name: string;
      author_email: string;
    }>(
      `SELECT
        c.comment_id, c.mou_id, c.user_id, c.author_party_id,
        c.parent_comment_id, c.recipient_party_ids,
        c.clause_reference, c.clause_anchor,
        c.comment_text, c.status, c.is_edited, c.is_deleted,
        c.read_by, c.mentioned_user_ids, c.mentioned_party_ids,
        c.created_at, c.updated_at, c.edited_at,
        u.full_name AS author_name, u.email AS author_email
      FROM mou_comments c
      JOIN app_users u ON c.user_id = u.user_id
      WHERE c.mou_id = $1
        AND c.is_deleted = false
        AND (
          c.recipient_party_ids IS NULL
          OR c.author_party_id = $2
          OR c.recipient_party_ids @> ARRAY[$2]::uuid[]
          OR EXISTS (
            SELECT 1 FROM mou_comments parent
            WHERE parent.comment_id = c.parent_comment_id
              AND (
                parent.recipient_party_ids IS NULL
                OR parent.author_party_id = $2
                OR parent.recipient_party_ids @> ARRAY[$2]::uuid[]
              )
          )
        )
      ORDER BY c.created_at ASC
      LIMIT $3`,
      [mouId, partyId, limit],
    );
    return result.rows as unknown as CommentWithAuthor[];
  } finally {
    conn.release();
  }
}

/**
 * Create a new comment.
 * Backend authoritatively validates that the user is a party on the MOU.
 */
export async function createComment(
  mouId: string,
  userId: string,
  authorPartyId: string | null,
  parentCommentId: string | null,
  recipientPartyIds: string[] | null,
  clauseReference: string | null,
  clauseAnchor: string | null,
  commentText: string,
  mentionedUserIds: string[] = [],
  mentionedPartyIds: string[] = [],
): Promise<Comment> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<{
      comment_id: string;
      created_at: string;
      updated_at: string;
    }>(
      `INSERT INTO mou_comments
        (mou_id, user_id, author_party_id, parent_comment_id,
         recipient_party_ids, clause_reference, clause_anchor,
         comment_text, mentioned_user_ids, mentioned_party_ids)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING comment_id, created_at, updated_at`,
      [
        mouId,
        userId,
        authorPartyId,
        parentCommentId,
        recipientPartyIds,
        clauseReference,
        clauseAnchor,
        commentText,
        mentionedUserIds,
        mentionedPartyIds,
      ],
    );
    const row = result.rows[0];
    return {
      comment_id: row.comment_id,
      mou_id: mouId,
      user_id: userId,
      author_party_id: authorPartyId,
      parent_comment_id: parentCommentId,
      recipient_party_ids: recipientPartyIds,
      clause_reference: clauseReference,
      clause_anchor: clauseAnchor,
      comment_text: commentText,
      status: "open",
      is_edited: false,
      is_deleted: false,
      read_by: [userId],
      mentioned_user_ids: mentionedUserIds,
      mentioned_party_ids: mentionedPartyIds,
      created_at: row.created_at,
      updated_at: row.updated_at,
      edited_at: null,
    };
  } finally {
    conn.release();
  }
}

/**
 * Mark a comment as read by a particular user.
 * Idempotent: if user already in read_by, no-op.
 */
export async function markCommentAsRead(
  commentId: string,
  userId: string,
): Promise<boolean> {
  const conn = await getConnection();
  try {
    await conn.queryObject(
      `UPDATE mou_comments
       SET read_by = (
         CASE
           WHEN $2 = ANY(read_by) THEN read_by
           ELSE array_append(read_by, $2)
         END
       )
       WHERE comment_id = $1
         AND NOT ($2 = ANY(read_by))`,
      [commentId, userId],
    );
    return true;
  } finally {
    conn.release();
  }
}

/**
 * Edit a comment (only by author).
 * Records edited_at timestamp.
 */
export async function editComment(
  commentId: string,
  userId: string,
  newText: string,
): Promise<boolean> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `UPDATE mou_comments
       SET comment_text = $1,
           is_edited = true,
           edited_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP
       WHERE comment_id = $2
         AND user_id = $3
         AND is_deleted = false
       RETURNING comment_id`,
      [newText, commentId, userId],
    );
    return (result.rows as unknown[]).length > 0;
  } finally {
    conn.release();
  }
}

/**
 * Soft-delete a comment (only by author or admin).
 */
export async function deleteComment(
  commentId: string,
  userId: string,
): Promise<boolean> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `UPDATE mou_comments
       SET is_deleted = true,
           comment_text = '[deleted]',
           updated_at = CURRENT_TIMESTAMP
       WHERE comment_id = $1
         AND user_id = $2
       RETURNING comment_id`,
      [commentId, userId],
    );
    return (result.rows as unknown[]).length > 0;
  } finally {
    conn.release();
  }
}

/**
 * Resolve a comment (mark as resolved).
 */
export async function resolveComment(
  commentId: string,
  userId: string,
): Promise<boolean> {
  const conn = await getConnection();
  try {
    await conn.queryObject(
      `UPDATE mou_comments
       SET status = 'resolved',
           updated_at = CURRENT_TIMESTAMP
       WHERE comment_id = $1
         AND (user_id = $2 OR EXISTS (
           SELECT 1 FROM app_users
           WHERE user_id = $2
             AND role IN ('admin', 'superadmin')
         ))`,
      [commentId, userId],
    );
    return true;
  } finally {
    conn.release();
  }
}

/**
 * Search comments by text within an MOU.
 */
export async function searchComments(
  mouId: string,
  query: string,
  limit: number = 50,
): Promise<CommentWithAuthor[]> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `SELECT
        c.comment_id, c.mou_id, c.user_id, c.author_party_id,
        c.parent_comment_id, c.recipient_party_ids,
        c.clause_reference, c.clause_anchor,
        c.comment_text, c.status, c.is_edited, c.is_deleted,
        c.read_by, c.mentioned_user_ids, c.mentioned_party_ids,
        c.created_at, c.updated_at, c.edited_at,
        u.full_name AS author_name, u.email AS author_email
      FROM mou_comments c
      JOIN app_users u ON c.user_id = u.user_id
      WHERE c.mou_id = $1
        AND c.is_deleted = false
        AND c.comment_text ILIKE '%' || $2 || '%'
      ORDER BY c.created_at DESC
      LIMIT $3`,
      [mouId, query, limit],
    );
    return result.rows as unknown as CommentWithAuthor[];
  } finally {
    conn.release();
  }
}

/**
 * Get the parties assigned to a user for an MOU.
 * Returns empty array if user is not a party on the MOU.
 */
export async function getUserPartiesOnMOU(
  mouId: string,
  userId: string,
  tenantId: string,
): Promise<
  { mou_party_id: string; party_id: string; role: string; name: string }[]
> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<{
      mou_party_id: string;
      party_id: string;
      role: string;
      name: string;
    }>(
      `SELECT mp.mou_party_id::text, mp.party_id::text, mp.role, p.name
       FROM mou_parties mp
       JOIN parties p ON mp.party_id = p.party_id
       WHERE mp.mou_id = $1
         AND p.tenant_id = $2
         AND EXISTS (
           SELECT 1 FROM app_users u
           WHERE u.user_id = $3
             AND u.tenant_id = $2
             AND u.is_active = true
         )`,
      [mouId, tenantId, userId],
    );
    return result.rows;
  } finally {
    conn.release();
  }
}
