// routes/api/amendments/[id]/withdraw.ts
// Allows the proposer to withdraw their own amendment
import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { getAmendmentById, updateAmendmentStatus } from "../../../../../database/models/amendment.ts";
import { dispatchMouNotification } from "../../../../../database/models/notification.ts";

export const handler: Handlers = {
  async PATCH(req, ctx) {
    const { id: amendmentId } = ctx.params;
    try {
      const cookies = req.headers.get("cookie") || "";
      const tokenMatch = cookies.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      if (!token) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      const decoded = await verifyJWT(token) as {
        user_id: string;
        name: string;
      } | null;
      if (!decoded) {
        return new Response(JSON.stringify({ error: "Invalid session" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      const amendment = await getAmendmentById(amendmentId);
      if (!amendment) {
        return new Response(JSON.stringify({ error: "Amendment not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" },
        });
      }

      if (amendment.status !== "Proposed") {
        return new Response(
          JSON.stringify({ error: `Cannot withdraw amendment with status "${amendment.status}"` }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      // Only the proposer can withdraw
      if (String(amendment.proposed_by) !== String(decoded.user_id) &&
          String(amendment.proposed_by) !== String(decoded.name)) {
        return new Response(
          JSON.stringify({ error: "Only the proposer can withdraw this amendment" }),
          { status: 403, headers: { "Content-Type": "application/json" } },
        );
      }

      // Withdraw the amendment
      await updateAmendmentStatus(amendmentId, "Rejected", decoded.user_id, "Withdrawn by proposer");

      // Notify all parties
      await dispatchMouNotification(
        amendment.mou_id,
        amendment.proposed_by,
        `↩️ Amendment Withdrawn`,
        `Amendment "${amendment.title}" has been withdrawn by the proposer.`,
        "info",
        "amendment",
        amendment.mou_id,
      );

      return new Response(
        JSON.stringify({ success: true, message: "Amendment withdrawn" }),
        { headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("Amendment withdrawal failed:", err);
      return new Response(JSON.stringify({ error: "Internal error" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  },
};
