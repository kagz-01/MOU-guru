// routes/api/auth/microsoft.ts
// Initiates the Microsoft OAuth flow
import { Handlers } from "$fresh/server.ts";
import { buildMicrosoftAuthUrl, getBaseUrl } from "../../../services/oauth.ts";

export const handler: Handlers = {
  GET(req) {
    const baseUrl = getBaseUrl(req);
    const state = crypto.randomUUID();

    const headers = new Headers();
    headers.set(
      "Set-Cookie",
      `oauth_state=${state}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600`,
    );
    headers.set("Location", buildMicrosoftAuthUrl(baseUrl, state));

    return new Response("", { status: 302, headers });
  },
};
