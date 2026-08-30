// routes/api/mou/create.ts
// Phase 3: MOU Creation with Automatic Obligation Extraction
import { type HandlerContext, type Handlers } from "$fresh/server.ts";
import { createMOU } from "../../../../database/models/mou.ts";
import { createAuditLog } from "../../../../database/models/audit_log.ts";
import { createParty } from "../../../../database/models/party.ts";
import { addPartyToMOU } from "../../../../database/models/mou_parties.ts";
import { verifyJWT } from "../../../../utils/auth.ts";
import { analyzeMOU } from "../../../services/hybrid-ai.ts";
import { getConnection, queryObject } from "../../../../database/connection.ts";
import { AGREEMENT_TYPE_CONFIGS } from "../../../utils/agreement_fields.ts";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function asUUID(v: unknown): string | undefined {
  if (typeof v === "string" && UUID_RE.test(v)) return v;
  return undefined;
}

type CreateContext = HandlerContext;

export const handler: Handlers = {
  async POST(req: Request, _ctx: CreateContext) {
    try {
      // 1. Authenticate user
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
        tenant_id: string;
        department_id: string;
      };
      if (!user) {
        return new Response(JSON.stringify({ message: "Invalid session" }), {
          status: 401,
        });
      }

      // 2. Parse request body
      const data = await req.json();

      // Basic validation
      if (
        !data.reference_no || !data.title || !data.start_date ||
        !data.end_date ||
        !data.agreement_type || !data.business_objective ||
        !Array.isArray(data.party_names) || data.party_names.length < 2 ||
        !data.party_names[0] || !data.party_names[1]
      ) {
        return new Response(
          JSON.stringify({ message: "Missing required agreement metadata" }),
          { status: 400 },
        );
      }

      // Validate type-specific required fields
      const typeConfig = AGREEMENT_TYPE_CONFIGS[data.agreement_type];
      if (typeConfig) {
        const missingFields: string[] = [];
        for (const field of typeConfig.fields) {
          if (field.required && !data[field.name]) {
            missingFields.push(field.label);
          }
        }
        if (missingFields.length > 0) {
          return new Response(
            JSON.stringify({
              message: `Missing required fields for ${typeConfig.label}: ${missingFields.join(", ")}`,
            }),
            { status: 400 },
          );
        }
      }

      const confidentialityLevel = data.confidentiality_level || (
        data.confidentiality ? "confidential" : "internal"
      );
      const bindingMetadata = data.binding_metadata || {};

      // Fetch department_id from DB (not in JWT)
      const userRows = await queryObject<{ department_id: string }>(
        "SELECT department_id FROM app_users WHERE user_id = $1",
        [user.user_id],
      );
      const departmentId = userRows[0]?.department_id;

      // 3. Create MOU in database (with UUID support)
      const mou = await createMOU({
        reference_no: data.reference_no,
        title: data.title,
        description: data.description || "",
        start_date: new Date(data.start_date),
        end_date: new Date(data.end_date),
        status: "Draft",
        governing_law: data.governing_law || "",
        agreement_type: data.agreement_type || "",
        business_objective: data.business_objective || "",
        party_names: Array.isArray(data.party_names)
          ? data.party_names.filter((name: unknown) => typeof name === "string")
          : [],
        confidentiality_level: confidentialityLevel,
        ip_terms: data.ip_terms || "",
        renewal_terms: data.renewal_terms || "",
        termination_clause: data.termination_clause || "",
        tenant_id: asUUID(user.tenant_id) || "00000000-0000-4000-8000-000000000000",
        owning_department_id: asUUID(data.owning_department_id) || asUUID(departmentId),
        created_by: asUUID(user.user_id),
        content_html: data.content_html || "",
        source_template_id: asUUID(data.source_template_id),
        binding_metadata: bindingMetadata,
      });

      console.log(`✅ MOU created: ${mou.mou_id}`);

      // 4. Attach extracted parties to the MOU when provided
      const extractedPartyNames = Array.isArray(data.party_names)
        ? data.party_names.filter((name: unknown) =>
          typeof name === "string" && name.trim()
        )
        : [];

      if (extractedPartyNames.length > 0) {
        try {
          for (const [index, partyName] of extractedPartyNames.entries()) {
            const trimmedName = String(partyName).trim();
            const partyId = await createParty({
              name: trimmedName,
              address: null,
              type: "organization",
            });
            await addPartyToMOU(
              mou.mou_id,
              partyId,
              index === 0 ? "Party A" : "Party B",
            );
          }
          console.log(
            `✅ Attached ${extractedPartyNames.length} extracted parties to MOU ${mou.mou_id}`,
          );
        } catch (partyErr) {
          console.error("Failed to attach extracted parties to MOU:", partyErr);
        }
      }

      // 5. Phase 3: Hybrid AI analysis with a local-first parser
      let analysisResult = null;
      if (data.auto_extract_obligations !== false) {
        console.log("📋 Running hybrid AI analysis for MOU content...");
        try {
          analysisResult = await analyzeMOU({
            title: mou.title,
            description: mou.description,
            governing_law: mou.governing_law,
            ip_terms: mou.ip_terms,
            renewal_terms: mou.renewal_terms,
            termination_clause: mou.termination_clause,
            binding_metadata: mou.binding_metadata || {},
          });
          console.log(
            `✅ Hybrid analysis complete via ${analysisResult.provider}; drafts=${analysisResult.obligationDrafts.length}`,
          );
        } catch (analyzeErr) {
          console.error("Failed to analyze MOU, continuing:", analyzeErr);
        }
      }

      try {
        await createAuditLog({
          mou_id: mou.mou_id,
          user_id: String(user.user_id),
          action: "create",
          entity_type: "mou",
          entity_id: mou.mou_id,
          old_values: null,
          new_values: {
            reference_no: mou.reference_no,
            title: mou.title,
            provider: analysisResult?.provider || "local",
            riskScore: analysisResult?.riskScore ?? null,
            flaggedRisks: analysisResult?.flaggedRisks ?? [],
            obligationDrafts: analysisResult?.obligationDrafts ?? [],
            party_names: extractedPartyNames,
          },
          ip_address: req.headers.get("x-forwarded-for"),
          user_agent: req.headers.get("user-agent"),
          payload_hash: null,
          previous_hash: null,
        });
      } catch (auditErr) {
        console.error("Failed to write audit log for MOU creation:", auditErr);
      }

      // 7. Auto-create expiry reminders for ALL parties (30 days before end_date)
      try {
        const endDate = new Date(data.end_date);
        const reminderDate = new Date(endDate);
        reminderDate.setDate(reminderDate.getDate() - 30);
        if (reminderDate > new Date()) {
          const conn = await getConnection();
          try {
            // Get all contacts for all parties on this MOU
            const allContactsResult = await conn.queryObject(
              `SELECT DISTINCT c.contact_id, c.email, p.name as party_name
               FROM contacts c
               JOIN parties p ON p.party_id = c.party_id
               JOIN mou_parties mp ON mp.party_id = p.party_id
               WHERE mp.mou_id = $1 AND c.contact_id IS NOT NULL`,
              [mou.mou_id],
            );

            const contacts = allContactsResult.rows || [];
            let reminderCount = 0;

            for (const contact of contacts) {
              const contactId = (contact as { contact_id: string }).contact_id;
              if (contactId) {
                await conn.queryObject(
                  `INSERT INTO reminders (
                    obligation_id, mou_id, recipient_contact_id, reminder_type,
                    scheduled_for, message_template, message_body, status, retry_count
                  ) VALUES ($1, $2, $3, 'in_app', $4, $5, $6, 'Scheduled', 0)`,
                  [
                    "00000000-0000-0000-0000-000000000000", // system-generated reminder
                    mou.mou_id,
                    contactId,
                    reminderDate,
                    "MOU Expiration Warning",
                    `The MOU "${mou.title}" (${mou.reference_no}) expires on ${data.end_date}. Please review and decide on renewal or termination.`,
                  ],
                );
                reminderCount++;
              }
            }

            console.log(
              `⏰ Auto-created ${reminderCount} expiry reminders for MOU ${mou.mou_id} scheduled for ${reminderDate.toISOString()}`,
            );
          } finally {
            conn.release();
          }
        }
      } catch (reminderErr) {
        // Non-critical — don't fail MOU creation if reminder fails
        console.error("Failed to create expiry reminders:", reminderErr);
      }

      return new Response(
        JSON.stringify({
          message: "MOU created successfully",
          mou_id: mou.mou_id,
          reference_no: mou.reference_no,
          agreement_type: mou.agreement_type,
          business_objective: mou.business_objective,
          party_names: mou.party_names,
          riskScore: analysisResult?.riskScore ?? null,
          flaggedRisks: analysisResult?.flaggedRisks ?? [],
          suggestions: analysisResult?.suggestions ?? {},
          obligationDrafts: analysisResult?.obligationDrafts ?? [],
          explanation: analysisResult?.explanation ?? [],
          provider: analysisResult?.provider ?? "local",
        }),
        { status: 201, headers: { "Content-Type": "application/json" } },
      );
    } catch (error) {
      console.error("Error creating MOU:", error);
      const errMessage = error instanceof Error
        ? error.message
        : "Internal server error";
      return new Response(
        JSON.stringify({ message: errMessage }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};
