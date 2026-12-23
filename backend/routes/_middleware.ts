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
import {
  DEFAULT_AUTH_LANG,
  SUPPORTED_AUTH_LANGS,
} from "../utils/auth_locale.ts";

// Cache for user active status (60s TTL) to avoid DB hit per request
const _activeCache = new Map<
  string,
  { isActive: boolean; expiresAt: number }
>();

interface State {
  user?: {
    id: string;
    email: string;
    name: string;
    role: string;
    tenant_id: string;
    is_demo: boolean;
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
    "/terms",
    "/explore",
    "/solutions",
    "/about",
    "/contact",
  ]);
  // Complete-profile is semi-protected: it requires an auth_token but is a soft redirect
  const semiPublicPaths = new Set([
    "/complete-profile",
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
    semiPublicPaths.has(url.pathname) ||
    url.pathname.startsWith("/static/") ||
    isStaticAsset
  ) {
    const res = await ctx.next();
    logger.info("request completed", { ...requestMeta, status: res.status });
    return applySecurityHeaders(res);
  }

  // Allow auth API endpoints (signup/login) to be public but rate limited
  if (url.pathname.startsWith("/api/auth")) {
    const method = req.method.toUpperCase();
    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      const cookies = req.headers.get("cookie") || "";
      const tokenMatch = cookies.match(/auth_token=([^;]+)/);
      const bearerToken = req.headers.get("authorization")?.match(
        /^Bearer\s+(.+)$/i,
      )?.[1];
      const token = tokenMatch?.[1] || bearerToken;
      const payload = token ? await verifyJWT(token) : null;
      if (payload?.is_demo === true && url.pathname !== "/api/auth/logout") {
        const demoWriteResponse = forbidGuestWrites(req, {
          id: typeof payload.user_id === "string" ? payload.user_id : "",
          is_demo: true,
        });
        if (demoWriteResponse) return applySecurityHeaders(demoWriteResponse);
      }
    }

    const authRateLimitKey = `auth:${rateLimitKey}`;
    const authRateLimited = rateLimiter.check(req, authRateLimitKey);
    if (authRateLimited) {
      logger.warn("auth rate limit exceeded", {
        ...requestMeta,
        rateLimitKey: authRateLimitKey,
      });
      return applySecurityHeaders(authRateLimited);
    }
    const res = await ctx.next();
    logger.info("request completed", { ...requestMeta, status: res.status });
    return applySecurityHeaders(res);
  }

  // Dev endpoints only available in development mode — NEVER in production
  if (
    Deno.env.get("ALLOW_DEV_ENDPOINTS") === "true" &&
    Deno.env.get("DENO_ENV") !== "production"
  ) {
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

  // Enforce request size limit for all API routes (10MB max)
  if (url.pathname.startsWith("/api")) {
    const contentLength = req.headers.get("content-length");
    if (contentLength && parseInt(contentLength, 10) > 10 * 1024 * 1024) {
      logger.warn("request too large", { ...requestMeta, contentLength });
      return applySecurityHeaders(
        new Response(
          JSON.stringify({ error: "Payload too large" }),
          { status: 413, headers: { "Content-Type": "application/json" } },
        ),
      );
    }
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
    is_demo: payload.is_demo === true,
  };

  // Resolve language preference for SSR: user -> tenant -> cookie -> default
  try {
    // 1) try per-user preference
    const userId = ctx.state.user.id;
    if (userId) {
      const { getUserById } = await import("../../database/models/user.ts");
      const dbUser = await getUserById(userId, ctx.state.user.tenant_id);
      if (
        dbUser?.preferred_language &&
        SUPPORTED_AUTH_LANGS.some((l) => l.code === dbUser.preferred_language)
      ) {
        // attach as header for downstream renderers
        req.headers.set("x-user-lang", dbUser.preferred_language);
      }
    }

    // 2) tenant preference
    const { getTenantById } = await import("../../database/models/tenant.ts");
    const tenant = await getTenantById(ctx.state.user.tenant_id);
    if (
      tenant?.preferred_language &&
      SUPPORTED_AUTH_LANGS.some((l) => l.code === tenant.preferred_language)
    ) {
      if (!req.headers.get("x-user-lang")) {
        req.headers.set("x-tenant-lang", tenant.preferred_language);
      }
    }

    // 3) cookie fallback
    const cookieLangMatch = cookies.match(/lang=([^;]+)/);
    const cookieLang = cookieLangMatch ? cookieLangMatch[1] : null;
    if (cookieLang && SUPPORTED_AUTH_LANGS.some((l) => l.code === cookieLang)) {
      if (
        !req.headers.get("x-user-lang") && !req.headers.get("x-tenant-lang")
      ) {
        req.headers.set("x-cookie-lang", cookieLang);
      }
    }

    // 4) default
    if (
      !req.headers.get("x-user-lang") && !req.headers.get("x-tenant-lang") &&
      !req.headers.get("x-cookie-lang")
    ) {
      req.headers.set("x-default-lang", DEFAULT_AUTH_LANG);
    }
  } catch (_e) {
    // ignore language resolution errors
  }

  // Verify user is still active (cached for 60s to avoid DB hit per request)
  const userId = ctx.state.user.id as string;
  if (userId) {
    const activeCacheKey = `user_active:${userId}`;
    const cachedActive = _activeCache.get(activeCacheKey);
    const now = Date.now();

    if (cachedActive !== undefined && cachedActive.expiresAt > now) {
      if (!cachedActive.isActive) {
        return applySecurityHeaders(
          new Response("", {
            status: 303,
            headers: {
              Location: "/login",
              "Set-Cookie":
                "auth_token=; Path=/; HttpOnly; Max-Age=0; SameSite=Strict",
            },
          }),
        );
      }
    } else {
      try {
        const { getUserById } = await import(
          "../../database/models/user.ts"
        );
        const dbUser = await getUserById(userId, tenantId);
        const isActive = !!dbUser?.is_active;
        _activeCache.set(activeCacheKey, { isActive, expiresAt: now + 60000 });

        if (!isActive) {
          logger.warn("deactivated user blocked", {
            ...requestMeta,
            userId,
          });
          return applySecurityHeaders(
            new Response("", {
              status: 303,
              headers: {
                Location: "/login",
                "Set-Cookie":
                  "auth_token=; Path=/; HttpOnly; Max-Age=0; SameSite=Strict",
              },
            }),
          );
        }
      } catch {
        // If DB check fails, allow the request (fail open for availability)
      }
    }
  }

  // Now that ctx.state.user is set, run the guest-write guard with the verified user
  const forbiddenResponse = forbidGuestWrites(req, ctx.state.user ?? null);
  if (forbiddenResponse) {
    logger.warn("guest write blocked", {
      ...requestMeta,
      userId: ctx.state.user?.id,
    });
    return forbiddenResponse;
  }

  // Profile completeness check: if tenant org name is missing, redirect to complete-profile
  // Only for page requests (not API calls), and skip if already on complete-profile
  const isPageRequest = !url.pathname.startsWith("/api") &&
    !isStaticAsset &&
    !url.pathname.startsWith("/_frsh/");
  const isCompleteProfilePage = url.pathname === "/complete-profile";

  if (isPageRequest && !isCompleteProfilePage && tenantId) {
    try {
      const { getTenantById } = await import("../../database/models/tenant.ts");
      const tenant = await getTenantById(tenantId);
      // If tenant name is missing or is the auto-generated workspace name
      if (
        tenant && (
          !tenant.name ||
          tenant.name === `${ctx.state.user?.name}'s Workspace` ||
          tenant.name.endsWith("'s Workspace")
        ) && !tenant.industry && !tenant.country
      ) {
        logger.info("incomplete tenant profile, redirecting", {
          ...requestMeta,
          tenantId,
        });
        return applySecurityHeaders(
          new Response("", {
            status: 303,
            headers: { Location: "/complete-profile?required=1" },
          }),
        );
      }
    } catch {
      // If DB check fails, allow the request (fail open for availability)
    }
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
