// routes/api/auth/passkey/register/verify.ts
// POST - Verify WebAuthn registration and store credential
import { Handlers } from "$fresh/server.ts";
import { authenticateRequest } from "../../../../../../utils/auth_helpers.ts";
import {
  verifyRegistration,
} from "../../../../../../utils/webauthn.ts";
import { createPasskey } from "../../../../../../database/models/passkey.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const authPayload = await authenticateRequest(req);
      if (!authPayload?.sub) {
        return new Response(
          JSON.stringify({ error: "Authentication required" }),
          { status: 401, headers: { "Content-Type": "application/json" } },
        );
      }

      const body = await req.json();
      const { credential, challengeId, deviceName } = body;

      if (!credential || !challengeId) {
        return new Response(
          JSON.stringify({ error: "Missing credential or challengeId" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      const result = await verifyRegistration(credential, challengeId);
      if (!result) {
        return new Response(
          JSON.stringify({ error: "Registration verification failed" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      // Ensure the credential belongs to the authenticated user
      if (result.userId !== authPayload.sub) {
        return new Response(
          JSON.stringify({ error: "User mismatch" }),
          { status: 403, headers: { "Content-Type": "application/json" } },
        );
      }

      const passkey = await createPasskey(
        authPayload.sub,
        result.credentialId,
        result.publicKey,
        result.counter,
        deviceName || "Unnamed Passkey",
      );

      return new Response(
        JSON.stringify({
          success: true,
          passkey: {
            id: passkey.id,
            device_name: passkey.device_name,
            created_at: passkey.created_at,
          },
        }),
        { headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("[PasskeyRegister] Error:", err);
      return new Response(
        JSON.stringify({ error: "Registration failed" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};
