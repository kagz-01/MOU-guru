import { Handlers } from "$fresh/server.ts";
import { queryObject } from "../../../../database/connection.ts";
import { authenticateRequest } from "../../../../utils/auth_helpers.ts";
import {
  createReminder,
  updateReminderStatus,
} from "../../../../database/models/reminder.ts";

export const handler: Handlers = {
  /** GET /api/reminders?mou_id=xyz - fetch all reminders for an MOU */
  async GET(req) {
    try {
      const decoded = await authenticateRequest(req);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const url = new URL(req.url);
      const mou_id = url.searchParams.get("mou_id");

      if (!mou_id) return new Response("mou_id required", { status: 400 });

      // Fetch obligations for this MOU so the user can pick one
      const obligations = await queryObject(
        `SELECT obligation_id, title, due_date, status 
         FROM obligations WHERE mou_id = $1 ORDER BY due_date ASC`,
        [mou_id],
      );

      // Fetch existing reminders for this MOU
      const reminders = await queryObject(
        `SELECT r.reminder_id, r.obligation_id, o.title as obligation_title,
                r.reminder_type, r.scheduled_for, r.status, r.message_body, r.created_at
         FROM reminders r
         JOIN obligations o ON r.obligation_id = o.obligation_id
         WHERE r.mou_id = $1
         ORDER BY r.scheduled_for ASC`,
        [mou_id],
      );

      return new Response(
        JSON.stringify({ success: true, obligations, reminders }),
        {
          headers: { "Content-Type": "application/json" },
        },
      );
    } catch (err) {
      console.error("Failed to fetch reminders", err);
      return new Response("Internal Error", { status: 500 });
    }
  },

  /** POST /api/reminders - create a new reminder */
  async POST(req) {
    try {
      const decoded = await authenticateRequest(req);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const {
        mou_id,
        obligation_id,
        reminder_type,
        scheduled_for,
        message_body,
        contact_id,
      } = await req.json();

      if (!mou_id || !obligation_id || !reminder_type || !scheduled_for) {
        return new Response("Missing required fields", { status: 400 });
      }

      // We need a contact_id for the reminders table. For in-app reminders,
      // we look up the contact linked to this user.
      let recipientContactId = contact_id;
      if (!recipientContactId) {
        const contactRes = await queryObject(
          `SELECT contact_id FROM contacts WHERE user_id = $1 LIMIT 1`,
          [decoded.user_id],
        );
        recipientContactId = (contactRes[0] as { contact_id?: string })
          ?.contact_id;
      }

      if (!recipientContactId) {
        return new Response("No contact found for user", { status: 400 });
      }

      const reminder = await createReminder({
        obligation_id,
        mou_id,
        recipient_contact_id: recipientContactId,
        reminder_type: reminder_type as "email" | "sms" | "in_app",
        scheduled_for: new Date(scheduled_for),
        message_body: message_body || null,
        status: "Scheduled",
        retry_count: 0,
      });

      return new Response(
        JSON.stringify({
          success: true,
          reminder_id: reminder.reminder_id,
        }),
        {
          headers: { "Content-Type": "application/json" },
        },
      );
    } catch (err) {
      console.error("Failed to create reminder", err);
      return new Response("Internal Error", { status: 500 });
    }
  },

  /** DELETE /api/reminders?reminder_id=xyz - cancel a reminder */
  async DELETE(req) {
    try {
      const decoded = await authenticateRequest(req);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const url = new URL(req.url);
      const reminder_id = url.searchParams.get("reminder_id");

      if (!reminder_id) {
        return new Response("reminder_id required", { status: 400 });
      }

      await updateReminderStatus(reminder_id, "Cancelled");

      return new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("Failed to cancel reminder", err);
      return new Response("Internal Error", { status: 500 });
    }
  },
};
