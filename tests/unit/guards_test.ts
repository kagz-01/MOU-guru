import {
  assert,
  assertEquals,
} from "https://deno.land/std@0.201.0/testing/asserts.ts";
import {
  applySecurityHeaders,
  buildSecurityHeaders,
  createInMemoryRateLimiter,
  jsonError,
} from "../../utils/guards.ts";

Deno.test("buildSecurityHeaders includes basic hardening headers", () => {
  const headers = buildSecurityHeaders();
  assertEquals(headers.get("X-Content-Type-Options"), "nosniff");
  assertEquals(headers.get("X-Frame-Options"), "DENY");
  assert(
    headers.get("Content-Security-Policy")?.includes("default-src 'self'"),
  );
});

Deno.test("applySecurityHeaders preserves status and adds security headers", async () => {
  const res = new Response(JSON.stringify({ ok: true }), { status: 200 });
  const wrapped = applySecurityHeaders(res);
  assertEquals(wrapped.status, 200);
  assertEquals(wrapped.headers.get("X-Frame-Options"), "DENY");
});

Deno.test("jsonError returns JSON payload for guard failures", async () => {
  const res = jsonError(403, "forbidden", "blocked");
  assertEquals(res.status, 403);
  assertEquals((await res.json()).message, "blocked");
});

Deno.test("createInMemoryRateLimiter blocks excess requests", async () => {
  const limiter = createInMemoryRateLimiter({
    windowMs: 60_000,
    maxRequests: 2,
  });
  const req = new Request("https://example.com/api/test");

  assertEquals(limiter.check(req, "tenant-a"), null);
  assertEquals(limiter.check(req, "tenant-a"), null);

  const blocked = limiter.check(req, "tenant-a");
  assert(blocked);
  assertEquals(blocked?.status, 429);
});
