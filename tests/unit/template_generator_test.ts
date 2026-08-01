import {
  assertEquals,
  assertRejects,
} from "https://deno.land/std@0.216.0/assert/mod.ts";
import { generateTemplate } from "../../backend/services/templateGenerator.ts";

Deno.test("generateTemplate falls back to mock provider when no OpenAI key is configured", async () => {
  const originalProvider = Deno.env.get("TEMPLATE_PROVIDER");
  Deno.env.set("TEMPLATE_PROVIDER", "mock");

  const result = await generateTemplate("Draft a partnership MOU.");

  assertEquals(result.title.startsWith("Generated:"), true);
  assertEquals(result.category, "Generated");
  assertEquals(typeof result.content_html, "string");

  if (originalProvider === undefined) Deno.env.delete("TEMPLATE_PROVIDER");
  else Deno.env.set("TEMPLATE_PROVIDER", originalProvider);
});

Deno.test("callOpenAI throws when OPENAI_API_KEY is missing on provider openai", async () => {
  const originalProvider = Deno.env.get("TEMPLATE_PROVIDER");
  const originalKey = Deno.env.get("OPENAI_API_KEY");

  Deno.env.set("TEMPLATE_PROVIDER", "openai");
  Deno.env.delete("OPENAI_API_KEY");

  await assertRejects(
    async () => {
      await generateTemplate("Draft a partnership MOU.");
    },
    Error,
    "OPENAI_API_KEY not configured",
  );

  if (originalProvider === undefined) Deno.env.delete("TEMPLATE_PROVIDER");
  else Deno.env.set("TEMPLATE_PROVIDER", originalProvider);

  if (originalKey === undefined) Deno.env.delete("OPENAI_API_KEY");
  else Deno.env.set("OPENAI_API_KEY", originalKey);
});
