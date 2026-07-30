// routes/api/auth/apple/callback.ts
// Handles the Sign in with Apple callback (POST form_post)
import { Handlers } from "$fresh/server.ts";
import {
  exchangeAppleCode,
  findOrCreateOAuthUser,
  getBaseUrl,
} from "../../../../services/oauth.ts";

export const handler: Handlers = {
  // Apple sends a POST with form data (response_mode=form_post)
  async POST(req) {
    const formData = await req.formData();
    const code = formData.get("code")?.toString();
    const state = formData.get("state")?.toString();
    const idToken = formData.get("id_token")?.toString();
    const error = formData.get("error")?.toString();

    // User cancelled or Apple returned an error
    if (error || !code) {
      return new Response("", {
        status: 302,
        headers: { Location: "/login?error=oauth_failed" },
      });
    }

    // Verify CSRF state
    const cookies = req.headers.get("cookie") || "";
    const storedState = cookies.match(/oauth_state=([^;]+)/)?.[1];
    if (!state || state !== storedState) {
      return new Response("", {
        status: 302,
        headers: { Location: "/login?error=oauth_failed" },
      });
    }

    const profile = await exchangeAppleCode(code, idToken, getBaseUrl(req));
    if (!profile) {
      return new Response("", {
        status: 302,
        headers: { Location: "/login?error=oauth_failed" },
      });
    }

    // Fetch user's name from Apple's first-login form_post data
    const userJson = formData.get("user")?.toString();
    if (userJson && !profile.full_name) {
      try {
        const appleUser = JSON.parse(userJson);
        profile.full_name =
          `${appleUser.name?.firstName || ""} ${appleUser.name?.lastName || ""}`
            .trim() || profile.email.split("@")[0];
      } catch {
        // Keep what we have
      }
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
    // Clear CSRF cookies
    headers.append("Set-Cookie", "oauth_state=; Path=/; HttpOnly; Max-Age=0");
    headers.append("Set-Cookie", "apple_nonce=; Path=/; HttpOnly; Max-Age=0");
    headers.set(
      "Location",
      result.isNewUser ? "/complete-profile" : "/dashboard",
    );

    return new Response("", { status: 303, headers });
  },

  // Apple may also send GET if misconfigured — redirect cleanly
  GET(_req) {
    return new Response("", {
      status: 302,
      headers: { Location: "/login?error=oauth_failed" },
    });
  },
};
