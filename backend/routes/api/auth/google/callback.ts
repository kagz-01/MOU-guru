// routes/api/auth/google/callback.ts
// Handles the Google OAuth callback
import { Handlers } from "$fresh/server.ts";
import {
  exchangeGoogleCode,
  findOrCreateOAuthUser,
  getBaseUrl,
} from "../../../../services/oauth.ts";

export const handler: Handlers = {
  async GET(req) {
    const url = new URL(req.url);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");

    // Verify CSRF state
    const cookies = req.headers.get("cookie") || "";
    const storedState = cookies.match(/oauth_state=([^;]+)/)?.[1];

    if (!code || !state || state !== storedState) {
      console.error(
        "[GoogleCallback] CSRF state mismatch or missing code/state",
      );
      return new Response("", {
        status: 302,
        headers: { Location: "/login?error=oauth_failed" },
      });
    }

    const profile = await exchangeGoogleCode(code, getBaseUrl(req));
    if (!profile) {
      console.error(
        "[GoogleCallback] exchangeGoogleCode failed for code:",
        code?.substring(0, 10) + "...",
      );
      return new Response("", {
        status: 302,
        headers: { Location: "/login?error=oauth_failed" },
      });
    }

    const result = await findOrCreateOAuthUser(profile);
    if (!result) {
      console.error(
        "[GoogleCallback] findOrCreateOAuthUser failed for email:",
        profile.email,
      );
      return new Response("", {
        status: 302,
        headers: { Location: "/login?error=oauth_failed" },
      });
    }

    const headers = new Headers();
    headers.set(
      "Set-Cookie",
      `auth_token=${result.token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`,
    );
    // Clear the CSRF state cookie
    headers.append(
      "Set-Cookie",
      "oauth_state=; Path=/; HttpOnly; Max-Age=0",
    );

    // New users go to complete-profile, existing users go to dashboard
    headers.set(
      "Location",
      result.isNewUser ? "/complete-profile" : "/dashboard",
    );

    return new Response("", { status: 303, headers });
  },
};
