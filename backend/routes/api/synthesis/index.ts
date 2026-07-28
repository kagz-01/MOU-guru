import { Handlers } from "$fresh/server.ts";
import { getAllMOUs } from "../../../../database/models/mou.ts";
import { generateThematicSynthesis } from "../../../services/hybrid-ai.ts";

export const handler: Handlers = {
  async GET(_req) {
    try {
      const allMOUs = await getAllMOUs(
        String(process.env.DEFAULT_TENANT_ID ?? ""),
      );

      // Filter to active/pending — the most strategically relevant
      const activeMOUs = allMOUs.filter(
        (m) => m.status === "Active" || m.status === "Pending Approval",
      );

      const report = await generateThematicSynthesis(activeMOUs);

      return new Response(JSON.stringify(report), {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-cache",
        },
      });
    } catch (err) {
      console.error("[Synthesis API] Failed:", err);
      return new Response(
        JSON.stringify({ error: "Failed to generate synthesis report" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};
