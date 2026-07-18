import { Handlers } from "$fresh/server.ts";
import {
  getAccessibleMOUById,
  updateMOU,
  type MOUSignedState,
  type MOUPartySignature,
} from "../../../../../database/models/mou.ts";
import { getPartiesByMOU } from "../../../../../database/models/mou_parties.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    try {
      const { id } = ctx.params;
      const cookies = req.headers.get("cookie");
      const tokenMatch = cookies?.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      if (!token) {
        return new Response(JSON.stringify({ message: "Unauthorized" }), { status: 401 });
      }

      const user = await verifyJWT(token) as unknown as {
        user_id: string;
        role: string;
        tenant_id?: string;
      };

      if (!user?.user_id) {
        return new Response(JSON.stringify({ message: "Invalid session" }), { status: 401 });
      }

      if (!user.tenant_id) {
        return new Response(JSON.stringify({ message: "Tenant context required" }), { status: 403 });
      }

      const mou = await getAccessibleMOUById(id, user.tenant_id);
      if (!mou) {
        return new Response(JSON.stringify({ message: "MOU not found or access denied" }), { status: 404 });
      }

      const body = await req.json();
      const partyId = body?.party_id;
      const signerName = String(body?.signer_name || "").trim();
      const clause = String(body?.clause || "").trim();

      if (!partyId || !signerName || !clause) {
        return new Response(JSON.stringify({ message: "party_id, signer_name, and clause are required" }), { status: 400 });
      }

      const parties = await getPartiesByMOU(id);
      const party = parties.find((p) => String(p.party_id) === String(partyId));
      if (!party) {
        return new Response(JSON.stringify({ message: "Party is not assigned to this MOU" }), { status: 403 });
      }

      const existingState = mou.signed_state as MOUSignedState | undefined;
      const existingParties = Array.isArray(existingState?.parties)
        ? existingState.parties as MOUPartySignature[]
        : [];

      const updatedParties = existingParties.filter((entry) =>
        String(entry.party_id) !== String(partyId)
      );

      updatedParties.push({
        party_id: String(partyId),
        name: party.name,
        role: party.role,
        signer_name: signerName,
        signed_at: new Date().toISOString(),
        status: "Signed",
        clause,
      });

      const signedState: MOUSignedState = {
        ...existingState,
        parties: updatedParties,
      };

      await updateMOU(String(mou.mou_id), {
        signed_state: signedState,
      });

      return new Response(JSON.stringify({ message: "Signature recorded", signed_state: signedState }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to record signature";
      return new Response(JSON.stringify({ message }), { status: 500 });
    }
  },
};
