import { Handlers } from "$fresh/server.ts";
import { queryObject } from "../../../../../database/connection.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";

export const handler: Handlers = {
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

      const { title, description, content_changes } = await req.json();

      if (!title || !description) {
        return new Response("Missing required fields", { status: 400 });
      }

      // Check current amendment count to generate amendment_no
      const countRes = await queryObject(
        `SELECT COUNT(*) as count FROM amendments WHERE mou_id = $1`,
        [mouId]
      );
      const currentCount = parseInt(countRes[0].count as string || "0");
      const amendmentNo = currentCount + 1;

      const res = await queryObject(
        `
        INSERT INTO amendments (
          mou_id, amendment_no, title, description, proposed_by, content_changes, status
        ) VALUES ($1, $2, $3, $4, $5, $6, 'Proposed')
        RETURNING amendment_id
      `,
        [mouId, amendmentNo, title, description, decoded.user_id, JSON.stringify(content_changes || {})]
      );

      const newAmendment = res[0] as { amendment_id: string };

      return new Response(JSON.stringify({ success: true, amendment_id: newAmendment.amendment_id }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("Failed to propose amendment", err);
      return new Response("Internal Error", { status: 500 });
    }
  },
};
