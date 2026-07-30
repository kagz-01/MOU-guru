import { Handlers } from "$fresh/server.ts";
import { getInviteByToken } from "../../../database/models/invite_tokens.ts";

export const handler: Handlers = {
  async GET(_req, ctx) {
    const { token } = ctx.params;

    try {
      const invite = await getInviteByToken(token);
      if (!invite) {
        return new Response("Invalid or expired invitation link.", {
          status: 404,
        });
      }

      // Redirect to the MOU page with the token.
      // The MOU page's handler will take care of accepting the invite and attaching the party.
      const redirectUrl = `/mou/${invite.mou_id}?invite_token=${token}`;
      return new Response("", {
        status: 302,
        headers: { Location: redirectUrl },
      });
    } catch (err) {
      console.error("Invite resolution error:", err);
      return new Response("Server error resolving invitation.", {
        status: 500,
      });
    }
  },
};
