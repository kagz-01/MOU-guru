// backend/services/oauth.ts
// OAuth 2.0 service for Google and Microsoft authentication.
// Handles token exchange and user profile fetching.

import { createTenant } from "../../database/models/tenant.ts";
import { createUser, getUserByEmail } from "../../database/models/user.ts";
import { createJWT } from "../../utils/auth.ts";

// ─── Google ───────────────────────────────────────────────────────────────────

const GOOGLE_CLIENT_ID = Deno.env.get("GOOGLE_CLIENT_ID") || "";
const GOOGLE_CLIENT_SECRET = Deno.env.get("GOOGLE_CLIENT_SECRET") || "";
const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";

// ─── Microsoft ────────────────────────────────────────────────────────────────

const MS_CLIENT_ID = Deno.env.get("MS_CLIENT_ID") || "";
const MS_CLIENT_SECRET = Deno.env.get("MS_CLIENT_SECRET") || "";
const MS_TENANT = Deno.env.get("MS_TENANT") || "common"; // 'common' supports any org
const MS_AUTH_URL = `https://login.microsoftonline.com/${MS_TENANT}/oauth2/v2.0/authorize`;
const MS_TOKEN_URL = `https://login.microsoftonline.com/${MS_TENANT}/oauth2/v2.0/token`;
const MS_USERINFO_URL = "https://graph.microsoft.com/v1.0/me";

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function getBaseUrl(req: Request): string {
  const url = new URL(req.url);
  return `${url.protocol}//${url.host}`;
}

/** Build the Google OAuth redirect URL */
export function buildGoogleAuthUrl(baseUrl: string, state: string): string {
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: `${baseUrl}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    access_type: "offline",
    prompt: "select_account",
  });
  return `${GOOGLE_AUTH_URL}?${params}`;
}

/** Build the Microsoft OAuth redirect URL */
export function buildMicrosoftAuthUrl(baseUrl: string, state: string): string {
  const params = new URLSearchParams({
    client_id: MS_CLIENT_ID,
    redirect_uri: `${baseUrl}/api/auth/microsoft/callback`,
    response_type: "code",
    scope: "openid email profile User.Read",
    state,
    prompt: "select_account",
  });
  return `${MS_AUTH_URL}?${params}`;
}

interface OAuthUserProfile {
  provider: "google" | "microsoft";
  provider_id: string;
  email: string;
  full_name: string;
  picture?: string;
}

/** Exchange Google auth code for user profile */
export async function exchangeGoogleCode(
  code: string,
  baseUrl: string,
): Promise<OAuthUserProfile | null> {
  try {
    const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: `${baseUrl}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) return null;
    const tokens = await tokenRes.json();

    const userRes = await fetch(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!userRes.ok) return null;
    const profile = await userRes.json();

    return {
      provider: "google",
      provider_id: profile.sub,
      email: profile.email,
      full_name: profile.name,
      picture: profile.picture,
    };
  } catch {
    return null;
  }
}

/** Exchange Microsoft auth code for user profile */
export async function exchangeMicrosoftCode(
  code: string,
  baseUrl: string,
): Promise<OAuthUserProfile | null> {
  try {
    const tokenRes = await fetch(MS_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: MS_CLIENT_ID,
        client_secret: MS_CLIENT_SECRET,
        redirect_uri: `${baseUrl}/api/auth/microsoft/callback`,
        grant_type: "authorization_code",
        scope: "openid email profile User.Read",
      }),
    });
    if (!tokenRes.ok) return null;
    const tokens = await tokenRes.json();

    const userRes = await fetch(MS_USERINFO_URL, {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!userRes.ok) return null;
    const profile = await userRes.json();

    return {
      provider: "microsoft",
      provider_id: profile.id,
      email: profile.mail || profile.userPrincipalName,
      full_name: profile.displayName,
    };
  } catch {
    return null;
  }
}

/**
 * Find or create a user from an OAuth profile.
 * Returns: { token, isNewUser }
 *   - isNewUser: true if this is their first login (redirect to complete-profile)
 */
export async function findOrCreateOAuthUser(
  profile: OAuthUserProfile,
): Promise<{ token: string; isNewUser: boolean } | null> {
  try {
    // Check if user already exists with this email
    const existingUser = await getUserByEmail(profile.email);

    if (existingUser) {
      const token = await createJWT(existingUser);
      return { token, isNewUser: false };
    }

    // New user — create a minimal tenant and user record
    // They will be prompted to complete their profile
    const tenant = await createTenant(
      `${profile.full_name}'s Workspace`,
    );

    const newUser = await createUser({
      email: profile.email,
      full_name: profile.full_name,
      password_hash: undefined,
      auth_provider: profile.provider,
      provider_id: profile.provider_id,
      role: "admin",
      tenant_id: tenant.tenant_id,
      is_active: true,
    });

    const token = await createJWT(newUser);
    return { token, isNewUser: true };
  } catch {
    return null;
  }
}
