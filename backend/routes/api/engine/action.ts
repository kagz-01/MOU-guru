import { Handlers } from "$fresh/server.ts";
import { markNotificationRead } from "../../../../database/models/engine_views.ts";
import { execute } from "../../../../database/connection.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    // @ts-ignore: Fresh ctx state typing is incomplete for our custom request data
    const user = ctx.state.user as { id: string } | undefined;
    if (!user) {
      return new Response("Unauthorized", { status: 401 });
    }

    try {
      const data = await req.json();
      const { action, id } = data;

      if (action === "read_notification") {
        await markNotificationRead(id, user.id);
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }

      if (action === "approve_draft") {
        // Just update status to Approved
        await execute(
          `UPDATE amendments SET status = 'Approved' WHERE amendment_id = $1`,
          [id],
        );
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }

      return new Response("Invalid action", { status: 400 });
    } catch (error) {
      console.error("Action error:", error);
      return new Response("Internal Server Error", { status: 500 });
    }
  },
};
