// routes/api/auth/passkey/authenticate/verify.ts
// POST - Verify WebAuthn authentication and issue JWT
import { Handlers } from "$fresh/server.ts";
import {
  verifyAuthentication,
  base64UrlDecode,
} from "../../../../../../utils/webauthn.ts";
import {
  getPasskeyByCredentialId,
  updatePasskeyCounter,
} from "../../../../../../database/models/passkey.ts";
import { getUserById } from "../../../../../../database/models/user.ts";
import { createJWT } from "../../../../../../utils/auth.ts";
import { getPasskeysByEmail } from "../../../../../../utils/webauthn_helpers.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const { credential, challengeId } = await req.json();

      if (!credential || !challengeId) {
        return new Response(
          JSON.stringify({ error: "Missing credential or challengeId" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      // Find the passkey by credential ID
      const credentialId = credential.rawId || credential.id;
      const passkey = await getPasskeyByCredentialId(credentialId);

      if (!passkey) {
        // Check if this email has any passkeys
        const { email } = await req.json().catch(() => ({}));
        if (email) {
          const passkeys = await getPasskeysByEmail(email);
          if (passkeys.length === 0) {
            return new Response(
              JSON.stringify({ error: "No passkeys found for this account" }),
              { status: 404, headers: { "Content-Type": "application/json" } },
            );
          }
        }
        return new Response(
          JSON.stringify({ error: "Passkey not found" }),
          { status: 404, headers: { "Content-Type": "application/json" } },
        );
      }

      const result = await verifyAuthentication(
        credential,
        challengeId,
        passkey.public_key,
        passkey.counter,
      );

      if (!result) {
        return new Response(
          JSON.stringify({ error: "Authentication verification failed" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      // Update the counter
      await updatePasskeyCounter(credentialId, result.newCounter);

      // Get user and issue JWT
      const user = await getUserById(result.userId);
      if (!user) {
        return new Response(
          JSON.stringify({ error: "User not found" }),
          { status: 404, headers: { "Content-Type": "application/json" } },
        );
      }

      const token = await createJWT(user);

      return new Response(
        JSON.stringify({ success: true, token }),
        {
          headers: {
            "Content-Type": "application/json",
            "Set-Cookie":
              `auth_token=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`,
          },
        },
      );
    } catch (err) {
      console.error("[PasskeyAuth] Verify error:", err);
      return new Response(
        JSON.stringify({ error: "Authentication failed" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};
