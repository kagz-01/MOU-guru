// backend/routes/api/identity/verify.ts
// Universal identity verification endpoint.
// Handles both OTP-based (sms_otp, whatsapp_otp, mock_otp) and
// document-based flows (iprs, maisha, kra_pin, smile_id).

import { Handlers } from "$fresh/server.ts";
import identity from "../../../services/identity.ts";
import { setPartyVerificationStatus } from "../../../../database/models/mou_parties.ts";
import {
  getVerificationRecord,
  updateVerificationRecord,
} from "../../../../database/models/verification_records.ts";

export const handler: Handlers = {
  async POST(req, _ctx) {
    try {
      const body = await req.json().catch(() => ({}));

      const verificationId = String(body?.verification_id ?? "").trim();
      if (!verificationId) {
        return new Response(
          JSON.stringify({ message: "verification_id is required" }),
          { status: 400 },
        );
      }

      // Look up the record to determine the adapter / method
      const existingRecord = await getVerificationRecord(verificationId).catch(
        () => null,
      );
      const provider =
        (existingRecord as unknown as { provider?: string })?.provider ??
          "mock_otp";

      // Build the verification payload
      // OTP flows: { otp | code }
      // Document flows (iprs, maisha, kra_pin, smile_id): pass the full body as payload
      const isOtpFlow = ["mock_otp", "sms_otp", "whatsapp_otp"].includes(
        provider,
      );

      let verifyPayload: unknown;
      if (isOtpFlow) {
        const otp = body?.otp ?? body?.code;
        if (!otp) {
          return new Response(
            JSON.stringify({
              message: "otp or code is required for OTP verification",
            }),
            { status: 400 },
          );
        }
        verifyPayload = { otp: String(otp) };
      } else {
        // Document / biometric flow — forward the entire body as the verification payload
        verifyPayload = body;
      }

      const updated = await identity.verifyWithAdapter(
        verificationId,
        verifyPayload,
      );
      if (!updated) {
        return new Response(
          JSON.stringify({ message: "Verification record not found" }),
          { status: 404 },
        );
      }

      const updatedStatus =
        (updated as unknown as { status?: string }).status ?? "failed";
      const persistedRecord = await getVerificationRecord(verificationId).catch(
        () => null,
      );
      const finalStatus =
        (persistedRecord as unknown as { status?: string })?.status ??
          updatedStatus;

      // On success, update the party verification status in mou_parties
      if (finalStatus === "verified") {
        try {
          const record = persistedRecord ?? updated;
          if (record.mou_id && record.party_id) {
            await setPartyVerificationStatus(
              record.mou_id,
              String(record.party_id),
              "verified",
              provider,
            );
          }
        } catch (e) {
          console.warn(
            "[Identity Verify] Failed to sync party verification status:",
            e,
          );
        }
      }

      if (persistedRecord && finalStatus !== persistedRecord.status) {
        await updateVerificationRecord(verificationId, {
          status: finalStatus as "pending" | "verified" | "failed" | "expired",
        }).catch(() => null);
      }

      return new Response(
        JSON.stringify({
          message: finalStatus === "verified"
            ? "Identity verified successfully"
            : "Verification failed — please check your details and retry",
          status: finalStatus,
          provider,
        }),
        { status: finalStatus === "verified" ? 200 : 422 },
      );
    } catch (err) {
      console.error("[Identity Verify] Error:", err);
      const msg = err instanceof Error ? err.message : String(err);
      return new Response(JSON.stringify({ message: msg }), { status: 500 });
    }
  },
};
