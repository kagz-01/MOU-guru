import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../utils/auth.ts";
import { getPartyByIdForTenant } from "../../../../database/models/party.ts";
import { buildPartnerCredibilitySummary } from "../../../services/credibility.ts";

export const handler: Handlers = {
  async GET(req) {
    const cookies = req.headers.get("cookie") || "";
    const tokenMatch = cookies.match(/auth_token=([^;]+)/);
    const token = tokenMatch ? tokenMatch[1] : null;

    if (!token) {
      return new Response(
        JSON.stringify({ error: true, message: "Unauthorized" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const user = await verifyJWT(token) as unknown as
      | { tenant_id?: string }
      | null;
    if (!user?.tenant_id) {
      return new Response(
        JSON.stringify({ error: true, message: "Invalid token" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const url = new URL(req.url);
    const partyId = url.searchParams.get("party_id");
    if (!partyId) {
      return new Response(
        JSON.stringify({ error: true, message: "Missing party_id" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const party = await getPartyByIdForTenant(Number(partyId), user.tenant_id);
    if (!party) {
      return new Response(
        JSON.stringify({ error: true, message: "Partner not found" }),
        {
          status: 404,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    try {
      const summary = await buildPartnerCredibilitySummary({
        name: (party as { name: string }).name,
        address: (party as { address?: string }).address,
        type: (party as { type?: string }).type,
      });
      return new Response(JSON.stringify({ success: true, summary }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("[Partner Credibility API]", err);
      return new Response(
        JSON.stringify({
          error: true,
          message: "Failed to build partner credibility summary",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        },
      );
    }
  },
};
