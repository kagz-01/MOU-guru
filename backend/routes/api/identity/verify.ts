import { Handlers } from "$fresh/server.ts";
import identity from "../../../services/identity.ts";
import { setPartyVerificationStatus } from "../../../../database/models/mou_parties.ts";

export const handler: Handlers = {
  async POST(req, _ctx) {
    try {
      const body = await req.json();
      const verification_id = body?.verification_id;
      const otp = body?.otp ?? body?.code;
      if (!verification_id || !otp) {
        return new Response(
          JSON.stringify({ message: "verification_id and otp required" }),
          { status: 400 },
        );
      }

      const updated = await identity.verifyWithAdapter(verification_id, otp);
      if (!updated) {
        return new Response(
          JSON.stringify({ message: "verification not found or failed" }),
          { status: 404 },
        );
      }

      // If verified, attempt to mark the related party record as verified
      try {
        const updatedRecord = updated as { mou_id?: string; party_id?: number };
        const mouId = updatedRecord.mou_id;
        const partyId = updatedRecord.party_id;
        if (mouId && partyId) {
          await setPartyVerificationStatus(
            mouId,
            Number(partyId),
            (updated as unknown as { status?: string }).status,
          );
        }
      } catch (_e) {
        // non-fatal
        console.warn("Failed to update party verification status", _e);
      }

      return new Response(
        JSON.stringify({
          message: "Verification updated",
          status: (updated as unknown as { status?: string }).status,
        }),
        { status: 200 },
      );
    } catch (err) {
      console.error("verify endpoint error", err);
      const msg = (err as unknown as { message?: string })?.message ??
        String(err);
      return new Response(JSON.stringify({ message: msg }), { status: 500 });
    }
  },
};
