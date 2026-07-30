// routes/api/auth/microsoft/callback.ts
// Handles the Microsoft OAuth callback
import { Handlers } from "$fresh/server.ts";
import {
  exchangeMicrosoftCode,
  findOrCreateOAuthUser,
  getBaseUrl,
} from "../../../../services/oauth.ts";

export const handler: Handlers = {
  async GET(req) {
    const url = new URL(req.url);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");

    const cookies = req.headers.get("cookie") || "";
    const storedState = cookies.match(/oauth_state=([^;]+)/)?.[1];

    if (!code || !state || state !== storedState) {
      return new Response("", {
        status: 302,
        headers: { Location: "/login?error=oauth_failed" },
      });
    }

    const profile = await exchangeMicrosoftCode(code, getBaseUrl(req));
    if (!profile) {
      return new Response("", {
        status: 302,
        headers: { Location: "/login?error=oauth_failed" },
      });
    }

    const result = await findOrCreateOAuthUser(profile);
    if (!result) {
      return new Response("", {
        status: 302,
        headers: { Location: "/login?error=oauth_failed" },
      });
    }

    const headers = new Headers();
    headers.set(
      "Set-Cookie",
      `auth_token=${result.token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400`,
    );
    headers.append(
      "Set-Cookie",
      "oauth_state=; Path=/; HttpOnly; Max-Age=0",
    );
    headers.set(
      "Location",
      result.isNewUser ? "/complete-profile" : "/dashboard",
    );

    return new Response("", { status: 303, headers });
  },
};
