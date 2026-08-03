import { Handlers } from "$fresh/server.ts";
import { getAllMOUs } from "../../../../database/models/mou.ts";
import { generateThematicSynthesis } from "../../../services/hybrid-ai.ts";
import { authenticateRequest } from "../../../../utils/auth_helpers.ts";

export const handler: Handlers = {
  async GET(req) {
    try {
      const user = await authenticateRequest(req);
      if (!user) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      const url = new URL(req.url);
      const range = url.searchParams.get("range") || "all";
      const type = url.searchParams.get("type") || "all";

      const tenantId = user.tenant_id;
      if (!tenantId) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }
      const allMOUs = await getAllMOUs(tenantId);

      // Filter to active/pending
      let filtered = allMOUs.filter(
        (m) => m.status === "Active" || m.status === "Pending Approval",
      );

      // Apply date range filter
      if (range !== "all") {
        const now = new Date();
        const cutoffDays = range === "30d" ? 30 : range === "90d" ? 90 : 365;
        const cutoff = new Date(now.getTime() - cutoffDays * 86400 * 1000);
        filtered = filtered.filter((m) => {
          const createdAt = m.created_at ? new Date(m.created_at) : null;
          return createdAt ? createdAt >= cutoff : true;
        });
      }

      // Apply type filter (match against title/description keywords)
      if (type !== "all") {
        const keyword = type.toLowerCase();
        filtered = filtered.filter((m) => {
          const haystack = `${m.title} ${m.description || ""}`.toLowerCase();
          return haystack.includes(keyword);
        });
      }

      const report = await generateThematicSynthesis(filtered);

      // Also return the list of MOUs that were analysed for the UI
      const mouList = filtered.map((m) => ({
        mou_id: m.mou_id,
        title: m.title,
        status: m.status,
        governing_law: m.governing_law || null,
        confidentiality_level: m.confidentiality_level,
      }));

      return new Response(
        JSON.stringify({ ...report, analysed_mous: mouList }),
        {
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": "no-cache",
          },
        },
      );
    } catch (err) {
      console.error("[Synthesis API] Failed:", err);
      return new Response(
        JSON.stringify({ error: "Failed to generate synthesis report" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};
