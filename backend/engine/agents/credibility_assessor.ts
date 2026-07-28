import { Agent } from "./base.ts";
import { askGeminiJSON } from "../llm.ts";
import { createNotification, getTenants } from "../tools/db_tools.ts";
import { getPartiesByTenant, Party } from "../../../database/models/party.ts";
import { getSystemUserForTenant } from "../../../database/models/user.ts";
import { buildPartnerCredibilitySummary } from "../../services/credibility.ts";
import { createLogger } from "../../../utils/logger.ts";

const log = createLogger("CredibilityAssessor");

type CredibilityBrief = {
  briefing_title: string;
  overall_health_score: number;
  executive_summary: string;
  partner_risks: string[];
  recommended_actions: string[];
};

export class CredibilityAssessorAgent implements Agent {
  name = "CredibilityAssessor";

  async execute(): Promise<void> {
    log.info("Starting partner credibility assessment...");

    const tenants = await getTenants();
    if (tenants.length === 0) {
      log.info("No tenants found for credibility assessment.");
      return;
    }

    for (const tenant of tenants) {
      try {
        log.info(`Assessing partner credibility for tenant: ${tenant.name}`);
        const parties = await getPartiesByTenant(tenant.tenant_id);
        if (parties.length === 0) {
          log.debug("Tenant has no partner entities.", {
            tenantId: tenant.tenant_id,
          });
          continue;
        }

        const reviewed = await Promise.all(
          parties.map(async (value: unknown) => {
            const party = value as Party;
            const summary = await buildPartnerCredibilitySummary({
              name: party.name,
              address: party.address,
              type: party.type,
            });
            return { party, summary };
          }),
        );

        const lowScore = reviewed.filter((
          item: {
            party: Party;
            summary: { score: number; recommended_actions: string[] };
          },
        ) => item.summary.score < 60);
        if (lowScore.length === 0) {
          log.info(
            `Tenant ${tenant.name} has no low-confidence partner profiles.`,
          );
          continue;
        }

        const partnerIssues = lowScore.slice(0, 4).map(
          (
            item: {
              party: Party;
              summary: { score: number; recommended_actions: string[] };
            },
          ) => {
            return `${item.party.name} (${item.summary.score}/100): ${
              item.summary.recommended_actions.join(", ") ||
              "Review partner details"
            }`;
          },
        );

        const prompt =
          `You are an AI-driven credibility analyst for a Kenyan multi-tenant MOU platform.

Tenant: ${tenant.name}
Total partners reviewed: ${reviewed.length}
Low credibility partners: ${lowScore.length}

For each low credibility partner, summarize the main risk and give an executive recommendation. Return only valid JSON in this format:
{
  "briefing_title": "Partner Credibility Intelligence",
  "overall_health_score": 0,
  "executive_summary": "...",
  "partner_risks": ["..."],
  "recommended_actions": ["..."]
}

Partner summaries:
${partnerIssues.map((line: string) => `- ${line}`).join("\n")}
`;

        const fallback: CredibilityBrief = {
          briefing_title: "Partner Credibility Intelligence",
          overall_health_score: Math.max(
            0,
            100 - lowScore.length * 10,
          ),
          executive_summary:
            `There are ${lowScore.length} partner(s) requiring credibility review for ${tenant.name}.`,
          partner_risks: partnerIssues,
          recommended_actions: [
            "Review partner registration and address verification.",
            "Confirm the partner's legal status and supporting documents.",
          ],
        };

        const brief = await askGeminiJSON<CredibilityBrief>(prompt, fallback);

        const admin = await getSystemUserForTenant(tenant.tenant_id);
        if (!admin) {
          log.warn(`No admin user found for tenant ${tenant.name}`);
          continue;
        }

        const notificationBody =
          `Partner credibility review found ${lowScore.length} partner(s) below the confidence threshold.\n\nExecutive summary:\n${brief.executive_summary}\n\nRisks:\n${
            brief.partner_risks.map((risk) => `- ${risk}`).join("\n")
          }\n\nRecommendations:\n${
            brief.recommended_actions.map((action) => `- ${action}`).join("\n")
          }`;

        await createNotification(
          admin.user_id,
          `⚠️ Partner Credibility Alert: ${lowScore.length} partner(s)`,
          notificationBody,
          "warning",
          "partner_credibility",
          tenant.tenant_id,
        );

        log.info(
          `Dispatched partner credibility alert for tenant ${tenant.name}`,
        );
      } catch (error) {
        log.error(
          `Credibility assessment failed for tenant ${tenant.tenant_id}:`,
          error,
        );
      }
    }
  }
}
