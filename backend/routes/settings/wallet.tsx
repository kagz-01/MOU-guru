import { Handlers } from "$fresh/server.ts";

export const handler: Handlers = {
  async GET() {
    return new Response("", {
      status: 302,
      headers: { Location: "/settings/billing" },
    });
  },
};
