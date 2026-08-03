// backend/routes/api/mou/suggest.ts
// Real-time field suggestions based on agreement type + field context
// Returns suggestions for a specific field as the user types
import { Handlers } from "$fresh/server.ts";
import { authenticateRequest } from "../../../../utils/auth_helpers.ts";
import { queryObject } from "../../../../database/connection.ts";

// Kenya-specific legal clauses by agreement type
const LEGAL_CLAUSES: Record<string, Record<string, string[]>> = {
  NDA: {
    description: [
      "This Non-Disclosure Agreement establishes the terms under which Confidential Information shall be disclosed between the Parties for the purpose of evaluating a potential business relationship.",
      "The Parties wish to explore a potential business relationship and in connection therewith, each Party may disclose to the other certain confidential and proprietary information.",
    ],
    confidentiality: [
      "Both Parties agree to maintain the confidentiality of all Confidential Information received from the other Party for a period of 3 years from the date of disclosure.",
      "The Receiving Party shall not disclose Confidential Information to any third party without prior written consent of the Disclosing Party.",
    ],
    ip_terms: [
      "No intellectual property rights are granted or implied by the disclosure of Confidential Information under this Agreement.",
      "Each Party retains all right, title and interest in and to its own Confidential Information.",
    ],
    termination_clause: [
      "This Agreement shall terminate 3 years from the Effective Date, unless extended by mutual written agreement.",
      "Either Party may terminate this Agreement with 30 days written notice to the other Party.",
    ],
    governing_law: [
      "This Agreement shall be governed by and construed in accordance with the Laws of Kenya.",
      "Any disputes arising under this Agreement shall be subject to the jurisdiction of the courts of Nairobi, Kenya.",
    ],
  },
  "Service Agreement": {
    description: [
      "This Service Level Agreement defines the services to be provided, performance standards, and mutual obligations between the Service Provider and the Client.",
      "The Provider agrees to deliver the services described herein in accordance with the agreed service levels and timelines.",
    ],
    renewal_terms: [
      "This Agreement automatically renews for successive 1-year periods unless written notice of non-renewal is provided 30 days prior to expiration.",
      "Renewal is subject to mutual agreement and updated service level terms.",
    ],
    termination_clause: [
      "Either party may terminate for material breach with 30 days written notice if the breach remains uncured.",
      "The Client may terminate with 60 days written notice for convenience.",
    ],
    governing_law: [
      "This Agreement shall be governed by the Laws of Kenya.",
      "Disputes shall be resolved through mediation before escalating to arbitration under the Arbitration Act, 1995 of Kenya.",
    ],
  },
  "Joint Venture": {
    description: [
      "This Joint Venture Agreement establishes the terms of collaboration between the Parties to undertake a specific business venture.",
      "The Parties agree to pool their resources and expertise for the purpose of executing the Project described herein.",
    ],
    ip_terms: [
      "Intellectual property developed jointly during the Joint Venture shall be owned equally by both Parties unless otherwise agreed.",
      "Each Party retains ownership of pre-existing IP contributed to the Joint Venture.",
    ],
    renewal_terms: [
      "The Joint Venture shall continue for the duration of the Project unless terminated earlier in accordance with this Agreement.",
      "The Parties may extend the Joint Venture by mutual written agreement.",
    ],
    termination_clause: [
      "Either Party may withdraw from the Joint Venture with 90 days written notice.",
      "Upon termination, assets shall be liquidated and proceeds distributed according to equity shares.",
    ],
    governing_law: [
      "This Agreement shall be governed by the Laws of Kenya.",
      "Disputes shall be resolved by arbitration under the Arbitration Act, 1995 of Kenya.",
    ],
  },
  "Supply Agreement": {
    description: [
      "This Supply Agreement establishes the terms under which the Supplier shall provide goods to the Buyer.",
      "The Supplier agrees to manufacture, supply and deliver the Products in accordance with the terms of this Agreement.",
    ],
    termination_clause: [
      "Either party may terminate for material breach with 30 days written notice if the breach remains uncured.",
      "The Buyer may terminate with 60 days written notice for convenience.",
    ],
    governing_law: [
      "This Agreement shall be governed by the Laws of Kenya.",
      "Any disputes shall be resolved in the courts of Nairobi, Kenya.",
    ],
  },
  "Partnership Agreement": {
    description: [
      "This Partnership Agreement establishes the terms of the partnership between the Parties for the conduct of business.",
      "The Parties agree to form a partnership for the purpose of carrying on business together.",
    ],
    renewal_terms: [
      "The Partnership shall continue for an initial term of 5 years and shall automatically renew for successive 2-year periods.",
      "Renewal is subject to mutual agreement at least 60 days before expiration.",
    ],
    termination_clause: [
      "Any Partner may exit the Partnership with 90 days written notice to the other Partners.",
      "The Partnership may be dissolved by mutual agreement or court order.",
    ],
    governing_law: [
      "This Agreement shall be governed by the Partnership Act, Laws of Kenya.",
      "Disputes shall be resolved through mediation before escalating to arbitration.",
    ],
  },
};

