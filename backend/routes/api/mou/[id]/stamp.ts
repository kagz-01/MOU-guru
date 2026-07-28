/**
 * POST /api/mou/[id]/stamp
 *
 * Register or verify an e-stamp for an MOU.
 * Supports KRA stamp duty tracking and compliance metadata.
 *
 * Payload:
 * {
 *   stamp_reference: string (e.g., KRA receipt number),
 *   kra_duty_amount?: number,
 *   kra_reference?: string,
 *   provider?: string (default: "mock_kra"),
 *   compliance_notes?: string
 * }
 *
 * Response:
 * {
 *   success: boolean,
 *   stamp?: MOUStamp,
 *   message?: string,
 *   error?: string
 * }
 */

import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import {
  getAccessibleMOUById,
  updateMOU,
} from "../../../../../database/models/mou.ts";
import {
  createStampRecord,
  getStampByMou,
  registerStamp,
} from "../../../../../database/models/stamp.ts";
import {
  formatStampReference,
  generateComplianceMetadata,
  getStampProvider,
} from "../../../../services/stamp.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    try {
      // 1. Verify JWT from Authorization header or cookie
      const authHeader = req.headers.get("Authorization");
      let token: string | null = null;
      if (authHeader?.startsWith("Bearer ")) {
        token = authHeader.substring(7);
      } else {
        const cookies = req.headers.get("cookie") || "";
        const tokenMatch = cookies.match(/auth_token=([^;]+)/);
        token = tokenMatch ? tokenMatch[1] : null;
      }

      if (!token) {
        return new Response(
          JSON.stringify({ error: "Missing or invalid authorization" }),
          { status: 401 },
        );
      }

      const decoded = await verifyJWT(token);
      if (!decoded) {
        return new Response(JSON.stringify({ error: "Invalid token" }), {
          status: 401,
        });
      }

      const tenantId = decoded.tenant_id;
      if (!tenantId) {
        return new Response(
          JSON.stringify({ error: "Tenant context missing" }),
          { status: 403 },
        );
      }

      const mouId = ctx?.params?.id;
      if (!mouId) {
        return new Response(JSON.stringify({ error: "MOU ID required" }), {
          status: 400,
        });
      }

      // 2. Verify MOU access
      const mou = await getAccessibleMOUById(mouId, tenantId);
      if (!mou) {
        return new Response(
          JSON.stringify({ error: "MOU not found or access denied" }),
          { status: 404 },
        );
      }

      // 3. Parse payload
      const body = await req.json();
      const {
        stamp_reference,
        kra_duty_amount,
        kra_reference,
        provider = "mock_kra",
        compliance_notes,
      } = body;

      if (!stamp_reference) {
        return new Response(
          JSON.stringify({ error: "stamp_reference is required" }),
          { status: 400 },
        );
      }

      // 4. Check if stamp already exists for this MOU
      let existingStamp = await getStampByMou(mouId);

      // 5. If no stamp exists, create one
      if (!existingStamp) {
        existingStamp = await createStampRecord(
          mouId,
          stamp_reference,
          kra_duty_amount,
          compliance_notes,
        );

        if (!existingStamp) {
          return new Response(
            JSON.stringify({ error: "Failed to create stamp record" }),
            { status: 500 },
          );
        }
      }

      // 6. Register the stamp with provider
      const stampProvider = getStampProvider(provider);
      if (!stampProvider) {
        return new Response(
          JSON.stringify({
            error: `Unknown stamp provider: ${provider}`,
          }),
          { status: 400 },
        );
      }

      const providerResult = await stampProvider.registerStamp(
        stamp_reference,
        {
          mouId,
          mouTitle: mou.title,
          mouRef: mou.reference_no,
          kraDutyAmount: kra_duty_amount,
        },
      );

      if (!providerResult.success) {
        return new Response(
          JSON.stringify({
            error: `Stamp registration failed: ${providerResult.error}`,
          }),
          { status: 502 },
        );
      }

      // 7. Update stamp record with registration details
      const registeredStamp = await registerStamp(
        existingStamp.stamp_id,
        formatStampReference(stamp_reference),
        kra_duty_amount,
        kra_reference,
        decoded.user_id,
      );

      if (!registeredStamp) {
        return new Response(
          JSON.stringify({ error: "Failed to update stamp record" }),
          { status: 500 },
        );
      }

      // 8. Update MOU with stamp metadata
      const complianceMetadata = generateComplianceMetadata(
        stamp_reference,
        kra_duty_amount || 0,
      );

      await updateMOU(mouId, {
        stamp_status: "registered",
        stamp_reference: formatStampReference(stamp_reference),
        compliance_notes: compliance_notes ||
          `Stamp registered: ${stamp_reference}`,
      });

      console.log(
        `[Stamp] Registered for MOU ${mouId}: ${stamp_reference} (${
          kra_duty_amount || 0
        } KES duty)`,
      );

      return new Response(
        JSON.stringify({
          success: true,
          stamp: registeredStamp,
          compliance_metadata: complianceMetadata,
          message: "Stamp registered successfully",
        }),
        { status: 201, headers: { "Content-Type": "application/json" } },
      );
    } catch (e) {
      console.error("[Stamp Route Error]:", e);
      return new Response(
        JSON.stringify({ error: "Internal server error" }),
        { status: 500 },
      );
    }
  },
};
