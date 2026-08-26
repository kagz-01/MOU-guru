import { Handlers } from "$fresh/server.ts";
import {
  getAccessibleMOUById,
  type MOUPartySignature,
  type MOUSignedState,
} from "../../../../../database/models/mou.ts";
import { getPartiesByMOU } from "../../../../../database/models/mou_parties.ts";
import { getContactByEmail } from "../../../../../database/models/contact.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import {
  beginTransaction,
  commit,
  rollback,
} from "../../../../../database/connection.ts";
import { broadcastMouEvent } from "../../../../../backend/services/sse_bus.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    try {
      const { id } = ctx.params;
      const cookies = req.headers.get("cookie");
      const tokenMatch = cookies?.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      if (!token) {
        return new Response(JSON.stringify({ message: "Unauthorized" }), {
          status: 401,
        });
      }

      const user = await verifyJWT(token) as unknown as {
        user_id: string;
        role: string;
        tenant_id?: string;
        email?: string;
      };

      if (!user?.user_id) {
        return new Response(JSON.stringify({ message: "Invalid session" }), {
          status: 401,
        });
      }

      if (!user.tenant_id) {
        return new Response(
          JSON.stringify({ message: "Tenant context required" }),
          { status: 403 },
        );
      }

      const mou = await getAccessibleMOUById(id, user.tenant_id);
      if (!mou) {
        return new Response(
          JSON.stringify({ message: "MOU not found or access denied" }),
          { status: 404 },
        );
      }

      const body = await req.json();
      const partyId = body?.party_id;
      const signerName = String(body?.signer_name || "").trim();
      const clause = String(body?.clause || "").trim();
      const signatureData = String(body?.signature_data || "").trim(); // Base64 image data URL

      // Validate the clause being signed is a recognized MOU field
      const allowedClauseFields = [
        "description",
        "governing_law",
        "ip_terms",
        "renewal_terms",
        "termination_clause",
      ];
      if (!allowedClauseFields.includes(clause)) {
        return new Response(
          JSON.stringify({ message: `Unknown clause field: ${clause}` }),
          { status: 400 },
        );
      }

      if (!partyId || !signerName || !clause) {
        return new Response(
          JSON.stringify({
            message: "party_id, signer_name, and clause are required",
          }),
          { status: 400 },
        );
      }

      const parties = await getPartiesByMOU(id);
      const party = parties.find((p) => String(p.party_id) === String(partyId));
      if (!party) {
        return new Response(
          JSON.stringify({ message: "Party is not assigned to this MOU" }),
          { status: 403 },
        );
      }

      // Optional: require verification before signing if tenant config requires it.
      // For now, read a lightweight flag from mou_parties.verification_status if it's present.
      try {
        const partyStatusRow = parties.find((p) =>
          String(p.party_id) === String(partyId)
        );
        const verificationStatus = (partyStatusRow as Record<string, unknown>)
          ?.verification_status;
        if (verificationStatus && verificationStatus !== "verified") {
          return new Response(
            JSON.stringify({
              message: "Party must be verified before signing",
              verification_status: verificationStatus,
            }),
            { status: 400 },
          );
        }
      } catch (_err) {
        // ignore if not available
      }

      // Smart Variables Validation
      const variablesProvided = body?.variables || {};
      const bindingMetadata = (mou.binding_metadata || {}) as Record<
        string,
        unknown
      >;
      const requiredVarsForParty = (bindingMetadata?.variables as Record<
        string,
        { key: string; label: string }[]
      >)?.[String(partyId)] || [];

      const missingVars = requiredVarsForParty.filter((
        v: { key: string; label: string },
      ) =>
        !variablesProvided[v.key] ||
        String(variablesProvided[v.key]).trim() === ""
      );
      if (missingVars.length > 0) {
        return new Response(
          JSON.stringify({
            message: `Missing required variables: ${
              missingVars.map((v: { label: string }) => v.label).join(", ")
            }`,
            missing: missingVars,
          }),
          { status: 400 },
        );
      }

      const contact = user.email ? await getContactByEmail(user.email) : null;
      if (!contact) {
        return new Response(
          JSON.stringify({
            message:
              "Authenticated user must be linked to a party contact to sign this MOU.",
          }),
          { status: 403, headers: { "Content-Type": "application/json" } },
        );
      }

      const assignedParty = parties.find((p) =>
        String(p.party_id) === String(contact.party_id)
      );
      if (!assignedParty) {
        return new Response(
          JSON.stringify({
            message:
              "Authenticated user is not assigned to any party for this MOU.",
          }),
          { status: 403, headers: { "Content-Type": "application/json" } },
        );
      }

      if (String(contact.party_id) !== String(partyId)) {
        return new Response(
          JSON.stringify({
            message:
              "Authenticated user can only sign on behalf of their assigned party.",
          }),
          { status: 403, headers: { "Content-Type": "application/json" } },
        );
      }

      const conn = await beginTransaction();
      try {
        const freshMouRows = await conn.queryObject(
          {
            text: `SELECT signed_state FROM mous WHERE mou_id = $1 FOR UPDATE`,
            args: [mou.mou_id],
          },
        );
        const latestState = (freshMouRows.rows[0] as Record<string, unknown>)
          ?.signed_state as
            | MOUSignedState
            | undefined;
        const latestParties = Array.isArray(latestState?.parties)
          ? latestState.parties as MOUPartySignature[]
          : [];

        const mergedParties = latestParties.filter((entry) =>
          !(String(entry.party_id) === String(partyId) &&
            entry.clause === clause)
        );

        mergedParties.push({
          party_id: String(assignedParty.party_id),
          name: assignedParty.name,
          role: assignedParty.role,
          signer_name: signerName,
          signed_at: new Date().toISOString(),
          status: "Signed",
          clause,
          signature_metadata: {
            signed_by_user_id: user.user_id,
            signed_by_user_role: user.role,
            signed_by_user_email: user.email,
            signed_via: "mou-sign-endpoint",
            contact_id: contact.contact_id,
            signature_data: signatureData || undefined,
          },
        });

        const signedState: MOUSignedState = {
          ...latestState,
          parties: mergedParties,
        };

        const updatedMetadata = { ...bindingMetadata };
        if (Object.keys(variablesProvided).length > 0) {
          updatedMetadata.provided_variables = {
            ...(updatedMetadata.provided_variables || {}),
            [String(partyId)]: variablesProvided,
          };
        }

        await conn.queryObject({
          text:
            `UPDATE mous SET signed_state = $1, binding_metadata = $2, updated_at = CURRENT_TIMESTAMP WHERE mou_id = $3`,
          args: [JSON.stringify(signedState), JSON.stringify(updatedMetadata), mou.mou_id],
        });
        await commit(conn);

        // Broadcast real-time signature event to all connected SSE clients
        broadcastMouEvent(mou.mou_id, {
          type: "signature",
          party_id: String(assignedParty.party_id),
          party_name: assignedParty.name,
          clause,
          signed_at: new Date().toISOString(),
        });

        return new Response(
          JSON.stringify({
            message: "Signature recorded",
            signed_state: signedState,
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          },
        );
      } catch (err) {
        await rollback(conn);
        throw err;
      }
    } catch (err) {
      const message = err instanceof Error
        ? err.message
        : "Failed to record signature";
      return new Response(JSON.stringify({ message }), { status: 500 });
    }
  },
};
