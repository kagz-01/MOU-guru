// routes/api/mou/[id]/status.ts
// Transitions MOU status with validation and notifications.
import { Handlers } from "$fresh/server.ts";
import { getAccessibleMOUById, updateMOU } from "../../../../../database/models/mou.ts";
import { getPartiesByMOU } from "../../../../../database/models/mou_parties.ts";
import { getStampByMou } from "../../../../../database/models/stamp.ts";
import { queryObject } from "../../../../../database/connection.ts";

const VALID_TRANSITIONS: Record<string, string[]> = {
  "Draft": ["Pending Approval"],
  "Pending Approval": ["Active", "Draft"],
  "Active": ["Terminated", "Expired", "Renewed"],
  "Expired": ["Renewed", "Terminated"],
  "Terminated": [],
  "Renewed": [],
};

export const handler: Handlers = {
  async POST(req, ctx) {
    const { id } = ctx.params;
    const user = (ctx.state as { user?: { id: string; tenant_id: string; role: string } }).user;
    if (!user?.tenant_id) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    const { target_status, reason } = body as { target_status?: string; reason?: string };

    if (!target_status || typeof target_status !== "string") {
      return new Response(JSON.stringify({ error: "target_status is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const mou = await getAccessibleMOUById(id, user.tenant_id).catch(() => null);
    if (!mou) {
      return new Response(JSON.stringify({ error: "MOU not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    const currentStatus = mou.status ?? "Draft";
    const allowed = VALID_TRANSITIONS[currentStatus] ?? [];
    if (!allowed.includes(target_status)) {
      return new Response(
        JSON.stringify({
          error: `Cannot transition from "${currentStatus}" to "${target_status}". Allowed: ${allowed.join(", ") || "none"}`,
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    // Draft → Pending Approval: validate parties exist
    if (target_status === "Pending Approval") {
      const parties = await getPartiesByMOU(id).catch(() => []);
      if (parties.length === 0) {
        return new Response(
          JSON.stringify({ error: "Add at least one party before submitting for approval" }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          },
        );
      }
    }

    // Pending Approval → Active: require finalized or stamp
    if (target_status === "Active") {
      if (!mou.is_finalized) {
        return new Response(
          JSON.stringify({ error: "MOU must be finalized before activating" }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      // Check signing deadline - if passed, auto-expire instead
      if (mou.signing_deadline && new Date(mou.signing_deadline) < new Date()) {
        await updateMOU(id, { status: "Expired" as never });
        return new Response(
          JSON.stringify({
            error: "Signing deadline has passed",
            message: `This MOU has expired. Signing deadline was ${new Date(mou.signing_deadline).toLocaleDateString()}.`,
            auto_expired: true,
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          },
        );
      }
    }

    // Active → Terminated: require reason
    if (target_status === "Terminated" && !reason) {
      return new Response(
        JSON.stringify({ error: "A termination reason is required" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    await updateMOU(id, { status: target_status as never });

    // Bulk-reject Proposed amendments when MOU is terminated or expired
    if (target_status === "Terminated" || target_status === "Expired") {
      try {
        await queryObject(
          `UPDATE amendments SET status = 'Rejected', review_comments = 'Auto-rejected: MOU ${target_status.toLowerCase()}', reviewed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
           WHERE mou_id = $1 AND status = 'Proposed'`,
          [id],
        );
      } catch (_) {
        // Non-critical, continue
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        previous_status: currentStatus,
        new_status: target_status,
        reason: reason || null,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  },
};
