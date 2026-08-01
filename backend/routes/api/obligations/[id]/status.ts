import { Handlers } from "$fresh/server.ts";
import { execute, queryObject } from "../../../../../database/connection.ts";

export const handler: Handlers = {
  async PATCH(req, ctx) {
    // @ts-ignore: Fresh state
    const user = ctx.state.user as { tenant_id: string } | undefined;
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const { id } = ctx.params;
    const body = await req.json() as { status: string };

    const ALLOWED = [
      "Pending",
      "In Progress",
      "Completed",
      "Overdue",
      "Waived",
    ];
    if (!ALLOWED.includes(body.status)) {
      return new Response(JSON.stringify({ error: "Invalid status" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Verify the obligation belongs to this tenant
    const check = await queryObject<{ obligation_id: string }>(
      `SELECT o.obligation_id FROM obligations o
       JOIN mous m ON o.mou_id = m.mou_id
       WHERE o.obligation_id = $1 AND m.tenant_id = $2`,
      [id, user.tenant_id],
    );
    if (!check[0]) {
      return new Response(JSON.stringify({ error: "Not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    await execute(
      `UPDATE obligations SET status = $1, updated_at = NOW() WHERE obligation_id = $2`,
      [body.status, id],
    );

    return new Response(JSON.stringify({ ok: true, status: body.status }), {
      headers: { "Content-Type": "application/json" },
    });
  },
};
