// backend/routes/api/legal/search.ts
// Public API endpoint for searching the Legal Knowledge Base.
// Powers the "Cite a Law" feature in the MOU Wizard and Protocol Dossier.

import { Handlers } from "$fresh/server.ts";
import {
  LegalStatute,
  searchLegalStatutes,
} from "../../../engine/tools/legal_context.ts";

export const handler: Handlers = {
  async GET(req, _ctx) {
    const url = new URL(req.url);
    const jurisdiction = url.searchParams.get("jurisdiction") || "Kenya";
    const act_title = url.searchParams.get("act") || undefined;
    const query = url.searchParams.get("q") || undefined;
    const limit = parseInt(url.searchParams.get("limit") || "10", 10);

    if (!query && !act_title) {
      return new Response(
        JSON.stringify({
          error: true,
          message:
            "Provide at least one search parameter: 'q' (keyword search) or 'act' (act name filter).",
        }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    try {
      const statutes: LegalStatute[] = await searchLegalStatutes({
        jurisdiction,
        act_title,
        query,
        limit: Math.min(limit, 20), // cap at 20 results
      });

      return new Response(
        JSON.stringify({
          success: true,
          jurisdiction,
          count: statutes.length,
          statutes: statutes.map((s) => ({
            statute_id: s.statute_id,
            act_title: s.act_title,
            part_title: s.part_title,
            section_title: s.section_title,
            section_number: s.section_number,
            content: s.content,
            keywords: s.keywords,
          })),
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("[Legal Search API] Error:", err);
      return new Response(
        JSON.stringify({
          error: true,
          message: err instanceof Error ? err.message : "Search failed",
        }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};
