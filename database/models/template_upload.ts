import { queryObject } from "../connection.ts";

export type TemplateUploadRow = {
  upload_id: string;
  owner_id: string;
  tenant_id: string | null;
  file_name: string;
  storage_url: string;
  mime_type: string | null;
  file_size: number;
  parsed_text: string | null;
  normalized_json: Record<string, unknown> | null;
  ai_used: boolean;
  ai_error: string | null;
  source_template_id: string | null;
  created_at: Date;
  updated_at: Date;
};

export async function createTemplateUpload(
  payload: Partial<TemplateUploadRow>,
) {
  const rows = await queryObject<TemplateUploadRow>(
    `INSERT INTO template_uploads (
       owner_id,
       tenant_id,
       file_name,
       storage_url,
       mime_type,
       file_size,
       parsed_text,
       normalized_json,
       ai_used,
       ai_error,
       source_template_id
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     RETURNING *`,
    [
      payload.owner_id,
      payload.tenant_id || null,
      payload.file_name,
      payload.storage_url,
      payload.mime_type || null,
      payload.file_size,
      payload.parsed_text || null,
      payload.normalized_json ? payload.normalized_json : null,
      payload.ai_used ?? false,
      payload.ai_error || null,
      payload.source_template_id || null,
    ],
  );
  return rows[0];
}

export async function getTemplateUploadById(uploadId: string) {
  const rows = await queryObject<TemplateUploadRow>(
    `SELECT * FROM template_uploads WHERE upload_id = $1`,
    [uploadId],
  );
  return rows[0] as TemplateUploadRow | undefined;
}
