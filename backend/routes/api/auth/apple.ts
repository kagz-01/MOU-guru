// routes/api/auth/apple.ts
// Initiates Sign in with Apple OAuth flow
import { Handlers } from "$fresh/server.ts";
import { buildAppleAuthUrl, getBaseUrl } from "../../../services/oauth.ts";

export const handler: Handlers = {
  GET(req) {
    const baseUrl = getBaseUrl(req);
    const state = crypto.randomUUID();
    const nonce = crypto.randomUUID().replace(/-/g, "");

    const headers = new Headers();
    headers.set(
      "Set-Cookie",
      `oauth_state=${state}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600`,
    );
    headers.append(
      "Set-Cookie",
      `apple_nonce=${nonce}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600`,
    );
    headers.set("Location", buildAppleAuthUrl(baseUrl, state, nonce));

    return new Response("", { status: 302, headers });
  },
};
