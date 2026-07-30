import { HandlerContext } from "$fresh/server.ts";
import { execute } from "../../../../../utils/db.ts";

export const handler = {
  async GET(req: Request, ctx: HandlerContext) {
    try {
      const mouId = ctx.params.id;
      const url = new URL(req.url);
      const partyId = url.searchParams.get("party_id");

      if (!partyId) {
        return new Response(JSON.stringify({ error: "party_id is required" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }

      // 1. Fetch invites for this party on this MOU
      const result = await execute({
        sql: `
          SELECT invite_id, channel, recipient, status, created_at 
          FROM invite_tokens 
          WHERE mou_id = $1 AND party_id = $2
          ORDER BY created_at DESC
        `,
        args: [mouId, partyId],
      });

      return new Response(JSON.stringify({ history: result.rows }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (error: any) {
      console.error("[Invite History API Error]", error);
      return new Response(
        JSON.stringify({ message: "Internal server error" }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        },
      );
    }
  },
};
