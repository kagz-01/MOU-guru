#!/usr/bin/env -S deno run -A --watch=../static/,static/,routes/,./

import dev from "$fresh/dev.ts";
import { load } from "$std/dotenv/mod.ts";

await load({ export: true, allowEmptyValues: true });
await dev(import.meta.url, "../main.ts");
