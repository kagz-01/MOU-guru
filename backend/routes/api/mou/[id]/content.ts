import { Handlers } from "$fresh/server.ts";
import { queryObject } from "../../../../../database/connection.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";

function getToken(req: Request): string | null {
  const auth = req.headers.get("Authorization");
  if (auth?.startsWith("Bearer ")) return auth.substring(7);
  const cookies = req.headers.get("cookie") || "";
  const m = cookies.match(/auth_token=([^;]+)/);
  return m ? m[1] : null;
}

export const handler: Handlers = {
  /** GET /api/mou/:id/content - get editable HTML content + version history */
  async GET(req, ctx) {
    try {
      const token = getToken(req);
      if (!token) return new Response("Unauthorized", { status: 401 });
      const decoded = await verifyJWT(token);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const { id } = ctx.params;

      const mouResult = await queryObject(
        `SELECT mou_id, title, status, content_html, edit_locked, created_by, is_finalized
         FROM mous WHERE mou_id = $1`,
        [id],
      ) as Record<string, unknown>[];

      if (mouResult.length === 0) {
        return new Response("MOU not found", { status: 404 });
      }

      // Fetch clause flags for this MOU
      const flags = await queryObject(
        `SELECT cf.flag_id, cf.clause_ref, cf.clause_snippet, cf.reason, 
                cf.status, cf.ai_suggestion, cf.created_at,
                u.full_name AS flagged_by_name
         FROM clause_flags cf
         JOIN app_users u ON cf.flagged_by = u.user_id
         WHERE cf.mou_id = $1 AND cf.status = 'open'
         ORDER BY cf.created_at DESC`,
        [id],
      );

      // Fetch last 10 versions
      const versions = await queryObject(
        `SELECT version_id, version_label, saved_by, created_at,
                u.full_name AS saved_by_name
         FROM mou_versions mv
         JOIN app_users u ON mv.saved_by = u.user_id
         WHERE mv.mou_id = $1
         ORDER BY mv.created_at DESC
         LIMIT 10`,
        [id],
      );

      return new Response(
        JSON.stringify({
          success: true,
          mou: mouResult[0],
          flags,
          versions,
        }),
        {
          headers: { "Content-Type": "application/json" },
        },
      );
    } catch (err) {
      console.error("Failed to load MOU content", err);
      return new Response("Internal Error", { status: 500 });
    }
  },

  /** POST /api/mou/:id/content - save content + snapshot version */
  async POST(req, ctx) {
    try {
      const token = getToken(req);
      if (!token) return new Response("Unauthorized", { status: 401 });
      const decoded = await verifyJWT(token);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const { id } = ctx.params;
      const { content_html, version_label } = await req.json();

      if (!content_html) {
        return new Response("content_html is required", { status: 400 });
      }

      // Check if MOU is locked
      const check = await queryObject(
        `SELECT edit_locked, is_finalized, created_by FROM mous WHERE mou_id = $1`,
        [id],
      ) as {
        edit_locked: boolean;
        is_finalized: boolean;
        created_by: string;
      }[];

      if (check.length === 0) {
        return new Response("MOU not found", { status: 404 });
      }
      if (check[0].edit_locked || check[0].is_finalized) {
        return new Response("This MOU is locked for editing.", { status: 403 });
      }

      // Save content to mous table
      await queryObject(
        `UPDATE mous SET content_html = $1, updated_at = NOW() WHERE mou_id = $2`,
        [content_html, id],
      );

      // Snapshot to version history
      await queryObject(
        `INSERT INTO mou_versions (mou_id, content_html, version_label, saved_by)
         VALUES ($1, $2, $3, $4)`,
        [
          id,
          content_html,
          version_label || `Draft saved ${new Date().toLocaleString("en-KE")}`,
          decoded.user_id,
        ],
      );

      return new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("Failed to save MOU content", err);
      return new Response("Internal Error", { status: 500 });
    }
  },
};
