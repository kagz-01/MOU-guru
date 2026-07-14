#!/usr/bin/env -S deno run -A --watch=static/,backend/static/,backend/routes/,frontend/

import dev from "$fresh/dev.ts";
// don't import a Tailwind or unrelated config here — dev() expects a FreshConfig-compatible options object.
// If you need the Tailwind config elsewhere, import it in the file that uses it.

import { load } from "$std/dotenv/mod.ts";
await load({ export: true, allowEmptyValues: true });

await dev(import.meta.url, "./main.ts");
