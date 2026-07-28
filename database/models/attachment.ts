// db/models/attachment.ts
import { getConnection } from "../connection.ts";

export type Attachment = {
  attachment_id: number;
  mou_id: number;
  category: "Draft" | "Signed" | "Annex" | "Amendment" | "Other";
  file_name: string;
  storage_url: string;
  version: number;
  uploaded_by: number;
  uploaded_at: Date;
};

export async function getAttachmentsByMOU(mouId: number) {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT * FROM attachments 
      WHERE mou_id = $1
      ORDER BY category, version DESC, uploaded_at DESC
      `,
      [mouId],
    );
    return result.rows as Attachment[];
  } finally {
    conn.release();
  }
}

export async function createAttachment(
  attachment: Omit<Attachment, "attachment_id" | "uploaded_at">,
) {
  const conn = await getConnection();
  try {
    // Start transaction-like operation: compute next version and insert
    await conn.queryObject("BEGIN");
    const res = await conn.queryObject(
      `
      SELECT MAX(version) as max_version FROM attachments WHERE mou_id = $1 AND file_name = $2
      `,
      [attachment.mou_id, attachment.file_name],
    );
    const maxV = (res.rows[0] as { max_version: number | null })?.max_version ??
      0;
    const nextV = maxV + 1;
    const insert = await conn.queryObject(
      `
      INSERT INTO attachments (
        mou_id, category, file_name, storage_url, version, uploaded_by
      ) VALUES (
        $1, $2, $3, 
        $4, $5, $6
      ) RETURNING attachment_id
      `,
      [
        attachment.mou_id,
        attachment.category,
        attachment.file_name,
        attachment.storage_url,
        nextV,
        attachment.uploaded_by,
      ],
    );
    await conn.queryObject("COMMIT");
    return (insert.rows[0] as { attachment_id: number }).attachment_id;
  } catch (err) {
    try {
      await conn.queryObject("ROLLBACK");
    } catch (_) {
      // ignore rollback error
    }
    throw err;
  } finally {
    conn.release();
  }
}

export async function deleteAttachment(id: number) {
  const conn = await getConnection();
  try {
    await conn.queryObject("DELETE FROM attachments WHERE attachment_id = $1", [
      id,
    ]);
    return true;
  } finally {
    conn.release();
  }
}
