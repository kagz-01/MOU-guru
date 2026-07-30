// routes/settings/partners.tsx
// All partner functionality is now in /parties — redirect there.
import { Handlers } from "$fresh/server.ts";

export const handler: Handlers = {
  GET() {
    return new Response("", {
      status: 301,
      headers: { Location: "/parties" },
    });
  },
};
