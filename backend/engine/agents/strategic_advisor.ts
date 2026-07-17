import { Agent } from "./base.ts";
import {
  createNotification,
  getTenantPortfolioSummary,
  getTenants,
} from "../tools/db_tools.ts";
import { askGeminiJSON } from "../llm.ts";
import { getSystemUserForTenant } from "../../../database/models/user.ts";
import { getLegalContextForJurisdiction } from "../tools/legal_context.ts";

type StrategicBrief = {
  briefing_title: string;
  portfolio_health_score: number; // 0-100
  executive_summary: string;
  key_risks: string[];
  strategic_recommendations: string[];
};

export class StrategicAdvisorAgent implements Agent {
  name = "StrategicAdvisor";

  async execute(): Promise<void> {
    console.log(`🤖 [${this.name}] Compiling portfolio intelligence briefs...`);

    const tenants = await getTenants();
    if (tenants.length === 0) {
      return;
    }

    for (const tenant of tenants) {
      console.log(
        `🤖 [${this.name}] Analyzing portfolio for tenant: ${tenant.name}`,
      );

      console.log(
        `🤖 [${this.name}] Tenant id raw value:`,
        tenant.tenant_id,
        "type:",
        typeof tenant.tenant_id,
      );
      const summary = await getTenantPortfolioSummary(tenant.tenant_id);

      if (summary.total_mous === 0) {
        continue; // Nothing to report
      }

      // Pull general regulatory context (applicable to all MOUs in the portfolio)
      const legalContext = await getLegalContextForJurisdiction(
        "Kenya",
        "contract management governance data protection employment compliance",
      );

      const prompt = `
You are the autonomous Strategic Advisor for MOU-Guru.
Analyze the following tenant portfolio metrics and generate a concise executive brief, grounded in the applicable regulatory landscape below.

${legalContext}

Tenant: ${tenant.name}
Total Active MOUs: ${summary.active_mous} / ${summary.total_mous}
Expired MOUs: ${summary.expired_mous}
MOUs Expiring in <30 Days: ${summary.expiring_soon}

Provide your brief in the following JSON format, citing any applicable laws in your risks and recommendations:
{
  "briefing_title": "Q3 Protocol Portfolio Brief",
  "portfolio_health_score": 85,
  "executive_summary": "High-level 2 sentence summary of their operational standing.",
  "key_risks": ["Risk 1 (e.g. cites DPA 2019 Section 41)", "Risk 2"],
  "strategic_recommendations": ["Recommendation 1", "Recommendation 2"]
}
`;

      const fallback: StrategicBrief = {
        briefing_title: "Automated Portfolio Health Brief",
        portfolio_health_score: 75,
        executive_summary:
          "The portfolio is stable but requires attention to expiring agreements.",
        key_risks: ["Pending expirations"],
        strategic_recommendations: ["Review expiring MOUs"],
      };

      let brief: StrategicBrief;
      try {
        brief = await askGeminiJSON<StrategicBrief>(prompt, fallback);
      } catch (e) {
        console.error(
          `🤖 [${this.name}] Failed to generate brief for tenant ${tenant.tenant_id}:`,
          e,
        );
        brief = fallback;
      }

      const admin = await getSystemUserForTenant(tenant.tenant_id);
      if (admin) {
        // Send the brief as a notification
        const notificationBody = `
**${brief.executive_summary}**
Health: ${brief.portfolio_health_score}/100

**Risks:**
${brief.key_risks.map((r) => "- " + r).join("\n")}

**Recommendations:**
${brief.strategic_recommendations.map((r) => "- " + r).join("\n")}
        `.trim();

        await createNotification(
          admin.user_id,
          `📊 Strategic Intelligence: ${brief.briefing_title}`,
          notificationBody,
          brief.portfolio_health_score < 60 ? "warning" : "info",
        );
        console.log(
          `🤖 [${this.name}] Dispatched intelligence brief to Admin of ${tenant.name}`,
        );
      }
    }
  }
}
