import { execute, queryObject } from "../connection.ts";

export type TemplateRow = {
  template_id: string;
  owner_id: string | null;
  tenant_id: string | null;
  title: string;
  description: string | null;
  category: string | null;
  icon: string | null;
  content_html: string | null;
  data: Record<string, unknown> | null;
  visibility: string;
  is_ai_generated: boolean;
  fork_count: number;
  source_template_id: string | null;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
};

export async function getAllTemplates() {
  const rows = await queryObject<TemplateRow>(
    "SELECT * FROM templates WHERE is_active = true ORDER BY created_at DESC",
  );
  return rows;
}

export async function getTemplateById(id: string) {
  const rows = await queryObject<TemplateRow>(
    "SELECT * FROM templates WHERE template_id = $1",
    [id],
  );
  return rows[0] as TemplateRow | undefined;
}

export async function createTemplate(payload: Partial<TemplateRow>) {
  const rows = await queryObject<TemplateRow>(
    `INSERT INTO templates (owner_id, tenant_id, title, description, category, icon, content_html, data, visibility, is_ai_generated, source_template_id, is_active)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
     RETURNING *`,
    [
      payload.owner_id || null,
      payload.tenant_id || null,
      payload.title,
      payload.description || null,
      payload.category || "General",
      payload.icon || null,
      payload.content_html || "",
      payload.data ? payload.data : null,
      payload.visibility || "private",
      payload.is_ai_generated ?? false,
      payload.source_template_id || null,
      payload.is_active ?? true,
    ],
  );
  return rows[0];
}

export async function updateTemplate(
  id: string,
  payload: Partial<TemplateRow>,
) {
  const rows = await queryObject<TemplateRow>(
    `UPDATE templates SET title=$1, description=$2, category=$3, icon=$4, content_html=$5, data=$6, is_active=$7, updated_at=now()
     WHERE template_id=$8 RETURNING *`,
    [
      payload.title,
      payload.description,
      payload.category,
      payload.icon,
      payload.content_html,
      payload.data ? payload.data : null,
      payload.is_active ?? true,
      id,
    ],
  );
  return rows[0];
}

export async function deleteTemplate(id: string) {
  await execute("DELETE FROM templates WHERE template_id = $1", [id]);
}
