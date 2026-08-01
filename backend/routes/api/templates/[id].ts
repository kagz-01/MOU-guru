import { Handlers } from "$fresh/server.ts";
import { queryObject } from "../../../../database/connection.ts";
import { verifyJWT } from "../../../../utils/auth.ts";
import { jsonError, requirePermission } from "../../../../utils/guards.ts";

function getToken(req: Request): string | null {
  const auth = req.headers.get("Authorization");
  if (auth?.startsWith("Bearer ")) return auth.substring(7);
  const cookies = req.headers.get("cookie") || "";
  const m = cookies.match(/auth_token=([^;]+)/);
  return m ? m[1] : null;
}

export const handler: Handlers = {
  /** GET /api/templates/:id - fetch a single template with its content */
  async GET(req, ctx) {
    try {
      const token = getToken(req);
      if (!token) return new Response("Unauthorized", { status: 401 });
      const decoded = await verifyJWT(token);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const { id } = ctx.params;
      const result = await queryObject(
        `SELECT t.*, u.full_name AS owner_name
         FROM templates t
         JOIN app_users u ON t.owner_id = u.user_id
         WHERE t.template_id = $1
         AND (
           t.visibility = 'public'
           OR (t.visibility = 'workspace' AND t.tenant_id = $2)
           OR (t.visibility = 'private' AND t.owner_id = $3)
         )`,
        [id, decoded.tenant_id ?? null, decoded.user_id],
      ) as Record<string, unknown>[];

      if (result.length === 0) {
        return jsonError(404, "not_found", "Template not found");
      }

      return new Response(
        JSON.stringify({ success: true, template: result[0] }),
        {
          headers: { "Content-Type": "application/json" },
        },
      );
    } catch (err) {
      console.error("Failed to fetch template", err);
      return new Response("Internal Error", { status: 500 });
    }
  },

  /** PUT /api/templates/:id - update template title/content */
  async PUT(req, ctx) {
    try {
      const token = getToken(req);
      if (!token) return new Response("Unauthorized", { status: 401 });
      const decoded = await verifyJWT(token);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const { id } = ctx.params;
      const { title, description, category, content_html, visibility } =
        await req.json();

      const permResponse = requirePermission(
        { role: String(decoded.role ?? "") },
        "mou:write",
      );
      if (permResponse) return permResponse;

      await queryObject(
        `UPDATE templates
         SET title = COALESCE($1, title),
             description = COALESCE($2, description),
             category = COALESCE($3, category),
             content_html = COALESCE($4, content_html),
             visibility = COALESCE($5, visibility),
             updated_at = NOW()
         WHERE template_id = $6 AND owner_id = $7`,
        [
          title,
          description,
          category,
          content_html,
          visibility,
          id,
          decoded.user_id,
        ],
      );

      return new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("Failed to update template", err);
      return new Response("Internal Error", { status: 500 });
    }
  },

  /** DELETE /api/templates/:id - delete a template the user owns */
  async DELETE(req, ctx) {
    try {
      const token = getToken(req);
      if (!token) return new Response("Unauthorized", { status: 401 });
      const decoded = await verifyJWT(token);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const { id } = ctx.params;

      const permResponse = requirePermission(
        { role: String(decoded.role ?? "") },
        "mou:write",
      );
      if (permResponse) return permResponse;

      await queryObject(
        `DELETE FROM templates WHERE template_id = $1 AND owner_id = $2`,
        [id, decoded.user_id],
      );

      return new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("Failed to delete template", err);
      return new Response("Internal Error", { status: 500 });
    }
  },
};
