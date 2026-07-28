import { Handlers } from "$fresh/server.ts";
import { getAllMOUs } from "../../../../database/models/mou.ts";
import { semanticSearch } from "../../../services/semantic-search.ts";

export const handler: Handlers = {
  async GET(req) {
    const url = new URL(req.url);
    const query = url.searchParams.get("q")?.trim();
    const topK = Math.min(Number(url.searchParams.get("limit") ?? "5"), 20);

    if (!query || query.length < 3) {
      return new Response(
        JSON.stringify({ error: "Query must be at least 3 characters." }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    try {
      const allMOUs = await getAllMOUs(
        String(process.env.DEFAULT_TENANT_ID ?? ""),
      );
      const results = await semanticSearch(query, allMOUs, topK);

      return new Response(
        JSON.stringify({ query, results, total: allMOUs.length }),
        { headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("[Search API] Failed:", err);
      return new Response(
        JSON.stringify({ error: "Search failed. Please try again." }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};