// Compliance hints per field type
const COMPLIANCE_HINTS: Record<string, string[]> = {
  title: [
    "Include the agreement type in the title for clarity",
    "Avoid vague titles — be specific about the partnership purpose",
  ],
  description: [
    "Clearly define the scope and objectives of the agreement",
    "Include the purpose of the MOU and what each party expects",
  ],
  governing_law: [
    "Kenyan law typically requires specifying the applicable Act",
    "Consider including dispute resolution mechanism (mediation/arbitration)",
  ],
  ip_terms: [
    "Clearly define ownership of pre-existing vs newly created IP",
    "Specify licensing rights for jointly developed IP",
  ],
  termination_clause: [
    "Include notice period requirements",
    "Specify consequences of early termination",
    "Address handling of pending obligations upon termination",
  ],
  renewal_terms: [
    "Specify whether renewal is automatic or requires written notice",
    "Include the notice period for non-renewal",
  ],
  confidentiality: [
    "Define what constitutes confidential information",
    "Specify the duration of confidentiality obligations",
    "Include exceptions for information that becomes publicly available",
  ],
};

export const handler: Handlers = {
  async POST(req) {
    try {
      const decoded = await authenticateRequest(req);
      if (!decoded?.user_id) {
        return new Response("Unauthorized", { status: 401 });
      }

      const body = await req.json();
      const { field, value: _value, agreement_type, tenant_id } = body;

      if (!field || !agreement_type) {
        return new Response(
          JSON.stringify({ error: "field and agreement_type required" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      // Get suggestions for this field + agreement type
      const clauseSuggestions = LEGAL_CLAUSES[agreement_type]?.[field] || [];
      const complianceHints = COMPLIANCE_HINTS[field] || [];

      // If tenant_id provided, fetch similar clauses from previous MOUs
      let similarClauses: string[] = [];
      if (tenant_id) {
        try {
          const prevClauses = await queryObject<{ description: string }>(
            `SELECT description FROM mous
             WHERE tenant_id = $1
               AND agreement_type = $2
               AND ${
              field === "description"
                ? "description"
                : field === "ip_terms"
                ? "ip_terms"
                : field === "termination_clause"
                ? "termination_clause"
                : field === "renewal_terms"
                ? "renewal_terms"
                : "1=1"
            } IS NOT NULL
               AND ${
              field === "description"
                ? "description"
                : field === "ip_terms"
                ? "ip_terms"
                : field === "termination_clause"
                ? "termination_clause"
                : field === "renewal_terms"
                ? "renewal_terms"
                : "1=1"
            } != ''
             ORDER BY created_at DESC
             LIMIT 5`,
            [tenant_id, agreement_type],
          );
          similarClauses = prevClauses.map((c) => {
            const val = c.description || "";
            return val.length > 200 ? val.slice(0, 200) + "..." : val;
          });
        } catch {
          // Ignore DB errors for suggestions
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          suggestions: clauseSuggestions,
          complianceHints,
          similarFromHistory: similarClauses,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("Failed to generate suggestions:", err);
      return new Response(
        JSON.stringify({ error: "Failed to generate suggestions" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};
