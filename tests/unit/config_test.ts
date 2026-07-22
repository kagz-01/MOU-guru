import {
  assert,
  assertEquals,
  assertThrows,
} from "https://deno.land/std@0.201.0/testing/asserts.ts";
import {
  ensureRuntimeConfig,
  validateRuntimeConfig,
} from "../../utils/config.ts";
import { getAuthRuntimeConfig } from "../../utils/auth.ts";

Deno.test("validateRuntimeConfig warns about missing JWT in development", () => {
  const result = validateRuntimeConfig({ APP_ENV: "development" });
  assertEquals(result.isValid, true);
  assert(result.warnings.some((warning) => warning.includes("JWT_SECRET")));
});

Deno.test("ensureRuntimeConfig throws in production when JWT secret is missing", () => {
  assertThrows(() => {
    ensureRuntimeConfig({
      APP_ENV: "production",
      DATABASE_URL:
        "postgresql://user:password@localhost:26257/mou_records?sslmode=disable",
    });
  }, Error);
});

Deno.test("getAuthRuntimeConfig rejects insecure defaults in production", () => {
  const result = getAuthRuntimeConfig({
    APP_ENV: "production",
    DEFAULT_LOGIN_PASSWORD: "",
  });

  assertEquals(result.isValid, false);
  assert(result.errors.some((error) => error.includes("JWT_SECRET")));
  assert(
    result.errors.some((error) => error.includes("DEFAULT_LOGIN_PASSWORD")),
  );
});
