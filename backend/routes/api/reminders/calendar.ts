import { Handlers } from "$fresh/server.ts";
import { queryObject } from "../../../../database/connection.ts";
import { verifyJWT } from "../../../../utils/auth.ts";

export const handler: Handlers = {
  async GET(req) {
    try {
      const url = new URL(req.url);
      const mou_id = url.searchParams.get("mou_id");
      const type = url.searchParams.get("type"); // 'ics' or 'gcal'

      if (!mou_id || !type) {
        return new Response("Missing mou_id or type", { status: 400 });
      }

      // Fetch the MOU details to construct calendar events
      const mouRes = await queryObject(
        `SELECT title, effective_date, expiration_date FROM mous WHERE mou_id = $1`,
        [mou_id],
      );
      if (mouRes.length === 0) {
        return new Response("MOU not found", { status: 404 });
      }
      const mou = mouRes[0] as Record<string, unknown>;

      // Also fetch obligations/milestones
      const obsRes = await queryObject(
        `SELECT description, due_date FROM obligations WHERE mou_id = $1 AND status != 'Completed'`,
        [mou_id],
      );

      // We'll generate a single event for the MOU expiration, or the next milestone.
      // For this MVP, let's create a calendar event for the MOU Expiration.
      const eventTitle = `MOU Expiration: ${mou.title}`;
      const eventDescription = `The MOU "${mou.title}" is set to expire on ${
        mou.expiration_date || "TBD"
      }. \n\nPending Milestones:\n${
        obsRes.map((o: unknown) => {
          const rec = o as Record<string, unknown>;
          return `- ${rec.description} (Due: ${rec.due_date})`;
        }).join("\n")
      }`;

      const startDate = new Date(
        mou.expiration_date as string || Date.now() + 30 * 24 * 60 * 60 * 1000,
      );
      const endDate = new Date(startDate.getTime() + 60 * 60 * 1000); // 1 hour event

      if (type === "gcal") {
        const startStr = startDate.toISOString().replace(/-|:|\.\d\d\d/g, "");
        const endStr = endDate.toISOString().replace(/-|:|\.\d\d\d/g, "");
        const gcalUrl =
          `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${
            encodeURIComponent(eventTitle)
          }&dates=${startStr}/${endStr}&details=${
            encodeURIComponent(eventDescription)
          }&sf=true&output=xml`;

        return new Response(null, {
          status: 302,
          headers: { Location: gcalUrl },
        });
      } else if (type === "ics") {
        const startStr = startDate.toISOString().replace(/-|:|\.\d\d\d/g, "");
        const endStr = endDate.toISOString().replace(/-|:|\.\d\d\d/g, "");
        const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//MOU-Guru//NONSGML v1.0//EN
BEGIN:VEVENT
UID:${mou_id}@mou-guru.com
DTSTAMP:${new Date().toISOString().replace(/-|:|\.\d\d\d/g, "")}
DTSTART:${startStr}
DTEND:${endStr}
SUMMARY:${eventTitle}
DESCRIPTION:${eventDescription.replace(/\n/g, "\\n")}
END:VEVENT
END:VCALENDAR`;

        return new Response(icsContent, {
          headers: {
            "Content-Type": "text/calendar; charset=utf-8",
            "Content-Disposition":
              `attachment; filename="mou_reminder_${mou_id}.ics"`,
          },
        });
      }

      return new Response("Invalid type", { status: 400 });
    } catch (err) {
      console.error("Failed to generate calendar event", err);
      return new Response("Internal Error", { status: 500 });
    }
  },
};
