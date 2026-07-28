import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import {
  getPartiesByMOU,
  setPartyApprovalStatus,
} from "../../../../../database/models/mou_parties.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    try {
      const { id } = ctx.params;
      const cookies = req.headers.get("cookie");
      const tokenMatch = cookies?.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;
      if (!token) {
        return new Response(JSON.stringify({ message: "Unauthorized" }), {
          status: 401,
        });
      }

      const user = await verifyJWT(token) as unknown as {
        tenant_id?: string;
        user_id?: string;
        email?: string;
      };
      if (!user?.tenant_id) {
        return new Response(
          JSON.stringify({ message: "Tenant context required" }),
          { status: 403 },
        );
      }

      const body = await req.json().catch(() => ({}));
      const partyId = body?.party_id;
      const approvalStatus = body?.approval_status;
      const reviewComments = body?.review_comments ?? null;

      if (!partyId || !approvalStatus) {
        return new Response(
          JSON.stringify({
            message: "party_id and approval_status are required",
          }),
          { status: 400 },
        );
      }

      if (
        !["Pending", "Approved", "Rejected", "Not Required"].includes(
          approvalStatus,
        )
      ) {
        return new Response(
          JSON.stringify({ message: "Invalid approval_status" }),
          { status: 400 },
        );
      }

      const parties = await getPartiesByMOU(id);
      const party = parties.find((p) => String(p.party_id) === String(partyId));
      if (!party) {
        return new Response(
          JSON.stringify({ message: "Party not assigned to this MOU" }),
          { status: 404 },
        );
      }

      await setPartyApprovalStatus(
        Number(id),
        Number(partyId),
        approvalStatus,
        reviewComments,
      );

      return new Response(
        JSON.stringify({ message: "Party approval status updated" }),
        { status: 200 },
      );
    } catch (err) {
      const message = err instanceof Error
        ? err.message
        : "Failed to update approval status";
      return new Response(JSON.stringify({ message }), { status: 500 });
    }
  },
};
