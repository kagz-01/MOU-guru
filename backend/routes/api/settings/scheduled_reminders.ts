import { Handlers } from "$fresh/server.ts";
import { queryObject } from "../../../../database/connection.ts";
import { updateReminderStatus } from "../../../../database/models/reminder.ts";

interface ReminderRow {
  reminder_id: string;
  obligation_id: string;
  mou_id: string;
  reminder_type: string;
  scheduled_for: string;
  status: string;
  message_body: string | null;
  obligation_title: string;
  mou_title: string;
}

export const handler: Handlers = {
  async GET(_req, ctx) {
    // @ts-ignore: Fresh state
    const user = ctx.state.user as
      | { tenant_id: string; id: string }
      | undefined;
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const res = await queryObject<ReminderRow>(
      `SELECT r.reminder_id, r.obligation_id, r.mou_id, r.reminder_type,
              r.scheduled_for::text, r.status, r.message_body,
              o.title as obligation_title, m.title as mou_title
       FROM reminders r
       JOIN obligations o ON r.obligation_id = o.obligation_id
       JOIN mous m ON r.mou_id = m.mou_id
       WHERE m.tenant_id = $1
         AND r.status IN ('Scheduled', 'Failed')
       ORDER BY r.scheduled_for ASC
       LIMIT 100`,
      [user.tenant_id],
    );

    return new Response(JSON.stringify({ reminders: res || [] }), {
      headers: { "Content-Type": "application/json" },
    });
  },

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
      action: "cancel" | "snooze";
      reminder_id: string;
      snooze_days?: number;
    };

    const { action, reminder_id, snooze_days } = body;

    if (!reminder_id) {
      return new Response(JSON.stringify({ error: "reminder_id required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Verify the reminder belongs to this tenant before mutating
    const checkRes = await queryObject<{ count: string }>(
      `SELECT COUNT(*) as count FROM reminders r
       JOIN mous m ON r.mou_id = m.mou_id
       WHERE r.reminder_id = $1 AND m.tenant_id = $2`,
      [reminder_id, user.tenant_id],
    );
    if (Number(checkRes[0]?.count) === 0) {
      return new Response(JSON.stringify({ error: "Not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (action === "cancel") {
      await updateReminderStatus(reminder_id, "Cancelled");
      return new Response(JSON.stringify({ ok: true, action: "cancelled" }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    if (action === "snooze") {
      const days = snooze_days || 3;
      await queryObject(
        `UPDATE reminders SET scheduled_for = scheduled_for + ($1 || ' days')::interval WHERE reminder_id = $2`,
        [days.toString(), reminder_id],
      );
      return new Response(
        JSON.stringify({ ok: true, action: "snoozed", days }),
        {
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  },
};
