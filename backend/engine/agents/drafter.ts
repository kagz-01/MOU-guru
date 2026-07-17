// backend/engine/agents/drafter.ts

import {
  createNotification,
  getExpiringMOUs,
  saveDraftAmendment,
} from "../tools/db_tools.ts";
import { askGeminiJSON } from "../llm.ts";
import { queryObject } from "../../../database/connection.ts";
import { Agent } from "./base.ts";
import { getLegalContextForJurisdiction } from "../tools/legal_context.ts";

const SYSTEM_USER_ID = "00000000-0000-0000-0000-000000000000"; // Represents the Autonomous Engine

type DraftResult = {
  amendment_title: string;
  amendment_description: string;
  changes_json: {
    extension_years: number;
    proposed_end_date: string;
    clauses_modified: string[];
    justification: string;
  };
};

export class DrafterAgent implements Agent {
  name = "Drafter";

  async execute(): Promise<void> {
    console.log(`🤖 [${this.name}] Starting scan for expiring MOUs...`);

    // Look for MOUs expiring in the next 30 days
    const expiringMous = await getExpiringMOUs(30);
    if (expiringMous.length === 0) {
      console.log("🤖 [Drafter] No expiring MOUs found.");
      return;
    }

    console.log(
      `🤖 [Drafter] Found ${expiringMous.length} expiring MOUs. Drafting renewals...`,
    );

    for (const mou of expiringMous) {
      // Check if we already drafted a renewal for this MOU recently to avoid spam
      const existingDraft = await queryObject<{ amendment_id: string }>(
        `SELECT amendment_id FROM amendments WHERE mou_id = $1 AND status = 'Proposed'`,
        [mou.mou_id],
      );

      if (existingDraft.length > 0) {
        console.log(
          `🤖 [Drafter] Renewal already drafted for MOU ${mou.mou_id}, skipping.`,
        );
        continue;
      }

      const legalContext = await getLegalContextForJurisdiction(
        mou.governing_law,
        `MOU renewal extension termination ${mou.renewal_terms || ""}`,
      );

      const prompt = `
You are the autonomous Legal Drafting Agent for MOU-Guru.
An MOU is expiring in less than 30 days. Draft a legally sound renewal amendment grounded in the applicable statutes below.

${legalContext}

MOU Title: ${mou.title}
Reference: ${mou.reference_no}
Governing Law: ${mou.governing_law || "Kenya"}
Current End Date: ${mou.end_date}
Renewal Terms (if any): ${mou.renewal_terms || "Not specified"}

Draft a standard 1-year renewal/extension amendment that is compliant with the governing law statutes provided. 
Provide the draft using this JSON structure:
{
  "amendment_title": "Renewal Addendum 1: [MOU Title]",
  "amendment_description": "A formal extension of the MOU for 1 additional year, executed in accordance with [cited law].",
  "changes_json": {
    "extension_years": 1,
    "proposed_end_date": "YYYY-MM-DD",
    "clauses_modified": ["Term and Duration"],
    "justification": "Standard renewal prior to expiration. Refer to [specific Act/Section]."
  }
}
    `;

      // Calculate a naive +1 year for the fallback
      const currentEnd = new Date(mou.end_date);
      currentEnd.setFullYear(currentEnd.getFullYear() + 1);

      const fallback: DraftResult = {
        amendment_title: `Renewal Addendum: ${mou.title}`,
        amendment_description:
          "Standard 1-year extension to prevent expiration.",
        changes_json: {
          extension_years: 1,
          proposed_end_date: currentEnd.toISOString().split("T")[0],
          clauses_modified: ["Duration"],
          justification: "System generated fallback draft.",
        },
      };

      const result = await askGeminiJSON<DraftResult>(prompt, fallback);

      // Save the draft as amendment_no = 1 (or query max + 1, but keeping it simple for now)
      // To be safe, let's get the max amendment_no for this MOU
      const maxQuery = await queryObject<{ max: number }>(
        `SELECT COALESCE(MAX(amendment_no), 0) as max FROM amendments WHERE mou_id = $1`,
        [mou.mou_id],
      );
      const nextAmendmentNo = (maxQuery[0]?.max || 0) + 1;

      await saveDraftAmendment(
        mou.mou_id,
        nextAmendmentNo,
        result.amendment_title,
        result.amendment_description,
        SYSTEM_USER_ID,
        result.changes_json,
      );

      console.log(`🤖 [Drafter] Drafted renewal for MOU ${mou.mou_id}`);

      // Find the admins/editors of this tenant to notify them
      const editors = await queryObject<{ user_id: string }>(
        `SELECT user_id FROM app_users WHERE tenant_id = $1 AND role IN ('admin', 'editor', 'superadmin')`,
        [mou.tenant_id],
      );

      for (const editor of editors) {
        await createNotification(
          editor.user_id,
          "📄 Auto-Draft Ready: MOU Renewal",
          `MOU "${mou.title}" expires soon. The AI Drafter has prepared a renewal addendum for your review.`,
          "info",
          "mou",
          mou.mou_id,
        );
      }
    }
  }
}
