// routes/_middleware.ts
import { MiddlewareHandlerContext } from "$fresh/server.ts";
import { verifyJWT } from "../../utils/auth.ts";
import {
  applySecurityHeaders,
  createInMemoryRateLimiter,
  forbidGuestWrites,
  jsonError,
} from "../../utils/guards.ts";
import { createLogger } from "../../utils/logger.ts";

interface State {
  user?: {
    id: string;
    email: string;
    name: string;
    role: string;
    tenant_id: string;
  };
}

const rateLimiter = createInMemoryRateLimiter({
  windowMs: 60_000,
  maxRequests: 60,
});
const logger = createLogger("middleware");

export async function handler(
  req: Request,
  ctx: MiddlewareHandlerContext<State>,
) {
  const url = new URL(req.url);
  const requestId = crypto.randomUUID();
  const requestMeta = {
    requestId,
    method: req.method,
    path: url.pathname,
    userAgent: req.headers.get("user-agent") || "unknown",
  };
  logger.info("request started", requestMeta);

  // Skip auth for public routes and static assets
  const publicPaths = new Set([
    "/",
    "/login",
    "/signup",
    "/explore",
    "/solutions",
    "/about",
    "/contact",
  ]);
  const isStaticAsset = /\.(css|js|png|jpg|jpeg|svg|gif|ico|woff2?|ttf)$/.test(
    url.pathname,
  );

  const rateLimitKey = req.headers.get("x-forwarded-for") ||
    req.headers.get("cf-connecting-ip") || "local";

  // Skip rate limiting for static assets to prevent false positives on page loads
  if (!isStaticAsset && !url.pathname.startsWith("/_frsh/")) {
    const rateLimitedResponse = rateLimiter.check(req, rateLimitKey);
    if (rateLimitedResponse) {
      logger.warn("rate limit exceeded", { ...requestMeta, rateLimitKey });
      return applySecurityHeaders(rateLimitedResponse);
    }
  }

  if (
    publicPaths.has(url.pathname) ||
    url.pathname.startsWith("/static/") ||
    isStaticAsset
  ) {
    const res = await ctx.next();
    logger.info("request completed", { ...requestMeta, status: res.status });
    return applySecurityHeaders(res);
  }

  // Allow auth API endpoints (signup/login) to be public
  if (url.pathname.startsWith("/api/auth")) {
    const res = await ctx.next();
    logger.info("request completed", { ...requestMeta, status: res.status });
    return applySecurityHeaders(res);
  }

  // If dev endpoints are explicitly enabled, allow some API paths to bypass auth
  if (Deno.env.get("ALLOW_DEV_ENDPOINTS") === "true") {
    if (
      url.pathname.startsWith("/api/dev") ||
      url.pathname === "/api/reports/generate" ||
      url.pathname === "/api/health" ||
      url.pathname === "/api/mou/analyze"
    ) {
      const res = await ctx.next();
      logger.info("request completed", { ...requestMeta, status: res.status });
      return applySecurityHeaders(res);
    }
  }

  // Allow explicit guest access to dashboard via ?guest=true for reads
  if (
    url.pathname === "/dashboard" && url.searchParams.get("guest") === "true"
  ) {
    // guest reads are allowed; writes will be checked after auth verification would have occurred
    const res = await ctx.next();
    return applySecurityHeaders(res);
  }

  // Get the auth token from cookies
  const cookies = req.headers.get("cookie") || "";
  const tokenMatch = cookies.match(/auth_token=([^;]+)/);

  if (!tokenMatch) {
    // No token: redirect to login for protected routes
    const response = applySecurityHeaders(
      new Response("", {
        status: 303,
        headers: { Location: "/login" },
      }),
    );
    logger.warn("unauthenticated request redirected", {
      ...requestMeta,
      reason: "missing_token",
    });
    return response;
  }

  const token = tokenMatch[1];
  const payload = await verifyJWT(token);

  if (!payload) {
    // Invalid token: redirect to login
    const response = applySecurityHeaders(
      new Response("", {
        status: 303,
        headers: { Location: "/login" },
      }),
    );
    logger.warn("unauthenticated request redirected", {
      ...requestMeta,
      reason: "invalid_token",
    });
    return response;
  }

  // Ensure required payload fields are present and correctly typed
  if (!payload.sub || typeof payload.sub !== "string") {
    const response = applySecurityHeaders(
      new Response("", {
        status: 303,
        headers: { Location: "/login" },
      }),
    );
    logger.warn("unauthenticated request redirected", {
      ...requestMeta,
      reason: "malformed_token",
    });
    return response;
  }

  const tenantId = typeof payload.tenant_id === "string"
    ? payload.tenant_id
    : "";
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      .test(
        tenantId,
      );
  if (Deno.env.get("MOCK_DB") !== "true" && !isUuid) {
    const response = applySecurityHeaders(
      new Response("", {
        status: 303,
        headers: {
          Location: "/login",
          "Set-Cookie":
            "auth_token=; Path=/; HttpOnly; Max-Age=0; SameSite=Strict",
        },
      }),
    );
    logger.warn("stale or invalid tenant session cleared", {
      ...requestMeta,
      reason: "invalid_tenant_id",
    });
    return response;
  }

  // Set user data in the context state (use safe defaults)
  ctx.state.user = {
    id: payload.user_id || payload.sub,
    email: typeof payload.email === "string" ? payload.email : "",
    name: typeof payload.name === "string" ? payload.name : "",
    role: typeof payload.role === "string" ? payload.role : "",
    tenant_id: tenantId,
  };

  // Now that ctx.state.user is set, run the guest-write guard with the verified user
  const forbiddenResponse = forbidGuestWrites(req, ctx.state.user ?? null);
  if (forbiddenResponse) {
    logger.warn("guest write blocked", {
      ...requestMeta,
      userId: ctx.state.user?.id,
    });
    return forbiddenResponse;
  }

  // For admin-only routes, check user role
  if (
    (url.pathname.startsWith("/admin") ||
      url.pathname.startsWith("/api/admin")) &&
    payload.role !== "admin"
  ) {
    logger.warn("admin access denied", {
      ...requestMeta,
      userId: ctx.state.user?.id,
      role: payload.role,
    });
    return jsonError(403, "forbidden", "Admin role required");
  }

  const res = await ctx.next();
  logger.info("request completed", {
    ...requestMeta,
    status: res.status,
    userId: ctx.state.user?.id,
  });
  return applySecurityHeaders(res);
}
