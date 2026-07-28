import { Agent } from "./base.ts";
import { getMOUsWithNoObligations } from "../tools/db_tools.ts";
import { askGeminiJSON } from "../llm.ts";
import {
  createObligationsBatch,
  Obligation,
} from "../../../database/models/obligation.ts";
import { getSystemUserForTenant } from "../../../database/models/user.ts";
import { getLegalContextForJurisdiction } from "../tools/legal_context.ts";
import { createLogger } from "../../../utils/logger.ts";

const log = createLogger("ObligationMiner");

type ExtractedObligation = {
  title: string;
  description: string;
  due_date: string; // YYYY-MM-DD
  obligation_type: string;
};

export class ObligationMinerAgent implements Agent {
  name = "ObligationMiner";

  async execute(): Promise<void> {
    log.info("Scanning for MOUs lacking obligation tracking...");

    const mous = await getMOUsWithNoObligations();
    if (mous.length === 0) {
      log.info("All active MOUs are properly tracked.");
      return;
    }

    log.info(`Found ${mous.length} MOUs to process.`);

    for (const mou of mous) {
      log.info(`Mining obligations for MOU: ${mou.title}`);

      const legalContext = await getLegalContextForJurisdiction(
        mou.governing_law as string,
        `${mou.description as string || ""} ${mou.ip_terms as string || ""} ${
          mou.termination_clause as string || ""
        }`,
      );

      const prompt = `
You are the autonomous Obligation Miner for MOU-Guru.
Extract ALL key actionable milestones and obligations from the following MOU data, grounded in the legal statutes provided.
If dates are relative (e.g. "within 30 days of signing"), calculate them using Start Date: ${mou.start_date} and End Date: ${mou.end_date}.

${legalContext}

MOU Title: ${mou.title}
Strategic Description: ${mou.description}
IP Terms: ${mou.ip_terms || "None specified"}
Renewal Terms: ${mou.renewal_terms || "None specified"}
Termination Clause: ${mou.termination_clause || "None specified"}

Return ONLY a valid JSON array of obligations. For each one, reference the applicable legal provision where relevant:
[
  {
    "title": "Short title of obligation",
    "description": "Detailed description including the specific legal basis (e.g. 'Per DPA 2019 Section 41...')",
    "due_date": "YYYY-MM-DD",
    "obligation_type": "delivery | reporting | compliance | payment | confidentiality | data_protection | other"
  }
]
`;

      // Fallback
      const fallback: ExtractedObligation[] = [
        {
          title: "Initial Protocol Review",
          description: "Review the signed protocol for operational readiness.",
          due_date: new Date(
            new Date(mou.start_date as string).getTime() +
              14 * 24 * 60 * 60 * 1000,
          ).toISOString().split("T")[0], // +14 days
          obligation_type: "compliance",
        },
      ];

      let extracted: ExtractedObligation[];
      try {
        extracted = await askGeminiJSON<ExtractedObligation[]>(
          prompt,
          fallback,
        );
      } catch (err) {
        log.error(`Failed to mine obligations for MOU ${mou.mou_id}:`, err);
        extracted = fallback;
      }

      if (extracted.length === 0) {
        continue;
      }

      // We need a system user or the tenant's admin to act as responsible_party for auto-generated ones
      // For now we'll fetch a system user, or just use the first admin of the tenant
      const sysUser = await getSystemUserForTenant(mou.tenant_id as string);

      const obligationsToInsert: Omit<
        Obligation,
        "obligation_id" | "created_at" | "updated_at"
      >[] = extracted.map((ext) => ({
        mou_id: mou.mou_id as string,
        responsible_party_id: sysUser
          ? sysUser.user_id
          : "00000000-0000-0000-0000-000000000000",
        title: ext.title,
        description: ext.description,
        obligation_type: ext.obligation_type,
        due_date: new Date(ext.due_date),
        status: "Pending" as const,
        extracted_by_ai: true as const,
        ai_confidence_score: 0.85 as const,
        reminder_days_before: 7 as const,
      }));

      await createObligationsBatch(obligationsToInsert);

      log.info(
        `Mined and inserted ${obligationsToInsert.length} obligations for MOU ${mou.mou_id}.`,
      );
    }
  }
}
