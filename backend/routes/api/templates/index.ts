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
  /** GET /api/templates?visibility=public|workspace|private&category=NDA */
  async GET(req) {
    try {
      const token = getToken(req);
      if (!token) return new Response("Unauthorized", { status: 401 });
      const decoded = await verifyJWT(token);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const url = new URL(req.url);
      const visibility = url.searchParams.get("visibility"); // private|workspace|public
      const category = url.searchParams.get("category");

      // Whitelist valid values to prevent SQL injection
      const validVisibility = ["private", "workspace", "public"];
      const safeVisibility = visibility && validVisibility.includes(visibility)
        ? visibility
        : null;
      const safeCategory = category && /^[a-zA-Z0-9_-]{1,50}$/.test(category)
        ? category
        : null;

      // Build a query that shows:
      // - All 'public' templates from anyone
      // - 'workspace' templates from same tenant
      // - 'private' templates belonging to current user
      const conditions = [
        "(t.visibility = 'public' OR (t.visibility = 'workspace' AND t.tenant_id = $2) OR (t.visibility = 'private' AND t.owner_id = $1))",
      ];
      const params: unknown[] = [decoded.user_id, decoded.tenant_id ?? null];
      let paramIdx = 3;

      if (safeVisibility) {
        conditions.push(`t.visibility = $${paramIdx++}`);
        params.push(safeVisibility);
      }
      if (safeCategory) {
        conditions.push(`t.category = $${paramIdx++}`);
        params.push(safeCategory);
      }

      const templates = await queryObject(
        `SELECT t.template_id, t.owner_id, t.tenant_id, t.title, t.description, t.category, t.icon, t.content_html, t.data, t.visibility,
                t.is_ai_generated, t.fork_count, t.created_at, t.updated_at,
                u.full_name AS owner_name,
                CASE WHEN t.owner_id = $1 THEN true ELSE false END AS is_mine
         FROM templates t
         JOIN app_users u ON t.owner_id = u.user_id
         WHERE ${conditions.join(" AND ")}
         ORDER BY t.updated_at DESC
         LIMIT 100`,
        params,
      );

      return new Response(JSON.stringify({ success: true, templates }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("Failed to fetch templates", err);
      return new Response("Internal Error", { status: 500 });
    }
  },

  /** POST /api/templates - create a new template */
  async POST(req) {
    try {
      const token = getToken(req);
      if (!token) return new Response("Unauthorized", { status: 401 });
      const decoded = await verifyJWT(token);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const {
        title,
        description,
        category,
        content_html,
        visibility,
        source_template_id,
      } = await req.json();

      const permResponse = requirePermission(
        { role: String(decoded.role ?? "") },
        "mou:write",
      );
      if (permResponse) return permResponse;

      if (!title?.trim()) {
        return jsonError(400, "invalid_request", "Title is required");
      }

      const result = await queryObject(
        `INSERT INTO templates (owner_id, tenant_id, title, description, category, content_html, visibility, source_template_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING template_id`,
        [
          decoded.user_id,
          decoded.tenant_id ?? null,
          title.trim(),
          description || null,
          category || "General",
          content_html || "",
          visibility || "private",
          source_template_id || null,
        ],
      ) as { template_id: string }[];

      return new Response(
        JSON.stringify({ success: true, template_id: result[0].template_id }),
        {
          headers: { "Content-Type": "application/json" },
          status: 201,
        },
      );
    } catch (err) {
      console.error("Failed to create template", err);
      return new Response("Internal Error", { status: 500 });
    }
  },
};
