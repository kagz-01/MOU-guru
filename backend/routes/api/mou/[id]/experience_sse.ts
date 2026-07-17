import { Handlers } from "$fresh/server.ts";
import { createExperienceEventStream } from "../../../../../backend/engine/experience_events.ts";

export const handler: Handlers = {
  async GET(_, ctx) {
    const { id } = ctx.params;
    const stream = createExperienceEventStream(id);

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  },
};
