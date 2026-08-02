import { Handlers } from "$fresh/server.ts";
import { queryObject } from "../../../../database/connection.ts";
import { createReminder } from "../../../../database/models/reminder.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    // @ts-ignore: Fresh state
    const user = ctx.state.user as { tenant_id: string } | undefined;
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const body = await req.json() as {
      obligation_id: string;
      mou_id: string;
      reminder_type?: string;
      days_before?: number;
    };

    const { obligation_id, mou_id, reminder_type = "in_app", days_before = 7 } =
      body;
    if (!obligation_id || !mou_id) {
      return new Response(
        JSON.stringify({ error: "obligation_id and mou_id required" }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    const check = await queryObject<{ due_date: string }>(
      `SELECT o.due_date
       FROM obligations o
       JOIN mous m ON o.mou_id = m.mou_id
       WHERE o.obligation_id = $1 AND m.mou_id = $2 AND m.tenant_id = $3`,
      [obligation_id, mou_id, user.tenant_id],
    );
    if (!check[0]) {
      return new Response(
        JSON.stringify({ error: "Not found or access denied" }),
        { status: 404, headers: { "Content-Type": "application/json" } },
      );
    }

    const dueDate = new Date(check[0].due_date);
    const scheduledFor = new Date(dueDate.getTime() - days_before * 86_400_000);

    await createReminder({
      obligation_id,
      mou_id,
      recipient_contact_id: "",
      reminder_type: reminder_type as "email" | "sms" | "in_app",
      scheduled_for: scheduledFor,
      status: "Scheduled",
      retry_count: 0,
    });

    return new Response(
      JSON.stringify({ ok: true, scheduled_for: scheduledFor.toISOString() }),
      {
        headers: { "Content-Type": "application/json" },
      },
    );
  },
};
