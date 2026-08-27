// routes/api/auth/passkey/list.ts
// GET - List passkeys for authenticated user
import { Handlers } from "$fresh/server.ts";
import { authenticateRequest } from "../../../../../utils/auth_helpers.ts";
import { getPasskeysByUserId } from "../../../../../database/models/passkey.ts";

export const handler: Handlers = {
  async GET(req) {
    const authPayload = await authenticateRequest(req);
    if (!authPayload?.sub) {
      return new Response(
        JSON.stringify({ error: "Authentication required" }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      );
    }

    const passkeys = await getPasskeysByUserId(authPayload.sub);

    return new Response(
      JSON.stringify({
        passkeys: passkeys.map((p) => ({
          id: p.id,
          device_name: p.device_name,
          created_at: p.created_at,
          last_used_at: p.last_used_at,
        })),
      }),
      { headers: { "Content-Type": "application/json" } },
    );
  },
};
