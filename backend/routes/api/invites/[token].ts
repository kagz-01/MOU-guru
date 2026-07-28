import { Handlers } from "$fresh/server.ts";
import {
  getInviteByToken,
  markInviteStatus,
} from "../../../../database/models/invite_tokens.ts";

export const handler: Handlers = {
  async GET(_req, ctx) {
    try {
      const { token } = ctx.params;
      if (!token) {
        return new Response(JSON.stringify({ message: "token required" }), {
          status: 400,
        });
      }

      const invite = await getInviteByToken(token);
      if (!invite) {
        return new Response(
          JSON.stringify({ message: "invite not found or expired" }),
          { status: 404 },
        );
      }

      if (invite.status === "accepted") {
        return new Response(JSON.stringify({ message: "already accepted" }), {
          status: 200,
        });
      }

      if (invite.expires_at && new Date(invite.expires_at) < new Date()) {
        return new Response(JSON.stringify({ message: "invite expired" }), {
          status: 410,
        });
      }

      return new Response(JSON.stringify({ invite }), { status: 200 });
    } catch (err) {
      console.error("invite check error", err);
      return new Response(JSON.stringify({ error: "Failed to check invite" }), {
        status: 500,
      });
    }
  },

  async POST(_req, ctx) {
    try {
      const { token } = ctx.params;
      if (!token) {
        return new Response(JSON.stringify({ message: "token required" }), {
          status: 400,
        });
      }

      const invite = await getInviteByToken(token);
      if (!invite) {
        return new Response(
          JSON.stringify({ message: "invite not found or expired" }),
          { status: 404 },
        );
      }

      if (invite.expires_at && new Date(invite.expires_at) < new Date()) {
        return new Response(JSON.stringify({ message: "invite expired" }), {
          status: 410,
        });
      }

      const updated = await markInviteStatus(token, "accepted");
      return new Response(
        JSON.stringify({ message: "invite accepted", invite: updated }),
        { status: 200 },
      );
    } catch (err) {
      console.error("invite accept error", err);
      return new Response(
        JSON.stringify({ error: "Failed to accept invite" }),
        { status: 500 },
      );
    }
  },
};
