// routes/api/auth/google.ts
// Initiates the Google OAuth flow
import { Handlers } from "$fresh/server.ts";
import { buildGoogleAuthUrl, getBaseUrl } from "../../../services/oauth.ts";

export const handler: Handlers = {
  GET(req) {
    const baseUrl = getBaseUrl(req);

    // Generate a CSRF state token
    const state = crypto.randomUUID();

    const headers = new Headers();
    // Store state in a short-lived cookie for CSRF verification
    headers.set(
      "Set-Cookie",
      `oauth_state=${state}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600`,
    );
    headers.set("Location", buildGoogleAuthUrl(baseUrl, state));

    return new Response("", { status: 302, headers });
  },
};
