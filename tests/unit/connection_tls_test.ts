import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { createParams } from "https://deno.land/x/postgres@v0.17.0/connection/connection_params.ts";

Deno.test("createParams keeps CA certificates for TLS validation", () => {
  const params = createParams({
    hostname: "db.example.com",
    database: "app",
    user: "user",
    password: "pass",
    tls: {
      enabled: true,
      enforce: true,
      caCertificates: [
        "-----BEGIN CERTIFICATE-----\nMIIB\n-----END CERTIFICATE-----\n",
      ],
    },
  });

  assertEquals(params.tls.enabled, true);
  assertEquals(params.tls.enforce, true);
  assertEquals(params.tls.caCertificates.length, 1);
  assertEquals(
    params.tls.caCertificates[0].includes("BEGIN CERTIFICATE"),
    true,
  );
});
