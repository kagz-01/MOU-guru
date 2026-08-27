// routes/api/auth/passkey/delete.ts
// POST - Delete a passkey for authenticated user
import { Handlers } from "$fresh/server.ts";
import { authenticateRequest } from "../../../../../utils/auth_helpers.ts";
import { deletePasskey } from "../../../../../database/models/passkey.ts";

export const handler: Handlers = {
  async POST(req) {
    const authPayload = await authenticateRequest(req);
    if (!authPayload?.sub) {
      return new Response(
        JSON.stringify({ error: "Authentication required" }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      );
    }

    const { passkeyId } = await req.json();
    if (!passkeyId) {
      return new Response(
        JSON.stringify({ error: "Passkey ID is required" }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    const deleted = await deletePasskey(passkeyId, authPayload.sub);
    if (!deleted) {
      return new Response(
        JSON.stringify({ error: "Passkey not found or already deleted" }),
        { status: 404, headers: { "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { "Content-Type": "application/json" } },
    );
  },
};
