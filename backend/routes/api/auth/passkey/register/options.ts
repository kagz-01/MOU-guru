// routes/api/auth/passkey/register/options.ts
// GET - Generate WebAuthn registration options for authenticated user
import { Handlers } from "$fresh/server.ts";
import { authenticateRequest } from "../../../../../../utils/auth_helpers.ts";
import {
  generateRegistrationOptions,
} from "../../../../../../utils/webauthn.ts";
import { getPasskeysByUserId } from "../../../../../../database/models/passkey.ts";
import { getUserById } from "../../../../../../database/models/user.ts";

export const handler: Handlers = {
  async GET(req) {
    const authPayload = await authenticateRequest(req);
    if (!authPayload?.sub) {
      return new Response(
        JSON.stringify({ error: "Authentication required" }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      );
    }

    const user = await getUserById(authPayload.sub, authPayload.tenant_id);
    if (!user) {
      return new Response(
        JSON.stringify({ error: "User not found" }),
        { status: 404, headers: { "Content-Type": "application/json" } },
      );
    }

    const existingPasskeys = await getPasskeysByUserId(user.user_id);
    const existingCredentialIds = existingPasskeys.map((p) => p.credential_id);

    const options = await generateRegistrationOptions(
      user.user_id,
      user.email,
      user.full_name,
      existingCredentialIds,
    );

    return new Response(JSON.stringify(options), {
      headers: { "Content-Type": "application/json" },
    });
  },
};
