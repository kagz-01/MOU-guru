// backend/routes/api/mou/[id]/sign_sse.ts
// Dedicated SSE endpoint for real-time co-signing event stream.
// Clients connect here and receive events whenever any party signs a clause.

import { Handlers } from "$fresh/server.ts";
import { subscribeMouEvents } from "../../../../../backend/services/sse_bus.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { getMOUById } from "../../../../../database/models/mou.ts";

export const handler: Handlers = {
  async GET(req, ctx) {
    const { id } = ctx.params;

    // Authenticate
    const cookies = req.headers.get("cookie") || "";
    const tokenMatch = cookies.match(/auth_token=([^;]+)/);
    const token = tokenMatch ? tokenMatch[1] : null;

    if (!token) {
      return new Response("Unauthorized", { status: 401 });
    }

    const user = await verifyJWT(token) as {
      user_id: string;
      tenant_id: string;
    } | null;
    if (!user?.tenant_id) {
      return new Response("Unauthorized", { status: 401 });
    }

    // Verify MOU belongs to this tenant
    const mou = await getMOUById(id, user.tenant_id);
    if (!mou) {
      return new Response("Agreement not found", { status: 404 });
    }

    let cleanup: (() => void) | null = null;

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        const heartbeat = new TextEncoder().encode(
          `data: ${JSON.stringify({ type: "connected", mou_id: id })}\n\n`,
        );
        controller.enqueue(heartbeat);

        cleanup = subscribeMouEvents(id, controller);
      },
      cancel() {
        cleanup?.();
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  },
};
