import { execute, queryObject } from "../connection.ts";

export type TemplateRow = {
  template_id: string;
  title: string;
  description: string | null;
  category: string | null;
  icon: string | null;
  content_html: string | null;
  data: any | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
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
    `INSERT INTO templates (title, description, category, icon, content_html, data, is_active)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [
      payload.title,
      payload.description,
      payload.category,
      payload.icon,
      payload.content_html,
      payload.data ? payload.data : null,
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
