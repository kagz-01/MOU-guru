#!/usr/bin/env -S deno run -A --watch=static/,backend/static/,backend/routes/,frontend/

// The actual Fresh dev entrypoint is in backend/dev.ts. It resolves backend routes
// and starts the app through the root main.ts configuration.
import "./backend/dev.ts";
