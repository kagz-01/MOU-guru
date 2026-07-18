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
        const mouId = (updated as any).mou_id as string | undefined;
        const partyId = (updated as any).party_id as number | undefined;
        if (mouId && partyId) {
          await setPartyVerificationStatus(
            mouId,
            Number(partyId),
            (updated as any).status,
          );
        }
      } catch (e) {
        // non-fatal
        console.warn("Failed to update party verification status", e);
      }

      return new Response(
        JSON.stringify({
          message: "Verification updated",
          status: (updated as any).status,
        }),
        { status: 200 },
      );
    } catch (err) {
      console.error("verify endpoint error", err);
      const msg = (err as any)?.message ?? String(err);
      return new Response(JSON.stringify({ message: msg }), { status: 500 });
    }
  },
};
