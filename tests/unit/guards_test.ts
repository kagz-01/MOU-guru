import {
  assert,
  assertEquals,
} from "https://deno.land/std@0.201.0/testing/asserts.ts";
import {
  applySecurityHeaders,
  buildSecurityHeaders,
  createInMemoryRateLimiter,
  forbidGuestWrites,
  jsonError,
} from "../../utils/guards.ts";

Deno.test("buildSecurityHeaders includes basic hardening headers", () => {
  const headers = buildSecurityHeaders();
  assertEquals(headers.get("X-Content-Type-Options"), "nosniff");
  assertEquals(headers.get("X-Frame-Options"), "SAMEORIGIN");
  assert(
    headers.get("Content-Security-Policy")?.includes("default-src 'self'"),
  );
});

Deno.test("applySecurityHeaders preserves status and adds security headers", () => {
  const res = new Response(JSON.stringify({ ok: true }), { status: 200 });
  const wrapped = applySecurityHeaders(res);
  assertEquals(wrapped.status, 200);
  assertEquals(wrapped.headers.get("X-Frame-Options"), "SAMEORIGIN");
});

Deno.test("jsonError returns JSON payload for guard failures", async () => {
  const res = jsonError(403, "forbidden", "blocked");
  assertEquals(res.status, 403);
  assertEquals((await res.json()).message, "blocked");
});

Deno.test("createInMemoryRateLimiter blocks excess requests", () => {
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

Deno.test("demo preview sessions cannot perform write requests", async () => {
  const response = forbidGuestWrites(
    new Request("https://example.com/api/mou/create", { method: "POST" }),
    { id: "demo-user", is_demo: true },
  );

  assert(response);
  assertEquals(response.status, 403);
  assertEquals((await response.json()).error, "demo_read_only");
});

Deno.test("demo preview sessions can read", () => {
  const response = forbidGuestWrites(
    new Request("https://example.com/dashboard", { method: "GET" }),
    { id: "demo-user", is_demo: true },
  );

  assertEquals(response, null);
});

Deno.test("regular authenticated sessions can perform write requests", () => {
  const response = forbidGuestWrites(
    new Request("https://example.com/api/mou/create", { method: "POST" }),
    { id: "regular-user" },
  );

  assertEquals(response, null);
});
