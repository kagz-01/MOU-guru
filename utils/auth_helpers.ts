// utils/auth_helpers.ts
// Shared authentication helpers for API route handlers
import { type JWTPayload, verifyJWT } from "./auth.ts";

/**
 * Extract JWT token from Authorization header or auth_token cookie.
 */
export function extractToken(req: Request): string | null {
  const authHeader = req.headers.get("Authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.substring(7);
  }
  const cookies = req.headers.get("cookie") || "";
  const match = cookies.match(/auth_token=([^;]+)/);
  return match ? match[1] : null;
}

/**
 * Authenticate a request and return the decoded JWT payload.
 * Returns null if authentication fails.
 */
export async function authenticateRequest(
  req: Request,
): Promise<JWTPayload | null> {
  const token = extractToken(req);
  if (!token) return null;
  return await verifyJWT(token);
}
