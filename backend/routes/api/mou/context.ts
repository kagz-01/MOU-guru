// backend/routes/api/mou/context.ts
// Returns user context for dynamic MOU creation:
// - Previous MOUs (for reusing party names, structures)
// - Agreement type usage stats
// - Tenant settings (default governing law, etc.)
import { Handlers } from "$fresh/server.ts";
import { authenticateRequest } from "../../../../utils/auth_helpers.ts";
import { queryObject } from "../../../../database/connection.ts";

export const handler: Handlers = {
  async GET(req) {
    try {
      const decoded = await authenticateRequest(req);
      if (!decoded?.user_id) {
        return new Response("Unauthorized", { status: 401 });
      }

      const tenantId = (decoded as Record<string, unknown>).tenant_id as string;
      if (!tenantId) {
        return new Response(
          JSON.stringify({ error: "Tenant context required" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      // Fetch previous MOUs for this tenant (last20)
      const previousMous = await queryObject<{
        mou_id: string;
        title: string;
        agreement_type: string;
        party_names: string[];
        governing_law: string;
        description: string;
        created_at: string;
      }>(
        `SELECT mou_id, title, agreement_type, party_names, governing_law,
                description, created_at
         FROM mous
         WHERE tenant_id = $1 AND status != 'Draft'
         ORDER BY created_at DESC
         LIMIT 20`,
        [tenantId],
      );

      // Count agreement types used
      const typeStats = await queryObject<{
        agreement_type: string;
        count: number;
      }>(
        `SELECT agreement_type, COUNT(*) as count
         FROM mous
         WHERE tenant_id = $1 AND agreement_type IS NOT NULL AND agreement_type != ''
         GROUP BY agreement_type
         ORDER BY count DESC`,
        [tenantId],
      );

      // Extract unique party names from previous MOUs
      const allPartyNames = new Set<string>();
      for (const mou of previousMous) {
        if (Array.isArray(mou.party_names)) {
          for (const name of mou.party_names) {
            if (name && typeof name === "string") allPartyNames.add(name);
          }
        }
      }

      // Get tenant settings for default governing law
      const tenantSettings = await queryObject<{
        default_governing_law: string | null;
        country: string | null;
      }>(
        `SELECT default_governing_law, country
         FROM tenant_settings
         WHERE tenant_id = $1
         LIMIT 1`,
        [tenantId],
      ).catch(() => []);

      // Generate next reference number
      const lastRef = await queryObject<{ reference_no: string }>(
        `SELECT reference_no FROM mous
         WHERE tenant_id = $1
         ORDER BY created_at DESC LIMIT 1`,
        [tenantId],
      );

      let nextRef = "MOU-2026-001";
      if (lastRef[0]?.reference_no) {
        const match = lastRef[0].reference_no.match(/(\d+)$/);
        if (match) {
          const num = parseInt(match[1]) + 1;
          nextRef = lastRef[0].reference_no.replace(
            /\d+$/,
            String(num).padStart(3, "0"),
          );
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          context: {
            previousMous: previousMous.map((m) => ({
              mou_id: m.mou_id,
              title: m.title,
              agreement_type: m.agreement_type,
              party_names: m.party_names,
              governing_law: m.governing_law,
              description: m.description,
              created_at: m.created_at,
            })),
            typeStats: typeStats.map((t) => ({
              type: t.agreement_type,
              count: Number(t.count),
            })),
            uniquePartyNames: Array.from(allPartyNames),
            defaultGoverningLaw: tenantSettings[0]?.default_governing_law ||
              "Laws of Kenya",
            country: tenantSettings[0]?.country || "Kenya",
            suggestedRef: nextRef,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("Failed to fetch MOU context:", err);
      return new Response(
        JSON.stringify({ error: "Failed to load context" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};
