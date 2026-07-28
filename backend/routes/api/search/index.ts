import { Handlers } from "$fresh/server.ts";
import { getAllMOUs } from "../../../../database/models/mou.ts";
import { semanticSearch } from "../../../services/semantic-search.ts";
import { verifyJWT } from "../../../../utils/auth.ts";

export const handler: Handlers = {
  async GET(req) {
    // Authenticate
    const cookies = req.headers.get("cookie") || "";
    const tokenMatch = cookies.match(/auth_token=([^;]+)/);
    const token = tokenMatch ? tokenMatch[1] : null;

    if (!token) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      );
    }

    const user = await verifyJWT(token) as {
      user_id: string;
      tenant_id: string;
    } | null;
    if (!user?.tenant_id) {
      return new Response(
        JSON.stringify({ error: "Invalid session" }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      );
    }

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
      // Tenant-scoped: use the authenticated user's tenant_id
      const allMOUs = await getAllMOUs(user.tenant_id);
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
