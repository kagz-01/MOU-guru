// backend/services/oauth.ts
// OAuth 2.0 service for Google, Microsoft, and Apple authentication.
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
const MS_AUTH_URL =
  `https://login.microsoftonline.com/${MS_TENANT}/oauth2/v2.0/authorize`;
const MS_TOKEN_URL =
  `https://login.microsoftonline.com/${MS_TENANT}/oauth2/v2.0/token`;
const MS_USERINFO_URL = "https://graph.microsoft.com/v1.0/me";

// ─── Apple ────────────────────────────────────────────────────────────────────

const APPLE_CLIENT_ID = Deno.env.get("APPLE_CLIENT_ID") || ""; // Service ID (e.g. com.mouguru.web)
const APPLE_TEAM_ID = Deno.env.get("APPLE_TEAM_ID") || "";
const APPLE_KEY_ID = Deno.env.get("APPLE_KEY_ID") || "";
const APPLE_PRIVATE_KEY = Deno.env.get("APPLE_PRIVATE_KEY") || ""; // PEM string
const APPLE_AUTH_URL = "https://appleid.apple.com/auth/authorize";
const APPLE_TOKEN_URL = "https://appleid.apple.com/auth/token";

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

/** Build the Apple OAuth redirect URL (response_mode=form_post required by Apple) */
export function buildAppleAuthUrl(
  baseUrl: string,
  state: string,
  nonce: string,
): string {
  const params = new URLSearchParams({
    client_id: APPLE_CLIENT_ID,
    redirect_uri: `${baseUrl}/api/auth/apple/callback`,
    response_type: "code id_token",
    response_mode: "form_post",
    scope: "name email",
    state,
    nonce,
  });
  return `${APPLE_AUTH_URL}?${params}`;
}

interface OAuthUserProfile {
  provider: "google" | "microsoft" | "apple";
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
    if (!tokenRes.ok) {
      const errorBody = await tokenRes.text();
      console.error(
        `[OAuth] Google token exchange failed (${tokenRes.status}):`,
        errorBody,
      );
      return null;
    }
    const tokens = await tokenRes.json();

    const userRes = await fetch(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!userRes.ok) {
      const errorBody = await userRes.text();
      console.error(
        `[OAuth] Google userinfo fetch failed (${userRes.status}):`,
        errorBody,
      );
      return null;
    }
    const profile = await userRes.json();

    return {
      provider: "google",
      provider_id: profile.sub,
      email: profile.email,
      full_name: profile.name,
      picture: profile.picture,
    };
  } catch (err) {
    console.error("[OAuth] Google exchangeGoogleCode error:", err);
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
 * Exchange Apple auth code for user profile.
 * Apple uses signed JWTs (client_secret) and returns an id_token.
 * We decode the id_token to get the user's email/sub without a second request.
 */
export async function exchangeAppleCode(
  code: string,
  idToken: string | undefined,
  baseUrl: string,
): Promise<OAuthUserProfile | null> {
  try {
    // If we already have the id_token from the form_post, decode it directly
    // (Apple only sends user info on the FIRST login via form_post)
    if (idToken) {
      const payload = decodeAppleIdToken(idToken);
      if (payload) {
        return {
          provider: "apple",
          provider_id: payload.sub,
          email: payload.email || `${payload.sub}@privaterelay.appleid.com`,
          full_name: payload.sub, // Will be overridden by form_post user field
        };
      }
    }

    // Fallback: exchange code for tokens (requires client_secret JWT)
    if (!APPLE_CLIENT_ID || !APPLE_TEAM_ID || !APPLE_KEY_ID) {
      return null;
    }

    const clientSecret = await buildAppleClientSecret(baseUrl);
    if (!clientSecret) return null;

    const tokenRes = await fetch(APPLE_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: APPLE_CLIENT_ID,
        client_secret: clientSecret,
        redirect_uri: `${baseUrl}/api/auth/apple/callback`,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) return null;
    const tokens = await tokenRes.json();

    const decoded = tokens.id_token
      ? decodeAppleIdToken(tokens.id_token)
      : null;
    if (!decoded) return null;

    return {
      provider: "apple",
      provider_id: decoded.sub,
      email: decoded.email || `${decoded.sub}@privaterelay.appleid.com`,
      full_name: decoded.sub,
    };
  } catch {
    return null;
  }
}

/** Decode Apple's id_token (JWT) — no signature verification needed for basic claims */
function decodeAppleIdToken(
  token: string,
): { sub: string; email?: string } | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = JSON.parse(
      atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")),
    );
    if (!payload.sub) return null;
    return { sub: payload.sub, email: payload.email };
  } catch {
    return null;
  }
}

/**
 * Build Apple's client_secret (a signed JWT).
 * Requires APPLE_PRIVATE_KEY (ES256 PEM), APPLE_TEAM_ID, APPLE_KEY_ID.
 */
async function buildAppleClientSecret(
  _baseUrl: string,
): Promise<string | null> {
  try {
    // Import the ECDSA key
    const pemContents = APPLE_PRIVATE_KEY
      .replace("-----BEGIN PRIVATE KEY-----", "")
      .replace("-----END PRIVATE KEY-----", "")
      .replace(/\s/g, "");
    const keyData = Uint8Array.from(atob(pemContents), (c) => c.charCodeAt(0));
    const privateKey = await crypto.subtle.importKey(
      "pkcs8",
      keyData,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["sign"],
    );

    const now = Math.floor(Date.now() / 1000);
    const header = btoa(JSON.stringify({ alg: "ES256", kid: APPLE_KEY_ID }));
    const payload = btoa(JSON.stringify({
      iss: APPLE_TEAM_ID,
      iat: now,
      exp: now + 180, // 3 minutes
      aud: "https://appleid.apple.com",
      sub: APPLE_CLIENT_ID,
    }));

    const signingInput = `${header}.${payload}`;
    const signatureBuffer = await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      privateKey,
      new TextEncoder().encode(signingInput),
    );

    const signature = btoa(
      String.fromCharCode(...new Uint8Array(signatureBuffer)),
    );
    return `${signingInput}.${signature}`;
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
  } catch (err) {
    console.error("[OAuth] findOrCreateOAuthUser error:", err);
    return null;
  }
}
