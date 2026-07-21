// backend/routes/api/mou/[id]/sign_sse.ts
// Dedicated SSE endpoint for real-time co-signing event stream.
// Clients connect here and receive events whenever any party signs a clause.

import { Handlers } from "$fresh/server.ts";
import { subscribeMouEvents } from "../../../../../backend/services/sse_bus.ts";

export const handler: Handlers = {
  GET(_req, ctx) {
    const { id } = ctx.params;

    let cleanup: (() => void) | null = null;

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        // Send an initial heartbeat so the client knows the stream is live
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
        "X-Accel-Buffering": "no", // Disable Nginx buffering for SSE
      },
    });
  },
};
