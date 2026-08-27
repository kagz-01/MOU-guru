// routes/api/auth/passkey/authenticate/options.ts
// POST - Generate WebAuthn authentication options (public endpoint for login)
import { Handlers } from "$fresh/server.ts";
import {
  generateAuthenticationOptions,
} from "../../../../../../utils/webauthn.ts";
import { getPasskeysByEmail } from "../../../../../../utils/webauthn_helpers.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const { email } = await req.json();
      if (!email) {
        return new Response(
          JSON.stringify({ error: "Email is required" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      const passkeys = await getPasskeysByEmail(email);
      const credentialIds = passkeys.map((p) => p.credential_id);
      const userId = passkeys[0]?.user_id || "";
      const userEmail = passkeys[0]?.email || email;

      const { options, challengeId } = generateAuthenticationOptions(
        credentialIds,
        userId,
        userEmail,
      );

      return new Response(
        JSON.stringify({ options, challengeId }),
        { headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("[PasskeyAuth] Options error:", err);
      return new Response(
        JSON.stringify({ error: "Failed to generate options" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};
