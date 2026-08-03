// backend/utils/templates.ts

export type MouFormData = {
  reference_no: string;
  title: string;
  start_date: string;
  end_date: string;
  agreement_type: string;
  business_objective: string;
  party_names: string[];
  description: string;
  governing_law: string;
  confidentiality: boolean;
  confidentiality_level?: string;
  confidentiality_duration?: string;
  ip_terms: string;
  renewal_terms: string;
  termination_clause: string;
  owning_department_id: number;
  binding_metadata: Record<string, boolean>;
  content_html?: string;
  source_template_id?: string;
  category?: string;
  dispute_resolution?: string;
  non_compete?: boolean;
  non_solicitation?: boolean;
  sla_metrics?: string;
  payment_terms?: string;
  equity_split?: string;
  capital_contributions?: string;
  governance_structure?: string;
  profit_sharing?: string;
  decision_making?: string;
  delivery_terms?: string;
  quality_standards?: string;
  volume_commitments?: string;
};

export interface MouTemplate {
  id: string;
  title: string;
  description: string;
  icon: string;
  data: Partial<MouFormData>;
}

export interface TemplateCategory {
  id: string;
  title: string;
  description: string;
  templates: MouTemplate[];
}

const defaultBinding = {
  description: false,
  governing_law: true,
  ip_terms: false,
  renewal_terms: false,
  termination_clause: true,
};

export const emptyTemplateData: MouFormData = {
  reference_no: "",
  title: "",
  start_date: "",
  end_date: "",
  agreement_type: "",
  business_objective: "",
  party_names: ["", ""],
  description: "",
  governing_law: "Laws of Kenya",
  confidentiality: false,
  confidentiality_level: "internal",
  ip_terms: "",
  renewal_terms: "",
  termination_clause: "",
  owning_department_id: 1,
  binding_metadata: {
    description: false,
    governing_law: false,
    ip_terms: false,
    renewal_terms: false,
    termination_clause: false,
  },
  content_html: "",
  source_template_id: undefined,
};

export const MOU_TEMPLATE_CATEGORIES: TemplateCategory[] = [
  // ============================================================================
  // AGRIBUSINESS
  // ============================================================================
  {
    id: "agribusiness",
    title: "Agribusiness",
    description: "Supply chain, cooperatives, and farming agreements.",
    templates: [
      {
        id: "agri-offtake",
        title: "Produce Offtake Agreement",
        description:
          "Standardized buyer/farmer commitments with yield pricing and delivery terms.",
        icon: "🚜",
        data: {
          title: "Produce Offtake Agreement",
          agreement_type: "Supply Agreement",
          description:
            "This Agreement governs the commercial supply of agricultural produce between the Producer and the Buyer. The Buyer agrees to purchase the agreed quota at the pre-negotiated rate, subject to quality standards and delivery schedules.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Either party may terminate for material breach with 30 days' written notice if the breach is not remedied within that period. Immediate termination is permitted for insolvency or fraud.",
          dispute_resolution:
            "Disputes shall first be resolved through mediation under the Nairobi Centre for International Arbitration (NCIA) rules. If unresolved within 30 days, disputes shall proceed to binding arbitration under the Arbitration Act, 1995 (Kenya).",
          ip_terms:
            "No intellectual property rights are transferred under this Agreement. Each party retains ownership of pre-existing IP.",
          renewal_terms:
            "This Agreement renews automatically for successive 12-month periods unless either party provides 60 days' written notice of non-renewal.",
          delivery_terms: "DAP (Delivered at Place)",
          quality_standards:
            "Produce must meet KEBS standards and the specifications in Annex A. Buyer may reject non-conforming produce within 5 business days of delivery.",
          volume_commitments:
            "Minimum 5,000 kg per month, maximum 20,000 kg per month, subject to seasonal adjustment as agreed in Annex B.",
          payment_terms: "Net 30 days from delivery and acceptance",
          confidentiality: false,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            renewal_terms: true,
            ip_terms: true,
          },
          content_html: `<h2>Produce Offtake Agreement</h2>
<p>This Produce Offtake Agreement (the "<strong>Agreement</strong>") is entered into on the Effective Date between the parties identified in the MOU header (collectively, the "<strong>Parties</strong>").</p>

<h3>1. Definitions</h3>
<p>In this Agreement, unless the context otherwise requires:</p>
<ul>
  <li>"<strong>Producer</strong>" means the party growing, cultivating, or producing the Agricultural Produce.</li>
  <li>"<strong>Buyer</strong>" means the party purchasing the Agricultural Produce for commercial purposes.</li>
  <li>"<strong>Produce</strong>" means the agricultural products described in Annex A.</li>
  <li>"<strong>Delivery Point</strong>" means the location specified in Annex A for delivery of Produce.</li>
</ul>

<h3>2. Scope of Agreement</h3>
<p>The Producer agrees to deliver and the Buyer agrees to purchase the quantities and quality of Produce specified in <strong>Annex A</strong> (the "<strong>Commitment</strong>"), subject to the terms and conditions of this Agreement.</p>

<h3>3. Pricing and Payment</h3>
<p>3.1. Prices for the Produce shall be as set out in <strong>Annex B</strong>.</p>
<p>3.2. The Buyer shall make payment within <strong>30 days</strong> of delivery and acceptance of the Produce.</p>
<p>3.3. Late payments shall attract interest at the rate of 2% per month above the Central Bank of Kenya base rate.</p>

<h3>4. Delivery and Acceptance</h3>
<p>4.1. Delivery terms are <strong>DAP (Delivered at Place)</strong> as described in Annex A.</p>
<p>4.2. The Buyer shall inspect and accept or reject the Produce within <strong>5 business days</strong> of delivery.</p>
<p>4.3. Rejection must be accompanied by written reasons and photographic evidence of non-conformity.</p>

<h3>5. Quality Standards</h3>
<p>5.1. All Produce must meet <strong>Kenya Bureau of Standards (KEBS)</strong> requirements and the specifications in Annex A.</p>
<p>5.2. The Producer warrants that Produce is free from harmful pesticides, contaminants, and diseases beyond acceptable residual limits.</p>

<h3>6. Warranties</h3>
<p>6.1. The Producer warrants good and marketable title to the Produce.</p>
<p>6.2. The Buyer warrants financial capacity to perform payment obligations.</p>
<p>6.3. Both parties warrant they have full authority to enter into this Agreement.</p>

<h3>7. Indemnification</h3>
<p>Each party shall indemnify the other against losses arising from breach of warranties, negligence, or violation of applicable law, including the <strong>Crops Act (Cap 318)</strong> and <strong>Food and Drugs Act (Cap 254)</strong>.</p>

<h3>8. Force Majeure</h3>
<p>Neither party shall be liable for failure to perform due to events beyond reasonable control, including natural disasters, drought, floods, government restrictions, or pandemic, provided the affected party gives notice within 7 days and uses reasonable efforts to mitigate.</p>

<h3>9. Limitation of Liability</h3>
<p>Neither party's aggregate liability shall exceed the total value of Produce transacted under this Agreement in the 12 months preceding the claim.</p>

<h3>10. Confidentiality</h3>
<p>Both parties shall keep confidential the terms of this Agreement and any proprietary information disclosed, except as required by law or with written consent.</p>

<h3>11. Governing Law and Dispute Resolution</h3>
<p>This Agreement is governed by the <strong>Laws of Kenya</strong>. Disputes shall first be resolved through mediation under the NCIA rules. If unresolved within 30 days, disputes shall proceed to binding arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>12. Termination</h3>
<p>12.1. Either party may terminate for material breach with <strong>30 days' written notice</strong> if the breach is not remedied.</p>
<p>12.2. Immediate termination is permitted for insolvency, fraud, or repeated material breach.</p>

<h3>13. Entire Agreement</h3>
<p>This Agreement constitutes the entire understanding between the Parties and supersedes all prior negotiations, representations, or agreements relating to the subject matter.</p>

<h3>14. Amendments</h3>
<p>No modification of this Agreement shall be valid unless made in writing and signed by both Parties.</p>

<h3>15. Severability</h3>
<p>If any provision is held invalid or unenforceable, the remaining provisions shall continue in full force and effect.</p>

<h3>16. Notices</h3>
<p>All notices under this Agreement shall be in writing and sent to the addresses specified in the MOU header, or as updated by written notice.</p>`,
        },
      },
      {
        id: "agri-leasing",
        title: "Equipment Leasing",
        description:
          "Leasing terms for tractors, processing machinery, and farm equipment.",
        icon: "⚙️",
        data: {
          title: "Agricultural Equipment Leasing Agreement",
          agreement_type: "Service Agreement",
          description:
            "This Agreement outlines the terms under which the Lessor provides agricultural machinery and equipment to the Lessee for the specified duration, including maintenance obligations and liability allocation.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Either party may terminate with 30 days' written notice. The Lessor may terminate immediately if the Lessee misuses the equipment or fails to maintain insurance.",
          dispute_resolution:
            "Disputes shall be resolved through arbitration under the Arbitration Act, 1995 (Kenya), with proceedings held in Nairobi.",
          ip_terms:
            "All modifications, improvements, or attachments to the equipment remain the property of the Lessor unless otherwise agreed in writing.",
          renewal_terms:
            "The lease renews for successive 6-month periods unless either party provides 30 days' written notice of non-renewal.",
          payment_terms: "Monthly in advance, due on the 1st of each month",
          sla_metrics:
            "Lessor shall respond to equipment breakdown reports within 24 hours and provide replacement equipment within 48 hours for critical failures.",
          confidentiality: false,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            renewal_terms: true,
            ip_terms: true,
          },
          content_html: `<h2>Agricultural Equipment Leasing Agreement</h2>
<p>This Equipment Leasing Agreement (the "<strong>Agreement</strong>") is entered into on the Effective Date between the Lessor and Lessee identified in the MOU header.</p>

<h3>1. Equipment</h3>
<p>1.1. The equipment covered by this Agreement is described in <strong>Annex A</strong>, including make, model, serial number, and condition.</p>
<p>1.2. The Lessor warrants that the equipment is in good working order and fit for its intended agricultural purpose at the time of delivery.</p>

<h3>2. Lease Term</h3>
<p>2.1. The lease commences on the Effective Date and continues for the Term specified in the MOU header.</p>
<p>2.2. The lease renews for successive 6-month periods unless either party provides 30 days' written notice of non-renewal.</p>

<h3>3. Fees and Payment</h3>
<p>3.1. The Lessee shall pay lease fees monthly in advance as set out in Annex B.</p>
<p>3.2. Late payments attract interest at 2% per month above the CBK base rate.</p>
<p>3.3. The Lessee is responsible for fuel, consumables, and routine operational costs.</p>

<h3>4. Maintenance and Use</h3>
<p>4.1. The Lessee shall operate equipment in accordance with manufacturer's instructions and applicable safety regulations.</p>
<p>4.2. Routine maintenance (oil changes, filter replacements, tyre checks) shall be performed by the Lessee at the Lessee's cost.</p>
<p>4.3. Major repairs require prior written approval from the Lessor and must be carried out by authorized service providers.</p>
<p>4.4. The Lessee shall maintain a maintenance log and make it available for inspection upon request.</p>

<h3>5. Insurance</h3>
<p>5.1. The Lessee shall maintain comprehensive insurance covering the equipment against theft, accidental damage, and third-party liability.</p>
<p>5.2. Proof of insurance shall be provided to the Lessor within 7 days of delivery.</p>

<h3>6. Risk and Title</h3>
<p>6.1. Title to the equipment remains with the Lessor at all times.</p>
<p>6.2. Risk of loss or damage passes to the Lessee upon delivery and returns to the Lessor upon redelivery.</p>

<h3>7. Return of Equipment</h3>
<p>7.1. The Lessee shall return the equipment in the same condition as received, subject to reasonable wear and tear.</p>
<p>7.2. The Lessee shall bear the cost of repairs for damage beyond normal wear and tear.</p>

<h3>8. Intellectual Property</h3>
<p>All modifications, improvements, or attachments to the equipment remain the property of the Lessor unless otherwise agreed in writing.</p>

<h3>9. Indemnification</h3>
<p>The Lessee shall indemnify the Lessor against claims arising from the Lessee's use, misuse, or storage of the equipment, including environmental damage.</p>

<h3>10. Force Majeure</h3>
<p>Neither party shall be liable for delay or failure to perform due to events beyond reasonable control, including natural disasters, government action, or pandemic, provided notice is given within 7 days.</p>

<h3>11. Governing Law and Dispute Resolution</h3>
<p>This Agreement is governed by the <strong>Laws of Kenya</strong>. Disputes shall be resolved through arbitration under the <strong>Arbitration Act, 1995</strong>, with proceedings in Nairobi.</p>

<h3>12. Termination</h3>
<p>12.1. Either party may terminate with <strong>30 days' written notice</strong>.</p>
<p>12.2. The Lessor may terminate immediately if the Lessee misuses the equipment, fails to maintain insurance, or becomes insolvent.</p>

<h3>13. Entire Agreement</h3>
<p>This Agreement constitutes the entire understanding between the Parties and supersedes all prior agreements relating to the equipment.</p>

<h3>14. Amendments</h3>
<p>No modification shall be valid unless made in writing and signed by both Parties.</p>

<h3>15. Severability</h3>
<p>If any provision is held invalid, the remaining provisions shall continue in full force.</p>

<h3>16. Notices</h3>
<p>All notices shall be in writing and sent to the addresses in the MOU header.</p>`,
        },
      },
      {
        id: "agri-finance",
        title: "Supply Chain Finance Agreement",
        description:
          "Financing support for farmers, buyers, and warehousing operators.",
        icon: "💰",
        data: {
          title: "Agricultural Supply Chain Finance Agreement",
          agreement_type: "Service Agreement",
          description:
            "This Agreement establishes financing terms for eligible agricultural produce and supply chain participants, including advance payments, warehouse receipts, and repayment milestones.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "The Financier may terminate immediately upon default of payment terms. The Supplier may terminate with 60 days' written notice if all obligations are fulfilled.",
          dispute_resolution:
            "Disputes shall be resolved through arbitration under the Arbitration Act, 1995 (Kenya). The seat of arbitration shall be Nairobi.",
          ip_terms:
            "No intellectual property is transferred. Each party retains ownership of pre-existing IP and trade secrets.",
          renewal_terms:
            "The facility may be reviewed and renewed annually upon satisfactory performance and compliance, subject to 30 days' written notice.",
          payment_terms:
            "Repayment due within 90 days of delivery and acceptance by the Buyer",
          sla_metrics:
            "Financier shall disburse approved funds within 3 business days of receiving complete documentation.",
          confidentiality: true,
          confidentiality_duration: "3 years",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            renewal_terms: true,
            ip_terms: true,
          },
          content_html: `<h2>Agricultural Supply Chain Finance Agreement</h2>
<p>This Agreement governs the provision of working capital finance to the Supplier through the Agent and the off-taker (the "<strong>Buyer</strong>").</p>

<h3>1. Definitions</h3>
<ul>
  <li>"<strong>Financier</strong>" means the party providing financing facilities.</li>
  <li>"<strong>Supplier</strong>" means the agricultural producer or aggregator accessing finance.</li>
  <li>"<strong>Warehouse Receipt</strong>" means a document certifying deposit of commodities in an approved warehouse.</li>
</ul>

<h3>2. Purpose</h3>
<p>To provide financing for purchase, storage, and delivery of agricultural commodities under agreed commercial terms, using warehouse receipts as collateral.</p>

<h3>3. Financing Facility</h3>
<p>3.1. The Financier will advance funds upon receipt of approved warehouse receipts and delivery notices.</p>
<p>3.2. Maximum facility amount is as specified in the MOU header, subject to periodic review.</p>
<p>3.3. Interest shall accrue at the rate specified in Annex A, calculated on a reducing balance basis.</p>

<h3>4. Security</h3>
<p>4.1. Funds are secured by the goods in storage and the receivables arising from the supply contract.</p>
<p>4.2. The Supplier grants the Financier a first-priority lien on all commodities stored under this Agreement.</p>
<p>4.3. The Supplier shall maintain adequate insurance on stored goods, with the Financier named as loss payee.</p>

<h3>5. Repayment</h3>
<p>5.1. Repayment is due within <strong>90 days</strong> of delivery and acceptance by the Buyer.</p>
<p>5.2. Early repayment is permitted without penalty.</p>
<p>5.3. Late repayment attracts interest at 2% per month above the agreed rate.</p>

<h3>6. Disbursement</h3>
<p>6.1. The Financier shall disburse approved funds within <strong>3 business days</strong> of receiving complete documentation.</p>
<p>6.2. Documentation requirements are set out in Annex B.</p>

<h3>7. Compliance</h3>
<p>7.1. The Supplier shall comply with all applicable laws, including the <strong>Warehouse Receipts System Act, 2019</strong> and <strong>Proceeds of Crime and Anti-Money Laundering Act, 2009</strong>.</p>
<p>7.2. The Financier reserves the right to audit the Supplier's records upon 7 days' written notice.</p>

<h3>8. Representations and Warranties</h3>
<p>8.1. The Supplier warrants clear title to all commodities pledged as security.</p>
<p>8.2. The Supplier warrants that no other party has a lien or encumbrance on the pledged goods.</p>

<h3>9. Indemnification</h3>
<p>The Supplier shall indemnify the Financier against losses arising from breach of warranties, fraud, or misrepresentation regarding pledged commodities.</p>

<h3>10. Force Majeure</h3>
<p>Neither party shall be liable for non-performance due to events beyond reasonable control, including drought, pest infestation, government restrictions, or pandemic.</p>

<h3>11. Confidentiality</h3>
<p>All information exchanged under this Agreement is confidential for <strong>3 years</strong> following termination, except as required by law.</p>

<h3>12. Governing Law and Dispute Resolution</h3>
<p>This Agreement is governed by the <strong>Laws of Kenya</strong>. Disputes shall be resolved through arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>13. Termination</h3>
<p>13.1. The Financier may terminate immediately upon default of payment terms.</p>
<p>13.2. The Supplier may terminate with 60 days' written notice if all obligations are fulfilled.</p>

<h3>14. Entire Agreement</h3>
<p>This Agreement constitutes the entire understanding between the Parties.</p>

<h3>15. Amendments</h3>
<p>No modification shall be valid unless in writing and signed by both Parties.</p>

<h3>16. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>17. Notices</h3>
<p>All notices shall be in writing and sent to the addresses in the MOU header.</p>`,
        },
      },
      {
        id: "agri-jv",
        title: "Processing Joint Venture",
        description:
          "Joint partnership for agro-processing, quality control, and marketing.",
        icon: "🏭",
        data: {
          title: "Agricultural Processing Joint Venture Agreement",
          agreement_type: "Joint Venture",
          description:
            "This Joint Venture Agreement creates a collaboration between the Parties to develop, finance, and operate a processing facility for agricultural products, including equity contributions, governance, and profit sharing.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Either party may exit with 90 days' written notice. The remaining party has the right of first refusal to purchase the exiting party's equity at fair market value.",
          dispute_resolution:
            "Disputes shall be resolved through mediation first. If unresolved within 30 days, disputes proceed to arbitration under the Arbitration Act, 1995 (Kenya).",
          ip_terms:
            "Intellectual property developed jointly belongs to the Joint Venture. Pre-existing IP remains with the originating party, licensed to the JV for the term.",
          renewal_terms:
            "The Joint Venture continues for the term specified in the MOU header and may be extended by unanimous resolution of the management committee.",
          equity_split: "50/50",
          capital_contributions:
            "Each party contributes capital, land, equipment, or operational expertise as described in Annex A. Contributions are valued at fair market value as agreed by an independent valuer.",
          governance_structure: "Equal Management Committee",
          profit_sharing:
            "Profits and losses are shared in proportion to equity contributions, distributed quarterly.",
          decision_making: "Majority Vote",
          confidentiality: true,
          confidentiality_duration: "5 years",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            renewal_terms: true,
            ip_terms: true,
          },
          content_html:
            `<h2>Agricultural Processing Joint Venture Agreement</h2>
<p>This Agreement sets out the roles, contributions, and governance of the Joint Venture between the Parties.</p>

<h3>1. Definitions</h3>
<ul>
  <li>"<strong>Joint Venture</strong>" means the collaboration formed under this Agreement.</li>
  <li>"<strong>Management Committee</strong>" means the governing body of the Joint Venture.</li>
  <li>"<strong>Facility</strong>" means the processing plant and associated infrastructure.</li>
</ul>

<h3>2. Purpose and Scope</h3>
<p>To process raw agricultural inputs into value-added products for domestic and export markets, including grading, packaging, storage, and distribution.</p>

<h3>3. Equity and Capital Contributions</h3>
<p>3.1. Each Party contributes capital, land, equipment, or operational expertise as described in <strong>Annex A</strong>.</p>
<p>3.2. Contributions are valued at fair market value as agreed by an independent valuer.</p>
<p>3.3. Additional capital requirements shall be funded pro-rata unless otherwise agreed.</p>

<h3>4. Governance</h3>
<p>4.1. The Joint Venture is governed by a <strong>Management Committee</strong> with equal representation from each Party.</p>
<p>4.2. Decisions are made by majority vote. Material decisions (asset disposal >KES 5M, new debt, admission of new partners) require unanimous consent.</p>
<p>4.3. The Management Committee shall meet monthly or as otherwise agreed.</p>

<h3>5. Operations</h3>
<p>5.1. Day-to-day operations shall be managed by a designated Operations Manager appointed by the Management Committee.</p>
<p>5.2. The Facility shall comply with all applicable regulations, including <strong>KEBS standards</strong>, <strong>Kenya Plant Health Inspectorate Service (KEPHIS)</strong>, and <strong>Public Health Act</strong> requirements.</p>

<h3>6. Profit Sharing and Losses</h3>
<p>6.1. Profits and losses are shared in proportion to equity contributions.</p>
<p>6.2. Distributions are made quarterly, subject to retention of adequate working capital as determined by the Management Committee.</p>

<h3>7. Intellectual Property</h3>
<p>7.1. IP developed jointly belongs to the Joint Venture.</p>
<p>7.2. Pre-existing IP remains with the originating party, licensed to the JV for the term of this Agreement.</p>

<h3>8. Confidentiality</h3>
<p>Both parties shall keep confidential all proprietary information for <strong>5 years</strong> following termination of this Agreement.</p>

<h3>9. Non-Competition</h3>
<p>During the term and for 12 months thereafter, neither party shall operate a competing processing facility within 100 km of the Facility without written consent.</p>

<h3>10. Indemnification</h3>
<p>Each party shall indemnify the other against claims arising from its own negligence, breach, or wilful misconduct.</p>

<h3>11. Force Majeure</h3>
<p>Neither party shall be liable for non-performance due to events beyond reasonable control, including natural disasters, government action, or pandemic.</p>

<h3>12. Governing Law and Dispute Resolution</h3>
<p>This Agreement is governed by the <strong>Laws of Kenya</strong>. Disputes shall first be resolved through mediation. If unresolved within 30 days, disputes proceed to arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>13. Exit and Termination</h3>
<p>13.1. Either party may exit with <strong>90 days' written notice</strong>.</p>
<p>13.2. The remaining party has the right of first refusal to purchase the exiting party's equity at fair market value.</p>
<p>13.3. The Joint Venture may be dissolved by unanimous resolution or court order.</p>

<h3>14. Entire Agreement</h3>
<p>This Agreement constitutes the entire understanding between the Parties.</p>

<h3>15. Amendments</h3>
<p>No modification shall be valid unless in writing and signed by both Parties.</p>

<h3>16. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>17. Notices</h3>
<p>All notices shall be in writing and sent to the addresses in the MOU header.</p>`,
        },
      },
    ],
  },

  // ============================================================================
  // CHAMAS & COMMUNITY
  // ============================================================================
  {
    id: "chamas",
    title: "Chamas & Community",
    description: "Savings groups, investment syndicates, and micro-lending.",
    templates: [
      {
        id: "chama-constitution",
        title: "Chama Constitution",
        description:
          "Defines contribution rules, penalties, leadership, and governance structure.",
        icon: "🤝",
        data: {
          title: "Chama Operating Protocol",
          agreement_type: "Partnership Agreement",
          description:
            "This Protocol serves as the binding constitution for the Chama. It defines mandatory monthly contributions, meeting quorums, default penalties, leadership roles, and dispute resolution mechanisms for all members.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "A member may exit the Chama by providing 60 days' written notice. Their aggregate contributions will be refunded minus any outstanding fines or loan balances. The Chama may be dissolved by resolution of 75% of members.",
          dispute_resolution:
            "Disputes between members shall first be resolved through the Chama's internal mediation committee. If unresolved within 14 days, disputes shall be referred to the NCIA for arbitration.",
          profit_sharing:
            "Dividends from Chama investments are distributed quarterly in proportion to each member's accumulated contribution balance.",
          decision_making: "Majority Vote",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            profit_sharing: true,
          },
          content_html: `<h2>Chama Operating Protocol</h2>
<p>This Protocol serves as the binding constitution for the Chama identified in the MOU header (the "<strong>Chama</strong>").</p>

<h3>1. Objectives</h3>
<p>The Chama is established for the purposes of:</p>
<ul>
  <li>Pooling financial resources for investment and lending;</li>
  <li>Providing members with access to credit and investment opportunities;</li>
  <li>Promoting financial literacy and wealth creation among members.</li>
</ul>

<h3>2. Membership</h3>
<p>2.1. Membership is open to individuals approved by existing members through a majority vote.</p>
<p>2.2. Each member shall pay an admission fee of KES _____ as set out in Annex A.</p>
<p>2.3. A member may be expelled for gross misconduct by a 75% vote of remaining members.</p>

<h3>3. Contributions</h3>
<p>3.1. Each member shall contribute a minimum of KES _____ per month as specified in Annex A.</p>
<p>3.2. Contributions are due on the _____ of each month.</p>
<p>3.3. Late contributions attract a penalty of KES _____ per day of delay.</p>
<p>3.4. A member who fails to contribute for 3 consecutive months may be expelled after written notice.</p>

<h3>4. Meetings</h3>
<p>4.1. General meetings shall be held monthly on the _____ at _____.</p>
<p>4.2. A quorum of _____ members (or 50%, whichever is greater) is required for valid proceedings.</p>
<p>4.3. Extraordinary meetings may be called by the Chairperson or upon written request of 30% of members.</p>

<h3>5. Leadership</h3>
<p>5.1. The Chama shall be managed by an Executive Committee consisting of Chairperson, Vice-Chairperson, Secretary, Treasurer, and two ordinary members.</p>
<p>5.2. Officers are elected annually by majority vote at the Annual General Meeting.</p>
<p>5.3. Officers may serve a maximum of two consecutive terms.</p>

<h3>6. Financial Management</h3>
<p>6.1. The Treasurer shall maintain accurate records of all contributions, disbursements, and investments.</p>
<p>6.2. Financial statements shall be presented at each monthly meeting.</p>
<p>6.3. An independent audit shall be conducted annually if the Chama's assets exceed KES 5,000,000.</p>

<h3>7. Lending</h3>
<p>7.1. Members may borrow from Chama funds at an interest rate of _____% per annum.</p>
<p>7.2. Maximum loan amount is _____% of the member's accumulated contributions.</p>
<p>7.3. Loans must be repaid within _____ months.</p>
<p>7.4. Collateral may be required as determined by the Executive Committee.</p>

<h3>8. Investments</h3>
<p>8.1. The Chama may invest in assets approved by majority vote at a general meeting.</p>
<p>8.2. Investment decisions exceeding KES _____ require a 75% vote.</p>

<h3>9. Dividends and Profit Sharing</h3>
<p>9.1. Dividends from Chama investments are distributed quarterly in proportion to each member's accumulated contribution balance.</p>
<p>9.2. A minimum of _____% of profits shall be retained as reserves before distribution.</p>

<h3>10. Penalties</h3>
<p>10.1. Late contribution: KES _____ per day.</p>
<p>10.2. Unapproved absence from meetings: KES _____ per absence.</p>
<p>10.3. Misuse of Chama funds: immediate expulsion and legal action.</p>

<h3>11. Exit and Withdrawal</h3>
<p>11.1. A member may exit by providing <strong>60 days' written notice</strong>.</p>
<p>11.2. Refunds are made within 30 days of exit, minus outstanding fines or loan balances.</p>
<p>11.3. The Chama may be dissolved by resolution of 75% of members, with assets distributed proportionally.</p>

<h3>12. Confidentiality</h3>
<p>Members shall keep confidential the financial affairs and personal information of other members.</p>

<h3>13. Governing Law and Dispute Resolution</h3>
<p>This Protocol is governed by the <strong>Laws of Kenya</strong>. Disputes shall first be resolved through the Chama's internal mediation committee. If unresolved within 14 days, disputes shall be referred to the <strong>NCIA</strong> for arbitration.</p>

<h3>14. Amendments</h3>
<p>This Protocol may be amended by a 75% vote of members at a general meeting, with 14 days' written notice of the proposed amendment.</p>

<h3>15. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>`,
        },
      },
      {
        id: "chama-syndicate",
        title: "Investment Syndicate",
        description: "Short-term agreements for buying real estate jointly.",
        icon: "🏢",
        data: {
          title: "Joint Investment Syndicate MOU",
          agreement_type: "Joint Venture",
          description:
            "This MOU establishes a Special Purpose Vehicle (SPV) among the undersigned for the purpose of acquiring, holding, or developing specific real estate assets, including equity splits, governance, and exit mechanisms.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "A member may exit with 90 days' written notice. Remaining members have the right of first refusal. The syndicate may be dissolved upon sale of the asset or by unanimous resolution.",
          dispute_resolution:
            "Disputes shall be resolved through arbitration under the Arbitration Act, 1995 (Kenya), with proceedings in Nairobi.",
          ip_terms:
            "No intellectual property is created. Each member retains ownership of pre-existing IP.",
          equity_split: "Equal among members",
          capital_contributions:
            "Each member contributes capital as specified in Annex A. Contributions are due within 14 days of signing.",
          governance_structure: "Managing Partner",
          profit_sharing:
            "Proceeds from the investment are distributed in proportion to equity contributions upon liquidation or refinancing.",
          decision_making: "Majority Vote",
          confidentiality: true,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            equity_split: true,
            capital_contributions: true,
            profit_sharing: true,
          },
          content_html: `<h2>Joint Investment Syndicate MOU</h2>
<p>This MOU records the parties' intention to form an SPV and the initial capital contributions, governance structure, and exit mechanics.</p>

<h3>1. Purpose</h3>
<p>To form and manage the SPV for the acquisition, management, and eventual disposal of the real estate asset described in Annex A (the "<strong>Property</strong>").</p>

<h3>2. SPV Structure</h3>
<p>2.1. The parties shall incorporate a limited liability company to hold the Property.</p>
<p>2.2. Each member's shareholding shall reflect their capital contribution as set out in Annex A.</p>

<h3>3. Capital Contributions</h3>
<p>3.1. Each member contributes capital as specified in Annex A.</p>
<p>3.2. Contributions are due within <strong>14 days</strong> of signing this MOU.</p>
<p>3.3. Additional contributions require unanimous consent.</p>

<h3>4. Governance</h3>
<p>4.1. A Managing Partner shall be appointed to oversee day-to-day management.</p>
<p>4.2. Material decisions (sale, refinancing, new debt >KES _____) require majority or unanimous approval as specified in Annex B.</p>

<h3>5. Investment Management</h3>
<p>5.1. The Managing Partner shall ensure the Property is maintained, insured, and generating income where applicable.</p>
<p>5.2. Financial reports shall be provided to all members quarterly.</p>

<h3>6. Exit Mechanics</h3>
<p>6.1. A member may exit with <strong>90 days' written notice</strong>.</p>
<p>6.2. Remaining members have the right of first refusal to acquire the exiting member's share at fair market value.</p>
<p>6.3. If remaining members decline, the exiting member may sell to a third party subject to member approval.</p>

<h3>7. Distribution</h3>
<p>Proceeds from rental income, refinancing, or sale are distributed in proportion to equity contributions, less any agreed reserves.</p>

<h3>8. Confidentiality</h3>
<p>Members shall keep confidential the terms of this MOU and the financial affairs of the syndicate.</p>

<h3>9. Governing Law and Dispute Resolution</h3>
<p>This MOU is governed by the <strong>Laws of Kenya</strong>. Disputes shall be resolved through arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>10. Termination</h3>
<p>The syndicate may be dissolved upon sale of the Property, by unanimous resolution, or by court order.</p>

<h3>11. Entire Agreement</h3>
<p>This MOU constitutes the entire understanding between the Parties.</p>

<h3>12. Amendments</h3>
<p>No modification shall be valid unless in writing and signed by all members.</p>

<h3>13. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>14. Notices</h3>
<p>All notices shall be in writing and sent to the addresses in the MOU header.</p>`,
        },
      },
      {
        id: "chama-loan",
        title: "Chama Loan Allocation",
        description: "Formal rules for applying group savings to member loans.",
        icon: "📈",
        data: {
          title: "Chama Loan Allocation Agreement",
          agreement_type: "Service Agreement",
          description:
            "This Agreement sets out the policies and repayment terms for loans issued from Chama savings to eligible members, including eligibility criteria, interest rates, penalties, and collateral requirements.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Outstanding loans survive termination of membership. The Chama may recall loans upon 30 days' notice in cases of default or dissolution.",
          dispute_resolution:
            "Disputes shall first be resolved through the Chama's internal mediation committee. If unresolved within 14 days, disputes proceed to arbitration.",
          renewal_terms:
            "Loan terms may be reviewed every 12 months by the Executive Committee. Borrowers are notified of any changes 30 days in advance.",
          payment_terms:
            "Monthly installments as per repayment schedule in Annex A",
          sla_metrics:
            "Loan applications shall be reviewed and decided within 14 days of submission. Disbursements within 3 days of approval.",
          confidentiality: true,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            renewal_terms: true,
          },
          content_html: `<h2>Chama Loan Allocation Agreement</h2>
<p>The Chama agrees to advance loans to members under the conditions described in this Agreement.</p>

<h3>1. Eligibility</h3>
<p>1.1. Members must be in good standing with at least _____ months of continuous contributions.</p>
<p>1.2. Members with outstanding loans may not apply for additional loans unless the existing loan is within _____% of the approved limit.</p>
<p>1.3. New members must wait _____ months before becoming eligible.</p>

<h3>2. Loan Terms</h3>
<p>2.1. Maximum loan amount: _____% of the member's accumulated contributions.</p>
<p>2.2. Interest rate: _____% per annum (reducing balance).</p>
<p>2.3. Maximum repayment period: _____ months.</p>
<p>2.4. Processing fee: _____% of the loan amount (one-time).</p>

<h3>3. Application and Approval</h3>
<p>3.1. Members shall submit loan applications in the prescribed form (Annex B).</p>
<p>3.2. The Executive Committee shall review and decide within <strong>14 days</strong>.</p>
<p>3.3. Approval requires a majority vote of the Executive Committee.</p>

<h3>4. Disbursement</h3>
<p>4.1. Approved loans are disbursed within <strong>3 business days</strong> of approval.</p>
<p>4.2. Disbursement is made via mobile money (M-Pesa) or bank transfer as specified by the borrower.</p>

<h3>5. Repayment</h3>
<p>5.1. Repayment shall be made in monthly installments as per the schedule in Annex A.</p>
<p>5.2. Early repayment is permitted without penalty.</p>
<p>5.3. Late payments attract a penalty of _____% per month on the overdue amount.</p>

<h3>6. Default</h3>
<p>6.1. A loan is in default if payment is overdue by more than 30 days.</p>
<p>6.2. Upon default, the Chama may:</p>
<ul>
  <li>Charge additional penalties;</li>
  <li>Deduct from the member's contribution balance;</li>
  <li>Recall the entire outstanding amount with 30 days' notice;</li>
  <li>Take legal action as a last resort.</li>
</ul>

<h3>7. Collateral</h3>
<p>7.1. Loans exceeding _____% of accumulated contributions require collateral as determined by the Executive Committee.</p>
<p>7.2. Acceptable collateral includes savings certificates, guarantor commitments, or registered charges on assets.</p>

<h3>8. Guarantors</h3>
<p>8.1. Each loan requires at least one guarantor who is a member in good standing.</p>
<p>8.2. Guarantors are jointly liable for repayment in the event of default.</p>

<h3>9. Confidentiality</h3>
<p>Loan details and member financial information are confidential and shall not be disclosed to non-members.</p>

<h3>10. Governing Law and Dispute Resolution</h3>
<p>This Agreement is governed by the <strong>Laws of Kenya</strong>. Disputes shall first be resolved through internal mediation, then arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>11. Amendments</h3>
<p>Loan terms may be amended by a majority vote of the Executive Committee, with 30 days' written notice to members.</p>

<h3>12. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>`,
        },
      },
      {
        id: "chama-asset",
        title: "Asset Purchase Agreement",
        description:
          "Purchase conditions for group-owned equipment or property.",
        icon: "🏠",
        data: {
          title: "Chama Asset Acquisition Agreement",
          agreement_type: "Supply Agreement",
          description:
            "This Agreement governs the purchase and shared ownership of assets acquired by the Chama for collective use, including financing, maintenance, usage rules, and disposal procedures.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Ownership of the asset remains with the Chama upon dissolution. Members may vote to sell and distribute proceeds, or transfer to a successor entity.",
          dispute_resolution:
            "Disputes shall be resolved through the Chama's internal mediation committee, then arbitration under the Arbitration Act, 1995 (Kenya).",
          ip_terms:
            "No intellectual property is involved. The asset is owned collectively by Chama members.",
          delivery_terms: "As agreed with the seller, documented in Annex A",
          quality_standards:
            "The asset must be inspected and approved by the Executive Committee before final payment.",
          payment_terms: "As per financing arrangement in Annex B",
          confidentiality: true,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
          },
          content_html: `<h2>Chama Asset Acquisition Agreement</h2>
<p>This Agreement defines the process, financing, and management of assets purchased by the Chama.</p>

<h3>1. Asset Details</h3>
<p>1.1. The asset to be acquired is described in <strong>Annex A</strong>, including specifications, condition, and agreed price.</p>
<p>1.2. The asset is held in trust for the Chama members and registered in the Chama's name where applicable.</p>

<h3>2. Financing</h3>
<p>2.1. The purchase price shall be funded through:</p>
<ul>
  <li>Chama savings;</li>
  <li>Member contributions (one-time or installments);</li>
  <li>External financing as approved by majority vote.</li>
</ul>
<p>2.2. The financing arrangement is detailed in <strong>Annex B</strong>.</p>

<h3>3. Ownership</h3>
<p>3.1. The asset is owned collectively by all contributing members in proportion to their contributions.</p>
<p>3.2. Non-contributing members have no ownership claim.</p>

<h3>4. Use and Maintenance</h3>
<p>4.1. The Chama shall establish usage schedules, maintenance responsibilities, and cost-sharing arrangements.</p>
<p>4.2. A usage log shall be maintained by the Secretary or designated custodian.</p>
<p>4.3. Maintenance costs are shared proportionally among users or borne collectively as decided by the Executive Committee.</p>

<h3>5. Insurance</h3>
<p>5.1. The asset shall be insured against theft, accidental damage, and third-party liability.</p>
<p>5.2. Insurance costs are shared proportionally among contributing members.</p>

<h3>6. Disposal</h3>
<p>6.1. The asset may be sold by majority vote of contributing members.</p>
<p>6.2. Proceeds are distributed in proportion to contributions, less any outstanding maintenance or insurance costs.</p>

<h3>7. Exit</h3>
<p>7.1. A member who contributed to the asset may request a buyout of their share at depreciated value.</p>
<p>7.2. The Chama has the right of first refusal.</p>

<h3>8. Governing Law and Dispute Resolution</h3>
<p>This Agreement is governed by the <strong>Laws of Kenya</strong>. Disputes shall be resolved through internal mediation, then arbitration.</p>

<h3>9. Amendments</h3>
<p>This Agreement may be amended by majority vote of contributing members.</p>

<h3>10. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>`,
        },
      },
    ],
  },

  // ============================================================================
  // SMEs & FREELANCERS
  // ============================================================================
  {
    id: "sme",
    title: "SMEs & Freelancers",
    description: "B2B partnerships, SLAs, and NDAs.",
    templates: [
      {
        id: "sme-sla",
        title: "Service Level Agreement",
        description:
          "Comprehensive scope-of-work with performance metrics and payment terms.",
        icon: "💼",
        data: {
          title: "Service Level Agreement (SLA)",
          agreement_type: "Service Agreement",
          description:
            "The Service Provider shall deliver the services outlined in Annex A to the Client, adhering to the specified quality standards and delivery timelines, in exchange for the agreed compensation.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Either party may terminate for material breach with 30 days' written notice. The Client may terminate for convenience with 60 days' notice. Outstanding payments survive termination.",
          dispute_resolution:
            "Disputes shall be resolved through mediation under the NCIA rules. If unresolved within 30 days, disputes proceed to arbitration under the Arbitration Act, 1995 (Kenya).",
          renewal_terms:
            "This SLA automatically renews for successive 1-year periods unless written notice of non-renewal is provided 30 days prior to expiration.",
          payment_terms: "Net 30 days from invoice date",
          sla_metrics:
            "Service availability: 99.5% uptime. Response time: within 4 hours for critical issues, 24 hours for non-critical. Resolution time: 48 hours for critical, 5 business days for non-critical.",
          ip_terms:
            "Work product created under this Agreement is owned by the Client upon full payment. The Service Provider retains ownership of pre-existing tools and methodologies.",
          confidentiality: true,
          confidentiality_duration: "2 years",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            renewal_terms: true,
            ip_terms: true,
          },
          content_html: `<h2>Service Level Agreement (SLA)</h2>
<p>This SLA governs the provision of services by the Service Provider to the Client as described in the MOU header.</p>

<h3>1. Scope of Services</h3>
<p>1.1. Services are defined in <strong>Annex A</strong> and may be amended by mutual written agreement.</p>
<p>1.2. The Service Provider shall perform services with reasonable skill and care, in accordance with industry standards.</p>

<h3>2. Service Levels</h3>
<p>2.1. <strong>Availability:</strong> 99.5% uptime, measured monthly.</p>
<p>2.2. <strong>Response Time:</strong> Within 4 hours for critical issues, 24 hours for non-critical.</p>
<p>2.3. <strong>Resolution Time:</strong> 48 hours for critical issues, 5 business days for non-critical.</p>
<p>2.4. <strong>Reporting:</strong> Monthly performance reports provided by the 5th of each month.</p>

<h3>3. Fees and Payment</h3>
<p>3.1. The Client shall pay fees as set out in <strong>Annex B</strong>.</p>
<p>3.2. Invoices are payable within <strong>30 days</strong> of invoice date.</p>
<p>3.3. Late payments attract interest at 2% per month above CBK base rate.</p>

<h3>4. Changes to Services</h4>
<p>4.1. Changes to scope require a written change order signed by both parties.</p>
<p>4.2. The Service Provider shall provide a cost and timeline estimate for proposed changes within 5 business days.</p>

<h3>5. Subcontracting</h3>
<p>The Service Provider may not subcontract services without prior written consent of the Client.</p>

<h3>6. Intellectual Property</h3>
<p>6.1. Work product created under this Agreement is owned by the Client upon full payment.</p>
<p>6.2. The Service Provider retains ownership of pre-existing tools, methodologies, and frameworks.</p>
<p>6.3. The Service Provider grants the Client a non-exclusive license to use any pre-existing IP incorporated into the deliverables.</p>

<h3>7. Confidentiality</h3>
<p>7.1. Both parties shall keep confidential all proprietary information for <strong>2 years</strong> following termination.</p>
<p>7.2. Confidential information may be disclosed as required by law or with written consent.</p>

<h3>8. Data Protection</h3>
<p>8.1. Both parties shall comply with the <strong>Data Protection Act, 2019 (Kenya)</strong>.</p>
<p>8.2. The Service Provider shall process personal data only as instructed by the Client and implement appropriate security measures.</p>

<h3>9. Indemnification</h3>
<p>Each party shall indemnify the other against claims arising from its own negligence, breach, or violation of applicable law.</p>

<h3>10. Limitation of Liability</h3>
<p>Neither party's aggregate liability shall exceed the total fees paid or payable under this SLA in the 12 months preceding the claim. Neither party shall be liable for indirect, consequential, or punitive damages.</p>

<h3>11. Force Majeure</h3>
<p>Neither party shall be liable for non-performance due to events beyond reasonable control, provided notice is given within 7 days.</p>

<h3>12. Governing Law and Dispute Resolution</h3>
<p>This SLA is governed by the <strong>Laws of Kenya</strong>. Disputes shall first be resolved through mediation under the NCIA rules. If unresolved within 30 days, disputes proceed to arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>13. Termination</h3>
<p>13.1. Either party may terminate for material breach with <strong>30 days' written notice</strong>.</p>
<p>13.2. The Client may terminate for convenience with <strong>60 days' written notice</strong>.</p>
<p>13.3. Outstanding payments and confidentiality obligations survive termination.</p>

<h3>14. Entire Agreement</h3>
<p>This SLA constitutes the entire understanding between the Parties.</p>

<h3>15. Amendments</h3>
<p>No modification shall be valid unless in writing and signed by both Parties.</p>

<h3>16. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>17. Notices</h3>
<p>All notices shall be in writing and sent to the addresses in the MOU header.</p>`,
        },
      },
      {
        id: "sme-nda",
        title: "Non-Disclosure Agreement",
        description:
          "Protect intellectual property and confidential information before deep partnerships.",
        icon: "🔒",
        data: {
          title: "Mutual Non-Disclosure Agreement (NDA)",
          agreement_type: "NDA",
          description:
            "The Parties agree to exchange Confidential Information for the purpose of exploring a potential business relationship. Neither Party shall disclose this information to unauthorized third parties, and both parties agree to protect the confidentiality of shared information.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "This Agreement terminates 2 years from the Effective Date or upon written notice by either party, whichever is earlier. Confidentiality obligations survive for 3 years after termination.",
          dispute_resolution:
            "Disputes shall be resolved through arbitration under the Arbitration Act, 1995 (Kenya), with proceedings in Nairobi.",
          ip_terms:
            "No intellectual property rights are granted or implied by the disclosure of Confidential Information under this Agreement. Each party retains ownership of pre-existing IP.",
          renewal_terms:
            "This Agreement may be extended by written agreement of both parties.",
          confidentiality: true,
          confidentiality_duration: "3 years",
          non_compete: false,
          non_solicitation: false,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            ip_terms: true,
          },
          content_html: `<h2>Mutual Non-Disclosure Agreement</h2>
<p>This NDA governs the disclosure of Confidential Information between the Parties for the Purpose described in the MOU header.</p>

<h3>1. Definitions</h3>
<ul>
  <li>"<strong>Confidential Information</strong>" means any information disclosed by one party to the other, whether oral, written, or electronic, that is designated as confidential or that reasonably should be understood to be confidential.</li>
  <li>"<strong>Permitted Recipients</strong>" means employees, contractors, and advisors who need to know the information and are bound by confidentiality obligations.</li>
</ul>

<h3>2. Scope of Disclosure</h3>
<p>2.1. Confidential Information includes trade secrets, business plans, financial data, customer lists, technical data, product designs, and marketing strategies.</p>
<p>2.2. Confidential Information does not include information that:</p>
<ul>
  <li>Is or becomes publicly available through no fault of the receiving party;</li>
  <li>Was known to the receiving party before disclosure;</li>
  <li>Is independently developed without use of the Confidential Information;</li>
  <li>Is received from a third party without restriction.</li>
</ul>

<h3>3. Obligations</h3>
<p>3.1. The Receiving Party shall not disclose Confidential Information to any third party except to Permitted Recipients.</p>
<p>3.2. The Receiving Party shall protect Confidential Information with at least the same degree of care used to protect its own confidential information, but no less than reasonable care.</p>
<p>3.3. The Receiving Party shall use Confidential Information solely for the Purpose.</p>

<h3>4. Required Disclosure</h3>
<p>If the Receiving Party is required by law, regulation, or court order to disclose Confidential Information, it shall:</p>
<ul>
  <li>Provide prompt written notice to the Disclosing Party;</li>
  <li>Cooperate with efforts to obtain protective treatment;</li>
  <li>Disclose only the minimum information required.</li>
</ul>

<h3>5. Return of Information</h3>
<p>Upon termination or written request, the Receiving Party shall promptly return or destroy all Confidential Information and certify such return or destruction in writing.</p>

<h3>6. Intellectual Property</h3>
<p>No intellectual property rights are granted or implied by the disclosure of Confidential Information under this Agreement. Each party retains ownership of pre-existing IP.</p>

<h3>7. Non-Solicitation</h3>
<p>During the term and for 12 months thereafter, neither party shall solicit or hire employees or contractors of the other party who were exposed to Confidential Information, without prior written consent.</p>

<h3>8. Remedies</h3>
<p>8.1. The parties acknowledge that breach of this Agreement may cause irreparable harm for which monetary damages may be inadequate.</p>
<p>8.2. The Disclosing Party may seek injunctive relief in addition to any other remedies available at law.</p>

<h3>9. Indemnification</h3>
<p>The Receiving Party shall indemnify the Disclosing Party against losses arising from unauthorized disclosure of Confidential Information.</p>

<h3>10. Governing Law and Dispute Resolution</h3>
<p>This Agreement is governed by the <strong>Laws of Kenya</strong>. Disputes shall be resolved through arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>11. Term and Termination</h3>
<p>11.1. This Agreement terminates <strong>2 years</strong> from the Effective Date or upon written notice, whichever is earlier.</p>
<p>11.2. Confidentiality obligations survive for <strong>3 years</strong> after termination.</p>

<h3>12. Entire Agreement</h3>
<p>This Agreement constitutes the entire understanding between the Parties regarding confidentiality.</p>

<h3>13. Amendments</h3>
<p>No modification shall be valid unless in writing and signed by both Parties.</p>

<h3>14. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>15. Notices</h3>
<p>All notices shall be in writing and sent to the addresses in the MOU header.</p>`,
        },
      },
      {
        id: "sme-consulting",
        title: "Consulting Services Agreement",
        description:
          "Independent adviser engagement with deliverables, fees, and IP ownership.",
        icon: "🧑‍💼",
        data: {
          title: "Consulting Services Agreement",
          agreement_type: "Service Agreement",
          description:
            "This Agreement governs the provision of consulting services by the Consultant to the Client, including scope of services, fees, deliverables, intellectual property, and confidentiality.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Either party may terminate for material breach with 14 days' written notice. The Client may terminate for convenience with 30 days' notice. Consultant is entitled to payment for work completed.",
          dispute_resolution:
            "Disputes shall be resolved through arbitration under the Arbitration Act, 1995 (Kenya), with proceedings in Nairobi.",
          ip_terms:
            "All work product created under this Agreement is owned by the Client upon full payment. The Consultant retains ownership of pre-existing methodologies and tools.",
          renewal_terms:
            "This Agreement may be extended by written agreement of both parties for additional periods.",
          payment_terms: "Net 30 days from invoice date",
          sla_metrics:
            "Consultant shall deliver milestones as per the project timeline in Annex A. Weekly progress reports required.",
          confidentiality: true,
          confidentiality_duration: "2 years",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            renewal_terms: true,
            ip_terms: true,
          },
          content_html: `<h2>Consulting Services Agreement</h2>
<p>The Consultant agrees to provide the Services described in Annex A to the Client for the agreed Fees.</p>

<h3>1. Scope of Services</h3>
<p>1.1. Services are defined in <strong>Annex A</strong> and may be amended by mutual written agreement.</p>
<p>1.2. The Consultant shall perform services with reasonable skill and care, in accordance with professional standards.</p>

<h3>2. Term</h3>
<p>This Agreement commences on the Effective Date and continues for the term specified in the MOU header, unless terminated earlier.</p>

<h3>3. Fees and Expenses</h3>
<p>3.1. The Client shall pay the Consultant according to the schedule in <strong>Annex B</strong>.</p>
<p>3.2. Invoices are payable within <strong>30 days</strong> of invoice date.</p>
<p>3.3. Reasonable travel and out-of-pocket expenses are reimbursable with prior approval and receipts.</p>
<p>3.4. Late payments attract interest at 2% per month above CBK base rate.</p>

<h3>4. Deliverables</h3>
<p>4.1. The Consultant shall deliver work product as specified in Annex A.</p>
<p>4.2. The Client shall review and accept or request revisions within 5 business days of delivery.</p>
<p>4.3. Revisions beyond the scope of Annex A may be subject to additional fees.</p>

<h3>5. Independent Contractor</h3>
<p>5.1. The Consultant is an independent contractor, not an employee of the Client.</p>
<p>5.2. The Consultant is responsible for their own taxes, insurance, and benefits.</p>
<p>5.3. The Consultant may engage other clients provided there is no conflict of interest.</p>

<h3>6. Intellectual Property</h3>
<p>6.1. All work product created under this Agreement is owned by the Client upon full payment.</p>
<p>6.2. The Consultant retains ownership of pre-existing methodologies, tools, and frameworks.</p>
<p>6.3. The Consultant grants the Client a non-exclusive license to use any pre-existing IP incorporated into deliverables.</p>

<h3>7. Confidentiality</h3>
<p>7.1. Both parties shall keep confidential all proprietary information for <strong>2 years</strong> following termination.</p>
<p>7.2. The Consultant shall not use Client data for any purpose other than performing the Services.</p>

<h3>8. Non-Solicitation</h3>
<p>During the term and for 12 months thereafter, the Consultant shall not solicit Client employees or customers for competing services.</p>

<h3>9. Data Protection</h3>
<p>Both parties shall comply with the <strong>Data Protection Act, 2019 (Kenya)</strong> regarding personal data processed under this Agreement.</p>

<h3>10. Indemnification</h3>
<p>Each party shall indemnify the other against claims arising from its own negligence, breach, or violation of applicable law.</p>

<h3>11. Limitation of Liability</h3>
<p>The Consultant's aggregate liability shall not exceed the total fees paid under this Agreement. Neither party shall be liable for indirect or consequential damages.</p>

<h3>12. Force Majeure</h3>
<p>Neither party shall be liable for non-performance due to events beyond reasonable control, provided notice is given within 7 days.</p>

<h3>13. Governing Law and Dispute Resolution</h3>
<p>This Agreement is governed by the <strong>Laws of Kenya</strong>. Disputes shall be resolved through arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>14. Termination</h3>
<p>14.1. Either party may terminate for material breach with <strong>14 days' written notice</strong>.</p>
<p>14.2. The Client may terminate for convenience with <strong>30 days' written notice</strong>.</p>
<p>14.3. Consultant is entitled to payment for work completed up to the termination date.</p>

<h3>15. Entire Agreement</h3>
<p>This Agreement constitutes the entire understanding between the Parties.</p>

<h3>16. Amendments</h3>
<p>No modification shall be valid unless in writing and signed by both Parties.</p>

<h3>17. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>18. Notices</h3>
<p>All notices shall be in writing and sent to the addresses in the MOU header.</p>`,
        },
      },
      {
        id: "sme-subscription",
        title: "Subscription Services Agreement",
        description:
          "Recurring software or managed services with uptime and support commitments.",
        icon: "📦",
        data: {
          title: "Subscription Services Agreement",
          agreement_type: "Service Agreement",
          description:
            "The Provider will make the Services available on a subscription basis, subject to uptime commitments, usage limits, support obligations, and renewal terms.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Either party may terminate for material breach with 30 days' written notice. The Subscriber may cancel at any time with 30 days' notice; no refund for partial months.",
          dispute_resolution:
            "Disputes shall be resolved through arbitration under the Arbitration Act, 1995 (Kenya).",
          ip_terms:
            "The Provider retains all intellectual property rights. The Subscriber receives a limited, non-exclusive license to use the Services during the subscription term.",
          renewal_terms:
            "The subscription renews automatically for successive periods unless either party gives 30 days' written notice before the renewal date.",
          payment_terms:
            "Monthly or annually in advance, as selected at signup",
          sla_metrics:
            "Uptime: 99.9% measured monthly. Support response: 4 hours for critical, 8 hours for high, 24 hours for medium/low. Scheduled maintenance: 72 hours' advance notice.",
          confidentiality: true,
          confidentiality_duration: "2 years",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            renewal_terms: true,
            ip_terms: true,
          },
          content_html: `<h2>Subscription Services Agreement</h2>
<p>This Agreement sets out the terms under which the Provider delivers subscription-based services to the Subscriber.</p>

<h3>1. Definitions</h3>
<ul>
  <li>"<strong>Services</strong>" means the software, platform, or managed services described in Annex A.</li>
  <li>"<strong>Subscription Term</strong>" means the initial period and any renewal periods.</li>
  <li>"<strong>Authorized Users</strong>" means the Subscriber's employees or agents authorized to access the Services.</li>
</ul>

<h3>2. Service Access</h3>
<p>2.1. The Subscriber will receive access to the Services as described in <strong>Annex A</strong>.</p>
<p>2.2. Access credentials are for Authorized Users only and may not be shared.</p>
<p>2.3. The Provider may suspend access for security reasons or material breach, with notice within 24 hours.</p>

<h3>3. Service Levels</h3>
<p>3.1. <strong>Uptime:</strong> 99.9% measured monthly.</p>
<p>3.2. <strong>Support Response Times:</strong></p>
<ul>
  <li>Critical (system down): 4 hours</li>
  <li>High (major feature impaired): 8 hours</li>
  <li>Medium/Low (minor issue): 24 hours</li>
</ul>
<p>3.3. <strong>Scheduled Maintenance:</strong> 72 hours' advance notice, performed during off-peak hours.</p>
<p>3.4. <strong>Service Credits:</strong> If uptime falls below 99.9%, the Subscriber receives a credit of 5% of the monthly fee for each 0.1% below the target, up to a maximum of 30%.</p>

<h3>4. Fees and Payment</h3>
<p>4.1. Subscription fees are as selected at signup, payable monthly or annually in advance.</p>
<p>4.2. Fees are exclusive of taxes, which are the Subscriber's responsibility.</p>
<p>4.3. Annual subscriptions may be upgraded but not downgraded mid-term.</p>

<h3>5. Usage Limits</h3>
<p>5.1. The Subscriber shall not exceed the usage limits in Annex A (users, storage, API calls, etc.).</p>
<p>5.2. Overage fees may apply as specified in Annex A.</p>

<h3>6. Data and Security</h3>
<p>6.1. The Provider shall implement industry-standard security measures to protect Subscriber data.</p>
<p>6.2. The Provider shall comply with the <strong>Data Protection Act, 2019 (Kenya)</strong>.</p>
<p>6.3. Upon termination, the Provider shall make data available for export for 30 days, then delete it.</p>

<h3>7. Intellectual Property</h3>
<p>7.1. The Provider retains all IP rights in the Services.</p>
<p>7.2. The Subscriber receives a limited, non-exclusive, non-transferable license to use the Services during the Subscription Term.</p>
<p>7.3. The Subscriber grants the Provider a license to use anonymized data for service improvement.</p>

<h3>8. Confidentiality</h3>
<p>Both parties shall keep confidential all proprietary information for <strong>2 years</strong> following termination.</p>

<h3>9. Warranties</h3>
<p>9.1. The Provider warrants the Services will perform substantially as described in Annex A.</p>
<p>9.2. The Subscriber warrants it has the authority to enter this Agreement and will use the Services in compliance with applicable law.</p>

<h3>10. Indemnification</h3>
<p>The Provider shall indemnify the Subscriber against third-party claims that the Services infringe intellectual property rights. The Subscriber shall indemnify the Provider against claims arising from the Subscriber's use of the Services.</p>

<h3>11. Limitation of Liability</h3>
<p>Neither party's aggregate liability shall exceed the fees paid in the 12 months preceding the claim. Neither party shall be liable for indirect, consequential, or punitive damages.</p>

<h3>12. Force Majeure</h3>
<p>Neither party shall be liable for non-performance due to events beyond reasonable control, provided notice is given within 7 days.</p>

<h3>13. Governing Law and Dispute Resolution</h3>
<p>This Agreement is governed by the <strong>Laws of Kenya</strong>. Disputes shall be resolved through arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>14. Term and Termination</h3>
<p>14.1. The initial Subscription Term is as selected at signup.</p>
<p>14.2. Either party may terminate for material breach with <strong>30 days' written notice</strong>.</p>
<p>14.3. The Subscriber may cancel at any time with 30 days' notice; no refund for partial months.</p>

<h3>15. Entire Agreement</h3>
<p>This Agreement constitutes the entire understanding between the Parties.</p>

<h3>16. Amendments</h3>
<p>No modification shall be valid unless in writing and signed by both Parties.</p>

<h3>17. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>18. Notices</h3>
<p>All notices shall be in writing and sent to the addresses in the MOU header.</p>`,
        },
      },
    ],
  },

  // ============================================================================
  // GOVERNMENT & PUBLIC
  // ============================================================================
  {
    id: "govt",
    title: "Government & Public",
    description: "PPPs and inter-agency frameworks.",
    templates: [
      {
        id: "gov-ppp",
        title: "Public-Private Partnership",
        description:
          "Standardized PPP framework for county development projects.",
        icon: "🏛️",
        data: {
          title: "Public-Private Partnership (PPP) Framework",
          agreement_type: "Partnership Agreement",
          description:
            "This Framework governs the partnership between the County Government and the Private Entity for the execution of the specified infrastructure or service delivery project, including performance milestones, financing, and risk allocation.",
          governing_law: "Public Private Partnerships Act, 2013 (Kenya)",
          termination_clause:
            "Either party may terminate for material breach with 90 days' written notice and opportunity to cure. The Government may terminate for public interest with 180 days' notice and fair compensation.",
          dispute_resolution:
            "Disputes shall be resolved through arbitration under the Arbitration Act, 1995 (Kenya), with proceedings in Nairobi. International arbitration may be invoked for disputes exceeding KES 500 million.",
          ip_terms:
            "IP developed during the project is owned as specified in the Project Agreement. Government retains access to project-related data for regulatory purposes.",
          renewal_terms:
            "This Framework may be renewed for additional project phases by mutual agreement, subject to procurement regulations.",
          profit_sharing:
            "Revenue sharing arrangements are specified in the Project Agreement Annex A, subject to the PPP Act and regulations.",
          decision_making: "Majority Vote",
          confidentiality: true,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            renewal_terms: true,
            ip_terms: true,
          },
          content_html: `<h2>Public-Private Partnership (PPP) Framework</h2>
<p>This Framework sets out roles, performance milestones, and financing arrangements for the Project between the County Government and the Private Entity.</p>

<h3>1. Definitions</h3>
<ul>
  <li>"<strong>PPP Act</strong>" means the Public Private Partnerships Act, 2013 (Kenya).</li>
  <li>"<strong>Project</strong>" means the infrastructure or service delivery project described in Annex A.</li>
  <li>"<strong>Project Agreement</strong>" means the detailed agreement to be executed for the specific Project.</li>
</ul>

<h3>2. Purpose and Scope</h3>
<p>To establish the framework for collaboration between the County Government and the Private Entity in the planning, financing, construction, operation, and maintenance of the Project.</p>

<h3>3. Roles and Responsibilities</h3>
<p>3.1. <strong>Government Party:</strong> Regulatory approvals, land access, permits, and public interest oversight.</p>
<p>3.2. <strong>Private Entity:</strong> Financing, design, construction, operation, and maintenance of the Project.</p>
<p>3.3. Detailed responsibilities are set out in the Project Agreement Annex A.</p>

<h3>4. Performance Standards</h3>
<p>4.1. The Private Entity shall meet the performance standards specified in Annex B.</p>
<p>4.2. Service level failures may result in financial penalties as specified in the Project Agreement.</p>
<p>4.3. The Government may conduct audits and inspections with reasonable notice.</p>

<h3>5. Financing</h3>
<p>5.1. The Private Entity is responsible for securing project financing.</p>
<p>5.2. The Government may provide viability gap funding, tax concessions, or guarantees as specified in the Project Agreement.</p>
<p>5.3. All financing arrangements must comply with the <strong>Public Finance Management Act, 2012</strong>.</p>

<h3>6. Revenue and Tariffs</h3>
<p>6.1. Revenue streams and tariff structures are specified in the Project Agreement.</p>
<p>6.2. Tariff adjustments require approval of the relevant regulatory authority.</p>
<p>6.3. Revenue sharing between parties is as specified in Annex A.</p>

<h3>7. Risk Allocation</h3>
<p>Risks are allocated between parties as specified in the Risk Matrix in Annex C, including construction risk, demand risk, currency risk, and regulatory risk.</p>

<h3>8. Intellectual Property</h3>
<p>8.1. IP developed during the project is owned as specified in the Project Agreement.</p>
<p>8.2. Government retains access to project-related data for regulatory and audit purposes.</p>

<h3>9. Confidentiality</h3>
<p>Both parties shall keep confidential commercially sensitive information, subject to the <strong>Access to Information Act, 2016</strong> and public disclosure requirements.</p>

<h3>10. Compliance</h3>
<p>10.1. The Project shall comply with the <strong>PPP Act, 2013</strong>, <strong>Environmental Management and Coordination Act, 1999</strong>, and all applicable regulations.</p>
<p>10.2. An Environmental and Social Impact Assessment (ESIA) may be required before project commencement.</p>

<h3>11. Governing Law and Dispute Resolution</h3>
<p>This Framework is governed by the <strong>PPP Act, 2013</strong> and the <strong>Laws of Kenya</strong>. Disputes shall be resolved through arbitration under the <strong>Arbitration Act, 1995</strong>. International arbitration may be invoked for disputes exceeding KES 500 million.</p>

<h3>12. Termination</h3>
<p>12.1. Either party may terminate for material breach with <strong>90 days' written notice</strong> and opportunity to cure.</p>
<p>12.2. The Government may terminate for public interest with <strong>180 days' notice</strong> and fair compensation as determined under the PPP Act.</p>

<h3>13. Entire Agreement</h3>
<p>This Framework constitutes the understanding between the Parties and is subject to the Project Agreement for specific projects.</p>

<h3>14. Amendments</h3>
<p>Amendments require written agreement and compliance with PPP Act procurement procedures.</p>

<h3>15. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>16. Notices</h3>
<p>All notices shall be in writing and sent to the addresses in the MOU header.</p>`,
        },
      },
      {
        id: "gov-interagency",
        title: "Inter-Agency Collaboration",
        description:
          "Defines roles for public sector partners on shared initiatives.",
        icon: "🤝",
        data: {
          title: "Inter-Agency Collaboration MOU",
          agreement_type: "Partnership Agreement",
          description:
            "This MOU sets out the shared objectives and delivery roles for Government agencies collaborating on a joint public sector program, including governance, reporting, and resource allocation.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Any party may withdraw with 60 days' written notice, subject to completion of in-flight commitments. The MOU may be terminated by unanimous resolution.",
          dispute_resolution:
            "Disputes shall be resolved through the Office of the Head of Public Service mediation process. If unresolved, disputes proceed to the Attorney General for advisory resolution.",
          profit_sharing:
            "N/A - Government agencies. No profit sharing applicable.",
          decision_making: "Majority Vote",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
          },
          content_html: `<h2>Inter-Agency Collaboration MOU</h2>
<p>This MOU identifies the responsibilities of each agency, coordination mechanisms, and reporting obligations for the Program described in the MOU header.</p>

<h3>1. Objectives</h3>
<p>The agencies agree to collaborate on the Program described in <strong>Annex A</strong>, sharing resources and expertise to achieve common objectives.</p>

<h3>2. Parties and Roles</h3>
<p>Each agency's roles and responsibilities are set out in <strong>Annex B</strong>.</p>

<h3>3. Governance</h3>
<p>3.1. Coordination shall be managed through a Steering Committee with representatives from each agency.</p>
<p>3.2. The Steering Committee shall meet monthly or as otherwise agreed.</p>
<p>3.3. Decisions are made by majority vote. Each agency has one vote.</p>

<h3>4. Resource Allocation</h3>
<p>4.1. Each agency contributes the resources specified in Annex B (staff, budget, equipment).</p>
<p>4.2. Additional resource requirements require unanimous Steering Committee approval.</p>
<p>4.3. Each agency bears its own operational costs unless otherwise agreed.</p>

<h3>5. Reporting</h3>
<p>5.1. The Lead Agency (as designated in Annex A) shall consolidate progress reports.</p>
<p>5.2. Quarterly progress reports shall be submitted to the Head of Public Service.</p>
<p>5.3. Financial reporting shall comply with the <strong>Public Finance Management Act, 2012</strong>.</p>

<h3>6. Data Sharing</h3>
<p>6.1. Agencies shall share data necessary for the Program, subject to the <strong>Data Protection Act, 2019</strong> and applicable sector regulations.</p>
<p>6.2. A Data Sharing Agreement shall be executed before any personal data is transferred.</p>

<h3>7. Confidentiality</h3>
<p>Agencies shall keep confidential sensitive operational information, subject to the <strong>Official Secrets Act (Cap 187)</strong> and the <strong>Access to Information Act, 2016</strong>.</p>

<h3>8. Intellectual Property</h3>
<p>IP created during the Program is jointly owned by participating agencies unless otherwise agreed.</p>

<h3>9. Compliance</h3>
<p>Each agency shall ensure compliance with its enabling legislation, the <strong>Anti-Corruption and Economic Crimes Act, 2003</strong>, and all applicable regulations.</p>

<h3>10. Governing Law</h3>
<p>This MOU is governed by the <strong>Laws of Kenya</strong>. Disputes shall be resolved through the Office of the Head of Public Service, then the Attorney General.</p>

<h3>11. Termination</h3>
<p>11.1. Any party may withdraw with <strong>60 days' written notice</strong>, subject to completion of in-flight commitments.</p>
<p>11.2. The MOU may be terminated by unanimous resolution of all agencies.</p>

<h3>12. Entire Agreement</h3>
<p>This MOU constitutes the understanding between the agencies regarding the Program.</p>

<h3>13. Amendments</h3>
<p>Amendments require written agreement of all participating agencies.</p>

<h3>14. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>15. Notices</h3>
<p>All notices shall be in writing through official channels.</p>`,
        },
      },
      {
        id: "gov-service",
        title: "Public Service Delivery Agreement",
        description: "For outsourced service delivery or joint operations.",
        icon: "🛠️",
        data: {
          title: "Public Service Delivery Agreement",
          agreement_type: "Service Agreement",
          description:
            "This Agreement governs the provision of services by a third party on behalf of a public institution, including performance metrics, accountability, monitoring, and reporting requirements.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Either party may terminate for material breach with 60 days' written notice. The Public Entity may terminate for convenience with 90 days' notice.",
          dispute_resolution:
            "Disputes shall be resolved through arbitration under the Arbitration Act, 1995 (Kenya). Government parties may also utilize the Public Procurement Regulatory Authority dispute resolution mechanism.",
          renewal_terms:
            "The Agreement may be renewed by mutual consent upon review of service performance and compliance, subject to procurement regulations.",
          payment_terms:
            "Monthly in arrears, subject to performance certification",
          sla_metrics:
            "Service availability: 95% minimum. Customer satisfaction: 80% positive rating. Response time: 24 hours. Resolution time: 5 business days. Monthly reporting required.",
          confidentiality: true,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            renewal_terms: true,
          },
          content_html: `<h2>Public Service Delivery Agreement</h2>
<p>This Agreement defines services, performance standards, and reporting requirements for the Provider and the Public Entity.</p>

<h3>1. Definitions</h3>
<ul>
  <li>"<strong>Public Entity</strong>" means the government institution receiving services.</li>
  <li>"<strong>Provider</strong>" means the third party delivering services.</li>
  <li>"<strong>Services</strong>" means the services described in Annex A.</li>
</ul>

<h3>2. Scope of Services</h3>
<p>Services are described in <strong>Annex A</strong> and must meet the standards in <strong>Annex B</strong>.</p>

<h3>3. Performance Standards</h3>
<p>3.1. Service availability: minimum 95%.</p>
<p>3.2. Customer satisfaction: minimum 80% positive rating.</p>
<p>3.3. Response time: within 24 hours of service request.</p>
<p>3.4. Resolution time: 5 business days for standard issues.</p>
<p>3.5. Monthly performance reports shall be submitted by the 5th of each month.</p>

<h3>4. Monitoring</h3>
<p>4.1. Service delivery will be monitored by the Public Entity according to the metrics in <strong>Annex C</strong>.</p>
<p>4.2. The Public Entity may conduct inspections and audits with 7 days' notice.</p>
<p>4.3. Performance reviews shall be conducted quarterly.</p>

<h3>5. Fees and Payment</h3>
<p>5.1. Fees are as specified in Annex D.</p>
<p>5.2. Payment is monthly in arrears, subject to performance certification by the Public Entity.</p>
<p>5.3. Penalties for non-performance may be deducted as specified in the performance schedule.</p>

<h3>6. Staffing</h3>
<p>6.1. The Provider shall ensure all staff have appropriate qualifications and security clearances.</p>
<p>6.2. Key personnel changes require prior written approval of the Public Entity.</p>

<h3>7. Compliance</h3>
<p>7.1. The Provider shall comply with the <strong>Public Procurement and Asset Disposal Act, 2015</strong> and applicable regulations.</p>
<p>7.2. The Provider shall comply with labour laws, including the <strong>Employment Act, 2007</strong>.</p>
<p>7.3. The Provider shall maintain all required licenses and permits.</p>

<h3>8. Confidentiality</h3>
<p>8.1. Both parties shall keep confidential sensitive information, subject to the <strong>Access to Information Act, 2016</strong>.</p>
<p>8.2. Government data shall be handled in accordance with the <strong>Data Protection Act, 2019</strong>.</p>

<h3>9. Intellectual Property</h3>
<p>Work product created under this Agreement is owned by the Public Entity upon full payment.</p>

<h3>10. Indemnification</h3>
<p>Each party shall indemnify the other against claims arising from its own negligence, breach, or violation of applicable law.</p>

<h3>11. Force Majeure</h3>
<p>Neither party shall be liable for non-performance due to events beyond reasonable control, provided notice is given within 7 days.</p>

<h3>12. Governing Law and Dispute Resolution</h3>
<p>This Agreement is governed by the <strong>Laws of Kenya</strong>. Disputes shall be resolved through the <strong>PPRA</strong> dispute resolution mechanism or arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>13. Termination</h3>
<p>13.1. Either party may terminate for material breach with <strong>60 days' written notice</strong>.</p>
<p>13.2. The Public Entity may terminate for convenience with <strong>90 days' written notice</strong>.</p>

<h3>14. Entire Agreement</h3>
<p>This Agreement constitutes the understanding between the Parties.</p>

<h3>15. Amendments</h3>
<p>No modification shall be valid unless in writing and signed by both Parties, subject to procurement regulations.</p>

<h3>16. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>17. Notices</h3>
<p>All notices shall be in writing through official channels.</p>`,
        },
      },
      {
        id: "gov-grant",
        title: "Grant Management Protocol",
        description:
          "Oversees disbursement and accountability for public grants.",
        icon: "📊",
        data: {
          title: "Public Grant Management Protocol",
          agreement_type: "Service Agreement",
          description:
            "This Protocol defines grant administration, disbursement oversight, and performance reporting for public funds awarded to implementing partners, including compliance, audit, and accountability requirements.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "The Grantor may terminate for misuse of funds or non-compliance with 30 days' written notice. The Grantee may withdraw with 60 days' notice, returning unspent funds.",
          dispute_resolution:
            "Disputes shall be resolved through the Grantor's internal appeals process, then arbitration under the Arbitration Act, 1995 (Kenya).",
          renewal_terms:
            "Grant periods may be extended upon satisfactory progress reports and continued funding availability.",
          payment_terms: "Milestone-based disbursement as per Annex A",
          sla_metrics:
            "Financial reports: quarterly. Progress reports: monthly. Audit: annual. Disbursement processing: 14 days from approved milestone.",
          confidentiality: true,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            renewal_terms: true,
          },
          content_html: `<h2>Public Grant Management Protocol</h2>
<p>This Protocol establishes responsibilities for managing grant funds, reporting outcomes, and ensuring compliance with donor or public sector requirements.</p>

<h3>1. Definitions</h3>
<ul>
  <li>"<strong>Grantor</strong>" means the entity providing grant funding.</li>
  <li>"<strong>Grantee</strong>" means the implementing partner receiving grant funds.</li>
  <li>"<strong>Grant Period</strong>" means the duration specified in the MOU header.</li>
</ul>

<h3>2. Grant Purpose</h3>
<p>The grant shall be used solely for the Project described in <strong>Annex A</strong>. Any reallocation exceeding 10% of the total grant requires prior written approval.</p>

<h3>3. Disbursement</h3>
<p>3.1. Funds are disbursed upon achievement of milestones specified in Annex A.</p>
<p>3.2. The Grantee shall submit milestone reports with supporting documentation.</p>
<p>3.3. Disbursement processing time: <strong>14 business days</strong> from approved milestone.</p>
<p>3.4. Advance payments may be made for operational costs up to 20% of the grant, subject to acquittance.</p>

<h3>4. Financial Management</h3>
<p>4.1. The Grantee shall maintain separate bank accounts for grant funds.</p>
<p>4.2. Financial records shall be maintained for 7 years after the grant period.</p>
<p>4.3. Expenditures must be supported by original documentation (invoices, receipts, contracts).</p>
<p>4.4. Foreign exchange gains or losses are borne by the Grantee unless otherwise agreed.</p>

<h3>5. Reporting</h3>
<p>5.1. <strong>Financial Reports:</strong> Quarterly, submitted within 30 days of quarter end.</p>
<p>5.2. <strong>Progress Reports:</strong> Monthly, submitted within 15 days of month end.</p>
<p>5.3. <strong>Final Report:</strong> Within 60 days of grant period end.</p>
<p>5.4. Reports shall use the templates provided in Annex B.</p>

<h3>6. Audit</h3>
<p>6.1. The Grantee shall undergo an annual independent audit.</p>
<p>6.2. The Grantor may commission a special audit at any time with 14 days' notice.</p>
<p>6.3. Audit reports shall be submitted within 90 days of the financial year end.</p>

<h3>7. Procurement</h3>
<p>7.1. Procurement shall comply with the <strong>Public Procurement and Asset Disposal Act, 2015</strong> and associated regulations.</p>
<p>7.2. Competitive bidding is required for purchases exceeding KES 500,000.</p>
<p>7.3. Conflict of interest declarations are required for all procurement decisions.</p>

<h3>8. Compliance</h3>
<p>8.1. The Grantee shall comply with the <strong>Public Finance Management Act, 2012</strong>, <strong>Anti-Corruption and Economic Crimes Act, 2003</strong>, and all applicable regulations.</p>
<p>8.2. Grant funds shall not be used for political activities, terrorism, or money laundering.</p>
<p>8.3. The Grantee shall implement safeguards against fraud, waste, and abuse.</p>

<h3>9. Accountability</h3>
<p>9.1. The Grantee is accountable for all funds received and their proper use.</p>
<p>9.2. Misuse of funds may result in termination, refund, and referral to the Ethics and Anti-Corruption Commission (EACC).</p>

<h3>10. Intellectual Property</h3>
<p>IP created using grant funds is jointly owned by the Grantor and Grantee, unless otherwise agreed.</p>

<h3>11. Confidentiality</h3>
<p>Both parties shall keep confidential the terms of this Protocol and sensitive project information, subject to public disclosure requirements.</p>

<h3>12. Force Majeure</h3>
<p>Neither party shall be liable for non-performance due to events beyond reasonable control, provided notice is given within 7 days.</p>

<h3>13. Governing Law and Dispute Resolution</h3>
<p>This Protocol is governed by the <strong>Laws of Kenya</strong>. Disputes shall be resolved through the Grantor's appeals process, then arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>14. Termination</h3>
<p>14.1. The Grantor may terminate for misuse of funds or non-compliance with <strong>30 days' written notice</strong>.</p>
<p>14.2. The Grantee may withdraw with <strong>60 days' written notice</strong>, returning unspent funds within 30 days.</p>

<h3>15. Entire Agreement</h3>
<p>This Protocol constitutes the understanding between the Parties.</p>

<h3>16. Amendments</h3>
<p>No modification shall be valid unless in writing and signed by both Parties.</p>

<h3>17. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>18. Notices</h3>
<p>All notices shall be in writing through official channels.</p>`,
        },
      },
    ],
  },

  // ============================================================================
  // EDUCATION & TRAINING
  // ============================================================================
  {
    id: "education",
    title: "Education & Training",
    description:
      "School partnerships, curriculum development, and training collaborations.",
    templates: [
      {
        id: "edu-partnership",
        title: "School Partnership MOU",
        description:
          "Formal collaboration between schools and training partners.",
        icon: "🏫",
        data: {
          title: "School Partnership Memorandum of Understanding",
          agreement_type: "Partnership Agreement",
          description:
            "This MOU sets out the strategic collaboration between the School and the Partner to deliver co-curricular programs, student mentoring, and shared facilities, including resource allocation, governance, and evaluation.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Either party may terminate with 60 days' written notice. In-progress programs shall be completed unless termination is for cause.",
          dispute_resolution:
            "Disputes shall be resolved through the County Director of Education mediation. If unresolved within 30 days, disputes proceed to arbitration.",
          ip_terms:
            "Curriculum materials and educational content developed jointly are co-owned. Each party may use them for non-commercial educational purposes.",
          renewal_terms:
            "The partnership may be renewed annually by written agreement based on a joint review of program outcomes.",
          confidentiality: true,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            renewal_terms: true,
            ip_terms: true,
          },
          content_html: `<h2>School Partnership Memorandum of Understanding</h2>
<p>This MOU establishes cooperation between the School and the Partner for the delivery of educational support services and enrichment activities.</p>

<h3>1. Purpose</h3>
<p>To support student learning, teacher development, and school improvement through shared resources and program delivery.</p>

<h3>2. Parties and Responsibilities</h3>
<p>2.1. <strong>The School</strong> will provide access to learners, facilities, administrative coordination, and teacher participation.</p>
<p>2.2. <strong>The Partner</strong> will provide trainers, materials, program content, and logistical support.</p>

<h3>3. Programs</h3>
<p>3.1. Programs to be delivered are described in <strong>Annex A</strong>, including co-curricular activities, mentoring, and enrichment programs.</p>
<p>3.2. Program schedules shall be agreed at the start of each term.</p>
<p>3.3. The Partner shall provide qualified trainers with relevant credentials.</p>

<h3>4. Governance</h3>
<p>4.1. A Joint Steering Committee with equal representation shall oversee the partnership.</p>
<p>4.2. The Steering Committee shall meet once per term.</p>
<p>4.3. Decisions are made by consensus; unresolved issues are escalated to the School Principal and Partner Director.</p>

<h3>5. Resources</h3>
<p>5.1. Each party contributes the resources specified in Annex B.</p>
<p>5.2. The School shall provide facilities free of charge during school hours.</p>
<p>5.3. The Partner shall bear the cost of training materials and trainer expenses.</p>

<h3>6. Student Safety</h3>
<p>6.1. The Partner shall comply with the <strong>Children Act, 2001</strong> and all child safeguarding requirements.</p>
<p>6.2. The Partner shall provide police clearance certificates for all trainers interacting with students.</p>
<p>6.3. The School shall maintain appropriate supervision ratios during programs.</p>

<h3>7. Intellectual Property</h3>
<p>7.1. Curriculum materials and educational content developed jointly are co-owned.</p>
<p>7.2. Each party may use the materials for non-commercial educational purposes.</p>
<p>7.3. Commercial use requires written consent of both parties.</p>

<h3>8. Confidentiality</h3>
<p>Both parties shall keep confidential student data and proprietary program information, in compliance with the <strong>Data Protection Act, 2019</strong>.</p>

<h3>9. Reporting</h3>
<p>9.1. The Partner shall provide program reports at the end of each term.</p>
<p>9.2. The School shall provide feedback on program effectiveness and student outcomes.</p>
<p>9.3. A joint evaluation shall be conducted annually.</p>

<h3>10. Compliance</h3>
<p>The partnership shall comply with the <strong>Basic Education Act, 2013</strong>, <strong>Kenya Institute of Curriculum Development (KICD)</strong> guidelines, and all applicable regulations.</p>

<h3>11. Force Majeure</h3>
<p>Neither party shall be liable for non-performance due to events beyond reasonable control, including school closures, government directives, or pandemic.</p>

<h3>12. Governing Law and Dispute Resolution</h3>
<p>This MOU is governed by the <strong>Laws of Kenya</strong>. Disputes shall first be resolved through the County Director of Education, then arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>13. Termination</h3>
<p>13.1. Either party may terminate with <strong>60 days' written notice</strong>.</p>
<p>13.2. In-progress programs shall be completed unless termination is for cause.</p>

<h3>14. Entire Agreement</h3>
<p>This MOU constitutes the understanding between the Parties.</p>

<h3>15. Amendments</h3>
<p>No modification shall be valid unless in writing and signed by both Parties.</p>

<h3>16. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>17. Notices</h3>
<p>All notices shall be in writing and sent to the addresses in the MOU header.</p>`,
        },
      },
      {
        id: "edu-training",
        title: "Teacher Training Collaboration",
        description:
          "Define delivery, attendance, certification, and quality obligations.",
        icon: "🎓",
        data: {
          title: "Teacher Training Collaboration Agreement",
          agreement_type: "Service Agreement",
          description:
            "This Agreement defines the roles of the training provider and the educational institution in delivering professional development for teachers, including curriculum, assessment, certification, and quality assurance.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Either party may terminate for material breach with 30 days' written notice. The Institution may terminate for convenience with 60 days' notice.",
          dispute_resolution:
            "Disputes shall be resolved through the Teachers Service Commission (TSC) mediation process. If unresolved, disputes proceed to arbitration.",
          ip_terms:
            "Training materials developed by the Provider remain the Provider's IP. The Institution receives a non-exclusive license for internal use.",
          renewal_terms:
            "This Agreement may be extended for additional cohorts upon mutual written consent.",
          payment_terms:
            "Milestone-based: 50% upon signing, 50% upon completion",
          sla_metrics:
            "Training sessions delivered: 100% of scheduled sessions. Attendance: 90% minimum. Assessment pass rate: 80% minimum. Certification processing: 14 days after completion.",
          confidentiality: true,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            renewal_terms: true,
            ip_terms: true,
          },
          content_html: `<h2>Teacher Training Collaboration Agreement</h2>
<p>The Parties agree to collaborate on delivering a teacher training program designed to improve instructional quality and curriculum delivery.</p>

<h3>1. Purpose</h3>
<p>To enhance teacher competencies in pedagogy, subject content, assessment, and educational technology through structured professional development.</p>

<h3>2. Training Program</h3>
<p>2.1. The program scope, schedule, and participant criteria are set out in <strong>Annex A</strong>.</p>
<p>2.2. Training shall be delivered by qualified facilitators with relevant credentials and experience.</p>
<p>2.3. Training methods shall include workshops, peer learning, classroom practice, and digital modules.</p>

<h3>3. Roles and Responsibilities</h3>
<p>3.1. <strong>Provider:</strong> Develop training content, deliver sessions, provide materials, and assess participants.</p>
<p>3.2. <strong>Institution:</strong> Identify participants, provide venue and facilities, ensure attendance, and facilitate practice sessions.</p>

<h3>4. Assessment and Certification</h3>
<p>4.1. Participants who meet the attendance and assessment requirements will receive a certificate as defined in <strong>Annex B</strong>.</p>
<p>4.2. Assessment criteria: 90% attendance minimum and 80% pass rate on assessments.</p>
<p>4.3. Certificates shall be processed within <strong>14 business days</strong> of program completion.</p>
<p>4.4. The Provider shall issue certificates recognized by the <strong>Teachers Service Commission (TSC)</strong> where applicable.</p>

<h3>5. Quality Assurance</h3>
<p>5.1. Participant feedback shall be collected after each training session.</p>
<p>5.2. The Provider shall address feedback and improve program delivery.</p>
<p>5.3. A joint quality review shall be conducted after each cohort.</p>

<h3>6. Fees and Payment</h3>
<p>6.1. Training fees are as specified in Annex C.</p>
<p>6.2. Payment schedule: 50% upon signing, 50% upon satisfactory completion.</p>
<p>6.3. Travel and accommodation costs are borne by the sending party unless otherwise agreed.</p>

<h3>7. Intellectual Property</h3>
<p>7.1. Training materials developed by the Provider remain the Provider's IP.</p>
<p>7.2. The Institution receives a non-exclusive, perpetual license to use materials for internal training.</p>
<p>7.3. Materials may not be shared with third parties without written consent.</p>

<h3>8. Data Protection</h3>
<p>8.1. Both parties shall comply with the <strong>Data Protection Act, 2019</strong>.</p>
<p>8.2. Participant data shall be used solely for training and certification purposes.</p>

<h3>9. Confidentiality</h3>
<p>Both parties shall keep confidential proprietary training content and participant information.</p>

<h3>10. Force Majeure</h3>
<p>Neither party shall be liable for non-performance due to events beyond reasonable control, including school closures or government directives.</p>

<h3>11. Governing Law and Dispute Resolution</h3>
<p>This Agreement is governed by the <strong>Laws of Kenya</strong>. Disputes shall first be resolved through TSC mediation, then arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>12. Termination</h3>
<p>12.1. Either party may terminate for material breach with <strong>30 days' written notice</strong>.</p>
<p>12.2. The Institution may terminate for convenience with <strong>60 days' written notice</strong>.</p>

<h3>13. Entire Agreement</h3>
<p>This Agreement constitutes the understanding between the Parties.</p>

<h3>14. Amendments</h3>
<p>No modification shall be valid unless in writing and signed by both Parties.</p>

<h3>15. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>16. Notices</h3>
<p>All notices shall be in writing and sent to the addresses in the MOU header.</p>`,
        },
      },
      {
        id: "edu-edtech",
        title: "EdTech Deployment Agreement",
        description: "Implementation terms for digital learning platforms.",
        icon: "💻",
        data: {
          title: "Educational Technology Deployment Agreement",
          agreement_type: "Service Agreement",
          description:
            "This Agreement governs the provision, support, and use of an EdTech platform by the Institution and the Vendor, including deployment, training, data governance, uptime commitments, and support obligations.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Either party may terminate for material breach with 30 days' written notice. The Institution may terminate for convenience with 90 days' notice.",
          dispute_resolution:
            "Disputes shall be resolved through arbitration under the Arbitration Act, 1995 (Kenya).",
          ip_terms:
            "The Vendor retains all IP rights. The Institution receives a non-exclusive license to use the platform during the agreement term.",
          renewal_terms:
            "The agreement renews annually unless either party provides 60 days' written notice of non-renewal.",
          payment_terms: "Annual in advance, or monthly as agreed",
          sla_metrics:
            "Platform uptime: 99.5%. Support response: 4 hours for critical, 24 hours for non-critical. Training: within 30 days of deployment. Data backup: daily.",
          confidentiality: true,
          confidentiality_duration: "3 years",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            renewal_terms: true,
            ip_terms: true,
          },
          content_html: `<h2>Educational Technology Deployment Agreement</h2>
<p>This Agreement defines the deployment of digital learning tools, support obligations, and data governance requirements.</p>

<h3>1. Definitions</h3>
<ul>
  <li>"<strong>Platform</strong>" means the EdTech software or service described in Annex A.</li>
  <li>"<strong>Users</strong>" means students, teachers, and administrators authorized to access the Platform.</li>
  <li>"<strong>Deployment Period</strong>" means the implementation phase specified in Annex B.</li>
</ul>

<h3>2. Deployment</h3>
<p>2.1. The Vendor will install, configure, and provide access to the Platform as described in <strong>Annex A</strong>.</p>
<p>2.2. The Vendor shall complete deployment within the Deployment Period specified in Annex B.</p>
<p>2.3. The Institution shall provide necessary infrastructure (internet, devices, network) as specified in Annex C.</p>

<h3>3. Training</h3>
<p>3.1. The Vendor shall provide training for teachers and administrators within <strong>30 days</strong> of deployment.</p>
<p>3.2. Training materials shall be provided in both digital and print formats.</p>
<p>3.3. Ongoing support training shall be available upon request.</p>

<h3>4. Service Levels</h3>
<p>4.1. <strong>Uptime:</strong> 99.5% measured monthly.</p>
<p>4.2. <strong>Support Response:</strong> 4 hours for critical issues, 24 hours for non-critical.</p>
<p>4.3. <strong>Data Backup:</strong> Daily automated backups with 30-day retention.</p>
<p>4.4. <strong>Updates:</strong> Regular platform updates provided at no additional cost.</p>

<h3>5. Data Governance</h3>
<p>5.1. The Vendor shall comply with the <strong>Data Protection Act, 2019 (Kenya)</strong>.</p>
<p>5.2. Student and teacher data is owned by the Institution.</p>
<p>5.3. The Vendor shall not share or sell user data to third parties.</p>
<p>5.4. Data shall be stored in Kenya or a jurisdiction with adequate data protection, with the Institution's written consent.</p>
<p>5.5. Upon termination, the Vendor shall export all data within 30 days and delete copies within 60 days.</p>

<h3>6. Fees and Payment</h3>
<p>6.1. Fees are as specified in Annex D.</p>
<p>6.2. Payment is annual in advance, or monthly as agreed.</p>
<p>6.3. Implementation and training costs are included in the fees unless otherwise specified.</p>

<h3>7. Intellectual Property</h3>
<p>7.1. The Vendor retains all IP rights in the Platform.</p>
<p>7.2. The Institution receives a non-exclusive, non-transferable license to use the Platform during the agreement term.</p>
<p>7.3. Content created by teachers and students on the Platform remains their property.</p>

<h3>8. Confidentiality</h3>
<p>Both parties shall keep confidential proprietary information for <strong>3 years</strong> following termination.</p>

<h3>9. Warranty</h3>
<p>9.1. The Vendor warrants the Platform will perform substantially as described in Annex A.</p>
<p>9.2. The Vendor shall remediate material defects within 30 days of notification.</p>

<h3>10. Indemnification</h3>
<p>The Vendor shall indemnify the Institution against third-party IP infringement claims. The Institution shall indemnify the Vendor against claims arising from misuse of the Platform.</p>

<h3>11. Limitation of Liability</h3>
<p>The Vendor's aggregate liability shall not exceed the fees paid in the 12 months preceding the claim.</p>

<h3>12. Force Majeure</h3>
<p>Neither party shall be liable for non-performance due to events beyond reasonable control.</p>

<h3>13. Governing Law and Dispute Resolution</h3>
<p>This Agreement is governed by the <strong>Laws of Kenya</strong>. Disputes shall be resolved through arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>14. Termination</h3>
<p>14.1. Either party may terminate for material breach with <strong>30 days' written notice</strong>.</p>
<p>14.2. The Institution may terminate for convenience with <strong>90 days' written notice</strong>.</p>

<h3>15. Entire Agreement</h3>
<p>This Agreement constitutes the understanding between the Parties.</p>

<h3>16. Amendments</h3>
<p>No modification shall be valid unless in writing and signed by both Parties.</p>

<h3>17. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>18. Notices</h3>
<p>All notices shall be in writing and sent to the addresses in the MOU header.</p>`,
        },
      },
      {
        id: "edu-research",
        title: "Research Collaboration MOU",
        description:
          "Cooperative research, data sharing, and intellectual property.",
        icon: "🔬",
        data: {
          title: "Research Collaboration Memorandum of Understanding",
          agreement_type: "Joint Venture",
          description:
            "This MOU sets out the joint research objectives, data sharing protocols, publication rights, and intellectual property arrangements for collaborating institutions.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Either party may terminate with 90 days' written notice. In-progress research shall be completed or winding down arrangements agreed.",
          dispute_resolution:
            "Disputes shall be resolved through the National Commission for Science, Technology, and Innovation (NACOSTI) mediation. If unresolved, disputes proceed to arbitration.",
          ip_terms:
            "Intellectual property rights shall be owned as agreed in Annex C and may be licensed between the Parties for non-exclusive use. Publication rights require mutual agreement.",
          renewal_terms:
            "This MOU may be renewed for additional research phases by mutual agreement.",
          equity_split: "As per research contributions",
          capital_contributions:
            "Each party contributes funding, facilities, personnel, or equipment as specified in Annex A.",
          governance_structure: "Equal Management Committee",
          profit_sharing:
            "Any commercialization proceeds are shared as specified in Annex C.",
          decision_making: "Majority Vote",
          confidentiality: true,
          confidentiality_duration: "5 years",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            renewal_terms: true,
            ip_terms: true,
          },
          content_html:
            `<h2>Research Collaboration Memorandum of Understanding</h2>
<p>This MOU defines how the Parties will work together on research, share resources, and protect intellectual property.</p>

<h3>1. Objectives</h3>
<p>The Parties will pursue the research described in <strong>Annex A</strong> and contribute expertise as outlined in <strong>Annex B</strong>.</p>

<h3>2. Research Scope</h3>
<p>2.1. The research objectives, methodology, and milestones are set out in Annex A.</p>
<p>2.2. Changes to the research scope require written agreement of both parties.</p>
<p>2.3. Each party shall assign qualified researchers as specified in Annex B.</p>

<h3>3. Contributions</h3>
<p>3.1. Each party contributes funding, facilities, personnel, or equipment as specified in Annex A.</p>
<p>3.2. Additional contributions require mutual written agreement.</p>
<p>3.3. In-kind contributions shall be valued at fair market value.</p>

<h3>4. Governance</h3>
<p>4.1. A Joint Research Steering Committee with equal representation shall oversee the collaboration.</p>
<p>4.2. The Steering Committee shall meet quarterly or as otherwise agreed.</p>
<p>4.3. Research decisions are made by majority vote; IP and publication decisions require consensus.</p>

<h3>5. Data Sharing</h3>
<p>5.1. Research data shall be shared between parties as needed for the research.</p>
<p>5.2. A Data Management Plan shall be agreed within 30 days of signing (Annex D).</p>
<p>5.3. Data sharing shall comply with the <strong>Data Protection Act, 2019</strong> and research ethics requirements.</p>
<p>5.4. Confidential research data shall not be disclosed to third parties without consent.</p>

<h3>6. Publications</h3>
<p>6.1. Publication rights and authorship shall be agreed in writing before submission.</p>
<p>6.2. Both parties shall have the right to review and comment on publications 30 days before submission.</p>
<p>6.3. Neither party may publish without the other's written consent, except for academic theses with appropriate acknowledgment.</p>

<h3>7. Intellectual Property</h3>
<p>7.1. IP rights shall be owned as agreed in <strong>Annex C</strong>.</p>
<p>7.2. Pre-existing IP remains with the originating party.</p>
<p>7.3. Jointly developed IP may be licensed between the parties for non-exclusive use.</p>
<p>7.4. Commercialization of jointly developed IP requires a separate agreement.</p>

<h3>8. Ethics and Compliance</h3>
<p>8.1. Research involving human subjects requires approval from an Institutional Review Board (IRB) or Ethics Review Committee.</p>
<p>8.2. Research shall comply with the <strong>National Commission for Science, Technology, and Innovation (NACOSTI)</strong> guidelines.</p>
<p>8.3. Biosafety and environmental compliance shall be maintained as required by the <strong>Environmental Management and Coordination Act, 1999</strong>.</p>

<h3>9. Confidentiality</h3>
<p>9.1. Both parties shall keep confidential proprietary research data for <strong>5 years</strong> following termination.</p>
<p>9.2. Publication does not waive confidentiality obligations for pre-existing confidential information.</p>

<h3>10. Funding</h3>
<p>10.1. Funding sources and allocation are specified in Annex A.</p>
<p>10.2. Each party is responsible for securing its own funding commitments.</p>
<p>10.3. Failure to secure funding may result in modification of the research scope.</p>

<h3>11. Force Majeure</h3>
<p>Neither party shall be liable for non-performance due to events beyond reasonable control, provided notice is given within 7 days.</p>

<h3>12. Governing Law and Dispute Resolution</h3>
<p>This MOU is governed by the <strong>Laws of Kenya</strong>. Disputes shall first be resolved through NACOSTI mediation, then arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>13. Termination</h3>
<p>13.1. Either party may terminate with <strong>90 days' written notice</strong>.</p>
<p>13.2. In-progress research shall be completed or winding-down arrangements agreed.</p>
<p>13.3. IP and data rights survive termination as specified in Annex C.</p>

<h3>14. Entire Agreement</h3>
<p>This MOU constitutes the understanding between the Parties regarding the research collaboration.</p>

<h3>15. Amendments</h3>
<p>No modification shall be valid unless in writing and signed by both Parties.</p>

<h3>16. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>17. Notices</h3>
<p>All notices shall be in writing and sent to the addresses in the MOU header.</p>`,
        },
      },
    ],
  },

  // ============================================================================
  // REAL ESTATE
  // ============================================================================
  {
    id: "realestate",
    title: "Real Estate",
    description:
      "Land leases, property management, and construction agreements.",
    templates: [
      {
        id: "re-land-lease",
        title: "Land Lease Agreement",
        description:
          "Long-term land lease with rental terms, use restrictions, and development rights.",
        icon: "🏗️",
        data: {
          title: "Land Lease Agreement",
          agreement_type: "Service Agreement",
          description:
            "This Agreement governs the lease of land from the Lessor to the Lessee for the specified purpose, including rental terms, use restrictions, development rights, and maintenance obligations.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Either party may terminate for material breach with 90 days' written notice. The Lessor may terminate immediately if the Lessee uses the land for unauthorized purposes.",
          dispute_resolution:
            "Disputes shall be resolved through arbitration under the Arbitration Act, 1995 (Kenya), with proceedings in Nairobi.",
          ip_terms:
            "Any improvements or structures erected on the land become the property of the Lessor upon lease expiration, unless otherwise agreed.",
          renewal_terms:
            "The lease renews for successive 5-year periods unless either party provides 12 months' written notice of non-renewal.",
          payment_terms: "Quarterly in advance, due on the 1st of each quarter",
          sla_metrics:
            "Lessor shall maintain boundary markers and access roads. Lessee shall maintain the land in good agricultural or developmental condition.",
          confidentiality: false,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            renewal_terms: true,
            ip_terms: true,
          },
          content_html: `<h2>Land Lease Agreement</h2>
<p>This Land Lease Agreement (the "<strong>Agreement</strong>") is entered into on the Effective Date between the Lessor and Lessee identified in the MOU header.</p>

<h3>1. Definitions</h3>
<ul>
  <li>"<strong>Land</strong>" means the property described in Annex A, including title reference, location, acreage, and boundaries.</li>
  <li>"<strong>Lease Term</strong>" means the initial period and any renewal periods.</li>
  <li>"<strong>Permitted Use</strong>" means the purpose for which the Land may be used, as specified in Annex B.</li>
</ul>

<h3>2. Grant of Lease</h3>
<p>2.1. The Lessor grants to the Lessee the right to use the Land for the Permitted Use during the Lease Term.</p>
<p>2.2. The Lessee shall not use the Land for any purpose other than the Permitted Use without prior written consent.</p>

<h3>3. Rent and Payment</h3>
<p>3.1. The Lessee shall pay rent quarterly in advance as set out in Annex C.</p>
<p>3.2. Rent may be reviewed annually by mutual agreement or as specified in the lease.</p>
<p>3.3. Late payments attract interest at 2% per month above CBK base rate.</p>

<h3>4. Use Restrictions</h3>
<p>4.1. The Lessee shall not sublease, assign, or encumber the lease without prior written consent.</p>
<p>4.2. The Lessee shall comply with all zoning, environmental, and planning regulations.</p>
<p>4.3. The Lessee shall not make structural alterations without prior written approval.</p>

<h3>5. Development Rights</h3>
<p>5.1. The Lessee may develop the Land as specified in Annex B, subject to obtaining all necessary approvals.</p>
<p>5.2. All improvements and structures become the property of the Lessor upon lease expiration, unless otherwise agreed.</p>
<p>5.3. The Lessee shall obtain building approvals from the relevant county government.</p>

<h3>6. Maintenance</h3>
<p>6.1. The Lessee shall maintain the Land in good condition and not allow waste or environmental degradation.</p>
<p>6.2. The Lessor shall maintain boundary markers and access roads.</p>
<p>6.3. The Lessee is responsible for rates, taxes, and utilities during the lease term.</p>

<h3>7. Insurance</h3>
<p>7.1. The Lessee shall insure all improvements and structures against fire, theft, and third-party liability.</p>
<p>7.2. The Lessor shall maintain title insurance where applicable.</p>

<h3>8. Environmental Compliance</h3>
<p>8.1. The Lessee shall comply with the <strong>Environmental Management and Coordination Act, 1999</strong>.</p>
<p>8.2. An Environmental Impact Assessment (EIA) may be required for certain developments.</p>

<h3>9. Assignment and Subletting</h3>
<p>The Lessee may not assign or sublet without prior written consent, which shall not be unreasonably withheld.</p>

<h3>10. Force Majeure</h3>
<p>Neither party shall be liable for non-performance due to events beyond reasonable control, provided notice is given within 14 days.</p>

<h3>11. Governing Law and Dispute Resolution</h3>
<p>This Agreement is governed by the <strong>Laws of Kenya</strong> and the <strong>Land Act, 2012</strong>. Disputes shall be resolved through arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>12. Termination</h3>
<p>12.1. Either party may terminate for material breach with <strong>90 days' written notice</strong>.</p>
<p>12.2. The Lessor may terminate immediately for unauthorized use or environmental damage.</p>
<p>12.3. Upon termination, the Lessee shall vacate and restore the Land unless improvements are to remain.</p>

<h3>13. Re-entry</h3>
<p>The Lessor may re-enter the Land if rent is unpaid for 60 days or upon material breach, without prejudice to other remedies.</p>

<h3>14. Entire Agreement</h3>
<p>This Agreement constitutes the understanding between the Parties.</p>

<h3>15. Amendments</h3>
<p>No modification shall be valid unless in writing and signed by both Parties.</p>

<h3>16. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>17. Notices</h3>
<p>All notices shall be in writing and sent to the addresses in the MOU header.</p>`,
        },
      },
      {
        id: "re-property-mgmt",
        title: "Property Management Agreement",
        description:
          "Engagement of a property manager for residential or commercial properties.",
        icon: "🏢",
        data: {
          title: "Property Management Agreement",
          agreement_type: "Service Agreement",
          description:
            "This Agreement governs the engagement of a Property Manager to manage, maintain, and lease the Owner's property, including tenant management, maintenance, financial reporting, and commission terms.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Either party may terminate with 60 days' written notice. The Owner may terminate immediately for mismanagement or fraud.",
          dispute_resolution:
            "Disputes shall be resolved through arbitration under the Arbitration Act, 1995 (Kenya).",
          ip_terms:
            "No intellectual property is involved. The Manager retains operational knowledge and systems.",
          renewal_terms:
            "This Agreement renews annually unless either party provides 60 days' written notice.",
          payment_terms:
            "Commission deducted from collected rent, paid monthly",
          sla_metrics:
            "Rent collection: 95% target. Maintenance response: 24 hours. Financial reports: monthly. Tenant placement: within 30 days of vacancy.",
          confidentiality: true,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            renewal_terms: true,
          },
          content_html: `<h2>Property Management Agreement</h2>
<p>This Agreement governs the engagement of the Property Manager to manage the Owner's property as described in the MOU header.</p>

<h3>1. Definitions</h3>
<ul>
  <li>"<strong>Property</strong>" means the property described in Annex A, including address, type, and number of units.</li>
  <li>"<strong>Tenants</strong>" means persons or entities leasing the Property.</li>
  <li>"<strong>Management Fee</strong>" means the commission payable to the Manager.</li>
</ul>

<h3>2. Scope of Services</h3>
<p>2.1. The Manager shall manage the Property including tenant sourcing, rent collection, maintenance, and financial reporting.</p>
<p>2.2. Services are detailed in <strong>Annex B</strong>.</p>

<h3>3. Tenant Management</h3>
<p>3.1. The Manager shall screen prospective tenants (credit checks, references, employment verification).</p>
<p>3.2. The Manager shall prepare and execute lease agreements on the Owner's behalf.</p>
<p>3.3. The Manager shall handle tenant complaints, disputes, and evictions as authorized.</p>
<p>3.4. Target tenant placement: within <strong>30 days</strong> of vacancy.</p>

<h3>4. Rent Collection</h3>
<p>4.1. The Manager shall collect rent and deposit it into the Owner's designated account within 48 hours of receipt.</p>
<p>4.2. Target rent collection rate: <strong>95%</strong> of invoiced rent.</p>
<p>4.3. The Manager shall issue rent reminders 7 days before the due date.</p>

<h3>5. Maintenance</h3>
<p>5.1. The Manager shall coordinate routine maintenance and repairs.</p>
<p>5.2. Repairs below KES _____ may be authorized by the Manager. Above this amount requires Owner approval.</p>
<p>5.3. Response time for urgent repairs: <strong>24 hours</strong>.</p>
<p>5.4. The Manager shall maintain a list of approved contractors.</p>

<h3>6. Financial Reporting</h3>
<p>6.1. The Manager shall provide monthly financial statements by the 10th of each month.</p>
<p>6.2. Reports shall include rent collected, expenses, maintenance costs, and net income.</p>
<p>6.3. The Manager shall maintain separate trust accounts for the Owner's funds.</p>

<h3>7. Management Fee</h3>
<p>7.1. The Management Fee is _____% of collected rent, as specified in Annex C.</p>
<p>7.2. Additional fees for tenant placement: _____% of annual rent.</p>
<p>7.3. Fees are deducted from collected rent before remittance to the Owner.</p>

<h3>8. Insurance</h3>
<p>8.1. The Owner shall maintain property insurance.</p>
<p>8.2. The Manager shall maintain professional indemnity insurance.</p>

<h3>9. Compliance</h3>
<p>The Manager shall comply with the <strong>Landlord and Tenant (Shops, Hotels and Catering Establishments) Act</strong>, <strong>Local Government Act</strong>, and all applicable regulations.</p>

<h3>10. Confidentiality</h3>
<p>The Manager shall keep confidential the Owner's financial and tenant information.</p>

<h3>11. Force Majeure</h3>
<p>Neither party shall be liable for non-performance due to events beyond reasonable control.</p>

<h3>12. Governing Law and Dispute Resolution</h3>
<p>This Agreement is governed by the <strong>Laws of Kenya</strong>. Disputes shall be resolved through arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>13. Termination</h3>
<p>13.1. Either party may terminate with <strong>60 days' written notice</strong>.</p>
<p>13.2. The Owner may terminate immediately for mismanagement, fraud, or material breach.</p>
<p>13.3. Upon termination, the Manager shall return all records and keys within 14 days.</p>

<h3>14. Handover</h3>
<p>Upon termination, the Manager shall provide a complete handover including tenant files, financial records, keys, and pending maintenance issues.</p>

<h3>15. Entire Agreement</h3>
<p>This Agreement constitutes the understanding between the Parties.</p>

<h3>16. Amendments</h3>
<p>No modification shall be valid unless in writing and signed by both Parties.</p>

<h3>17. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>18. Notices</h3>
<p>All notices shall be in writing and sent to the addresses in the MOU header.</p>`,
        },
      },
      {
        id: "re-sale",
        title: "Property Sale Agreement",
        description:
          "Sale of residential or commercial property with conditions and warranties.",
        icon: "🏠",
        data: {
          title: "Property Sale Agreement",
          agreement_type: "Other",
          description:
            "This Agreement governs the sale and purchase of the property described herein, including purchase price, payment terms, representations and warranties, completion requirements, and risk transfer.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "The Buyer may terminate if the Seller fails to complete within the agreed period. The Seller may terminate if the Buyer fails to make payment as agreed.",
          dispute_resolution:
            "Disputes shall be resolved through arbitration under the Arbitration Act, 1995 (Kenya).",
          ip_terms:
            "No intellectual property is involved in the sale of real property.",
          payment_terms: "As per the payment schedule in Annex B",
          confidentiality: true,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
          },
          content_html: `<h2>Property Sale Agreement</h2>
<p>This Agreement governs the sale of the property described in Annex A (the "<strong>Property</strong>") from the Seller to the Buyer.</p>

<h3>1. Property Description</h3>
<p>1.1. The Property is described in <strong>Annex A</strong>, including title reference, location, acreage, and encumbrances.</p>
<p>1.2. The Seller warrants good and marketable title, free from undisclosed encumbrances.</p>

<h3>2. Purchase Price</h3>
<p>2.1. The purchase price is KES _____ as specified in the MOU header.</p>
<p>2.2. Payment shall be made as per the schedule in <strong>Annex B</strong>.</p>
<p>2.3. A deposit of _____% is payable upon signing this Agreement.</p>

<h3>3. Completion</h3>
<p>3.1. Completion shall occur within _____ days of signing.</p>
<p>3.2. At completion, the Seller shall transfer title and deliver possession.</p>
<p>3.3. The Buyer shall pay the balance of the purchase price at completion.</p>

<h3>4. Representations and Warranties</h3>
<p>4.1. The Seller warrants:</p>
<ul>
  <li>Good and marketable title;</li>
  <li>No undisclosed encumbrances, liens, or disputes;</li>
  <li>All rates and taxes are current;</li>
  <li>No planning or zoning restrictions not disclosed;</li>
  <li>No material defects not disclosed.</li>
</ul>
<p>4.2. The Buyer warrants financial capacity to complete the purchase.</p>

<h3>5. Due Diligence</h3>
<p>5.1. The Buyer may conduct due diligence for _____ days from signing.</p>
<p>5.2. The Seller shall provide all relevant documents (title, survey, rates clearance, etc.).</p>
<p>5.3. The Buyer may engage professionals for inspection and verification.</p>

<h3>6. Transfer of Title</h3>
<p>6.1. The Seller shall execute all documents necessary to transfer title.</p>
<p>6.2. Transfer costs (stamp duty, registration, legal fees) are borne by the Buyer unless otherwise agreed.</p>
<p>6.3. Stamp duty at the applicable rate under the <strong>Stamp Duty Act (Cap 480)</strong> is the Buyer's responsibility.</p>

<h3>7. Risk and Possession</h3>
<p>7.1. Risk of loss or damage passes to the Buyer upon completion.</p>
<p>7.2. Possession is delivered at completion.</p>

<h3>8. Encumbrances</h3>
<p>The Property shall be delivered free from all encumbrances, except those disclosed and accepted by the Buyer.</p>

<h3>9. Compliance</h3>
<p>9.1. Transfer shall comply with the <strong>Land Registration Act, 2012</strong> and <strong>Land Act, 2012</strong>.</p>
<p>9.2. If the Property is agricultural land, compliance with the <strong>Land Control Act (Cap 302)</strong> may be required.</p>

<h3>10. Confidentiality</h3>
<p>Both parties shall keep confidential the terms of this Agreement and any personal information disclosed.</p>

<h3>11. Force Majeure</h3>
<p>Neither party shall be liable for delay due to events beyond reasonable control, provided notice is given within 7 days.</p>

<h3>12. Governing Law and Dispute Resolution</h3>
<p>This Agreement is governed by the <strong>Laws of Kenya</strong>. Disputes shall be resolved through arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>13. Termination</h3>
<p>13.1. The Buyer may terminate if the Seller fails to complete within the agreed period.</p>
<p>13.2. The Seller may terminate if the Buyer fails to make payment as agreed.</p>

<h3>14. Entire Agreement</h3>
<p>This Agreement constitutes the understanding between the Parties.</p>

<h3>15. Amendments</h3>
<p>No modification shall be valid unless in writing and signed by both Parties.</p>

<h3>16. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>17. Notices</h3>
<p>All notices shall be in writing and sent to the addresses in the MOU header.</p>`,
        },
      },
      {
        id: "re-construction",
        title: "Construction Contract",
        description:
          "Building works with milestones, payment schedules, and defects liability.",
        icon: "🔨",
        data: {
          title: "Construction Works Agreement",
          agreement_type: "Service Agreement",
          description:
            "This Agreement governs the engagement of a Contractor for construction works, including scope, milestones, payment schedules, quality standards, defects liability, and site management.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Either party may terminate for material breach with 30 days' written notice. The Client may terminate for convenience with 60 days' notice.",
          dispute_resolution:
            "Disputes shall be resolved through the Chartered Institute of Arbitrators (Kenya Branch) arbitration under the Arbitration Act, 1995.",
          ip_terms:
            "Designs and drawings remain the property of the originating party. The Client receives a license for the completed works.",
          renewal_terms:
            "This Agreement covers a specific project and does not renew. Separate agreements may be executed for future projects.",
          payment_terms: "Milestone-based payments as per Annex B",
          sla_metrics:
            "Project completion: on or before the agreed date. Quality: compliant with approved drawings and Kenya Bureau of Standards. Defects liability: 12 months from completion.",
          confidentiality: true,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            ip_terms: true,
          },
          content_html: `<h2>Construction Works Agreement</h2>
<p>This Agreement governs the construction works described in Annex A between the Client and the Contractor.</p>

<h3>1. Definitions</h3>
<ul>
  <li>"<strong>Works</strong>" means the construction works described in Annex A.</li>
  <li>"<strong>Contract Sum</strong>" means the total price for the Works.</li>
  <li>"<strong>Completion Date</strong>" means the date by which the Works must be completed.</li>
  <li>"<strong>Defects Liability Period</strong>" means the period after completion during which the Contractor must rectify defects.</li>
</ul>

<h3>2. Scope of Works</h3>
<p>2.1. The Works are described in <strong>Annex A</strong>, including drawings, specifications, and bills of quantities.</p>
<p>2.2. Any variations must be agreed in writing before execution.</p>

<h3>3. Contract Sum and Payment</h3>
<p>3.1. The Contract Sum is KES _____ as specified in the MOU header.</p>
<p>3.2. Payments are milestone-based as per <strong>Annex B</strong>.</p>
<p>3.3. The Contractor shall submit progress claims with supporting documentation.</p>
<p>3.4. The Client shall pay within 30 days of approved progress claims.</p>

<h3>4. Time and Progress</h3>
<p>4.1. The Works shall be completed by the Completion Date specified in Annex A.</p>
<p>4.2. The Contractor shall submit a construction programme within 14 days of signing.</p>
<p>4.3. Extensions of time may be granted for variations or force majeure events.</p>

<h3>5. Quality and Standards</h3>
<p>5.1. The Works shall comply with approved drawings, specifications, and the <strong>Kenya Bureau of Standards</strong>.</p>
<p>5.2. The Client may engage an independent inspector to verify quality.</p>
<p>5.3. Defective work must be rectified at the Contractor's cost.</p>

<h3>6. Site Management</h3>
<p>6.1. The Contractor shall provide a qualified site manager.</p>
<p>6.2. The Contractor shall maintain safety standards in compliance with the <strong>Occupational Safety and Health Act, 2007</strong>.</p>
<p>6.3. The Contractor shall maintain adequate insurance.</p>

<h3>7. Materials</h3>
<p>7.1. Materials shall be new and of the quality specified in Annex A.</p>
<p>7.2. The Client may inspect materials before installation.</p>
<p>7.3. Materials become the Client's property upon payment.</p>

<h3>8. Defects Liability</h3>
<p>8.1. The Defects Liability Period is <strong>12 months</strong> from completion.</p>
<p>8.2. The Contractor shall rectify defects within 14 days of notification.</p>
<p>8.3. Failure to rectify allows the Client to engage another contractor at the Contractor's cost.</p>

<h3>9. Insurance</h3>
<p>The Contractor shall maintain contractor's all-risk insurance and third-party liability insurance.</p>

<h3>10. Compliance</h3>
<p>The Works shall comply with the <strong>Physical and Land Use Planning Act, 2019</strong>, <strong>Building Code</strong>, and all applicable regulations.</p>

<h3>11. Confidentiality</h3>
<p>Both parties shall keep confidential the terms of this Agreement and proprietary information.</p>

<h3>12. Force Majeure</h3>
<p>Neither party shall be liable for delay due to events beyond reasonable control, provided notice is given within 14 days.</p>

<h3>13. Governing Law and Dispute Resolution</h3>
<p>This Agreement is governed by the <strong>Laws of Kenya</strong>. Disputes shall be resolved through the <strong>Chartered Institute of Arbitrators (Kenya Branch)</strong>.</p>

<h3>14. Termination</h3>
<p>14.1. Either party may terminate for material breach with <strong>30 days' written notice</strong>.</p>
<p>14.2. The Client may terminate for convenience with <strong>60 days' written notice</strong>, paying for work completed.</p>

<h3>15. Entire Agreement</h3>
<p>This Agreement constitutes the understanding between the Parties.</p>

<h3>16. Amendments</h3>
<p>No modification shall be valid unless in writing and signed by both Parties.</p>

<h3>17. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>18. Notices</h3>
<p>All notices shall be in writing and sent to the addresses in the MOU header.</p>`,
        },
      },
    ],
  },

  // ============================================================================
  // EMPLOYMENT
  // ============================================================================
  {
    id: "employment",
    title: "Employment & HR",
    description: "Employment contracts, consultancy, and HR agreements.",
    templates: [
      {
        id: "emp-contract",
        title: "Employment Contract",
        description:
          "Standard employment terms with benefits, leave, and termination provisions.",
        icon: "👔",
        data: {
          title: "Employment Contract",
          agreement_type: "Other",
          description:
            "This Contract governs the employment of the Employee by the Employer, including duties, compensation, benefits, leave, confidentiality, and termination provisions.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Either party may terminate with 1 month's written notice during probation, or 3 months' written notice after confirmation. The Employer may terminate for gross misconduct without notice.",
          dispute_resolution:
            "Disputes shall first be referred to the Employment and Labour Relations Court. Mediation may be attempted before litigation.",
          ip_terms:
            "Intellectual property created during employment belongs to the Employer. The Employee assigns all rights to the Employer.",
          renewal_terms:
            "This is a continuous employment contract and does not renew. Probation and confirmation terms apply.",
          payment_terms: "Monthly salary, paid on the _____ of each month",
          sla_metrics:
            "Performance reviews: quarterly. Salary review: annually. Leave processing: 14 days.",
          confidentiality: true,
          non_compete: false,
          non_solicitation: true,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            ip_terms: true,
          },
          content_html: `<h2>Employment Contract</h2>
<p>This Contract is entered into between the Employer and Employee identified in the MOU header.</p>

<h3>1. Position and Duties</h3>
<p>1.1. The Employee is engaged as <strong>_____</strong> in the <strong>_____</strong> department.</p>
<p>1.2. Duties are as described in Annex A and as reasonably assigned by the Employer.</p>
<p>1.3. The Employee shall report to <strong>_____</strong>.</p>

<h3>2. Commencement and Probation</h3>
<p>2.1. Employment commences on the Effective Date.</p>
<p>2.2. The first <strong>3 months</strong> is a probationary period.</p>
<p>2.3. Either party may terminate during probation with <strong>1 month's written notice</strong>.</p>
<p>2.4. Upon successful completion, the Employee is confirmed in writing.</p>

<h3>3. Remuneration</h3>
<p>3.1. Basic salary: KES _____ per month.</p>
<p>3.2. Allowances: _____ as specified in Annex B.</p>
<p>3.3. Salary is paid monthly on the _____ of each month via bank transfer.</p>
<p>3.4. Salary review: annually, based on performance and company policy.</p>

<h3>4. Benefits</h3>
<p>4.1. <strong>NHIF:</strong> statutory contributions as required.</p>
<p>4.2. <strong>NSSF:</strong> statutory contributions as required.</p>
<p>4.3. <strong>Medical Insurance:</strong> as per company policy (Annex B).</p>
<p>4.4. <strong>Annual Leave:</strong> 21 working days per year.</p>
<p>4.5. <strong>Sick Leave:</strong> as per the Employment Act, 2007.</p>
<p>4.6. <strong>Compassionate Leave:</strong> 5 days per year.</p>
<p>4.7. <strong>Public Holidays:</strong> as gazetted.</p>

<h3>5. Working Hours</h3>
<p>5.1. Standard hours: 8:00 AM to 5:00 PM, Monday to Friday.</p>
<p>5.2. Overtime may be required and compensated as per the Employment Act, 2007.</p>

<h3>6. Leave</h3>
<p>6.1. Annual leave requests must be submitted 14 days in advance.</p>
<p>6.2. Leave may be carried over with prior approval.</p>
<p>6.3. Unused leave is paid out upon termination.</p>

<h3>7. Confidentiality</h3>
<p>7.1. The Employee shall keep confidential all proprietary information during and after employment.</p>
<p>7.2. Confidential information includes trade secrets, customer data, business strategies, and financial information.</p>

<h3>8. Intellectual Property</h3>
<p>8.1. Intellectual property created during employment belongs to the Employer.</p>
<p>8.2. The Employee assigns all rights to such IP to the Employer.</p>
<p>8.3. The Employee shall cooperate in protecting the Employer's IP rights.</p>

<h3>9. Non-Solicitation</h3>
<p>During employment and for 12 months thereafter, the Employee shall not solicit the Employer's clients or employees.</p>

<h3>10. Data Protection</h3>
<p>The Employer shall process employee data in compliance with the <strong>Data Protection Act, 2019</strong>.</p>

<h3>11. Disciplinary Procedure</h3>
<p>11.1. Disciplinary matters are governed by the Employment Act, 2007 and company policy.</p>
<p>11.2. The Employee has the right to a fair hearing before any disciplinary action.</p>

<h3>12. Termination</h3>
<p>12.1. After confirmation: <strong>3 months' written notice</strong> by either party, or payment in lieu.</p>
<p>12.2. During probation: <strong>1 month's written notice</strong>.</p>
<p>12.3. Summary dismissal for gross misconduct is permitted without notice.</p>
<p>12.4. Final settlement within 7 days of termination as required by the Employment Act.</p>

<h3>13. Compliance</h3>
<p>This Contract is subject to the <strong>Employment Act, 2007</strong>, <strong>Labour Relations Act, 2007</strong>, and <strong>Work Injury Benefits Act, 2007</strong>.</p>

<h3>14. Governing Law and Dispute Resolution</h3>
<p>This Contract is governed by the <strong>Laws of Kenya</strong>. Disputes shall be referred to the <strong>Employment and Labour Relations Court</strong>.</p>

<h3>15. Entire Agreement</h3>
<p>This Contract constitutes the understanding between the Parties.</p>

<h3>16. Amendments</h3>
<p>No modification shall be valid unless in writing and signed by both Parties.</p>

<h3>17. Severability</h3>
<p>If any provision is held invalid, the remaining provisions continue in full force.</p>

<h3>18. Notices</h3>
<p>All notices shall be in writing and sent to the addresses in the MOU header.</p>`,
        },
      },
      {
        id: "emp-consultancy",
        title: "Consultancy Agreement",
        description:
          "Independent contractor engagement with deliverables and IP assignment.",
        icon: "🧑‍💼",
        data: {
          title: "Consultancy Agreement",
          agreement_type: "Service Agreement",
          description:
            "This Agreement governs the engagement of an independent Consultant to provide services to the Client, including scope, fees, deliverables, intellectual property, and confidentiality.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Either party may terminate for material breach with 14 days' written notice. The Client may terminate for convenience with 30 days' notice.",
          dispute_resolution:
            "Disputes shall be resolved through arbitration under the Arbitration Act, 1995 (Kenya).",
          ip_terms:
            "All work product created under this Agreement is owned by the Client upon full payment. The Consultant retains pre-existing IP.",
          renewal_terms:
            "This Agreement may be extended by written agreement for additional periods.",
          payment_terms: "Net 30 days from invoice date",
          sla_metrics:
            "Deliverables: as per project timeline in Annex A. Response time: 48 hours. Weekly progress reports.",
          confidentiality: true,
          confidentiality_duration: "2 years",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            renewal_terms: true,
            ip_terms: true,
          },
          content_html: `<h2>Consultancy Agreement</h2>
<p>This Agreement governs the engagement of the Consultant by the Client for the services described in Annex A.</p>

<h3>1. Engagement</h3>
<p>1.1. The Consultant is engaged as an <strong>independent contractor</strong>, not an employee.</p>
<p>1.2. The Consultant is responsible for their own taxes, insurance, and benefits.</p>

<h3>2. Scope of Services</h3>
<p>2.1. Services are defined in <strong>Annex A</strong> and may be amended by written agreement.</p>
<p>2.2. The Consultant shall perform with reasonable skill and care.</p>

<h3>3. Term</h3>
<p>This Agreement commences on the Effective Date and continues for the term in the MOU header.</p>

<h3>4. Fees and Payment</h3>
<p>4.1. Fees: KES _____ as specified in Annex B.</p>
<p>4.2. Invoices payable within <strong>30 days</strong>.</p>
<p>4.3. Expenses reimbursable with prior approval and receipts.</p>

<h3>5. Deliverables</h3>
<p>5.1. Deliverables as specified in Annex A.</p>
<p>5.2. Client review within 5 business days of delivery.</p>

<h3>6. Intellectual Property</h3>
<p>6.1. Work product owned by Client upon full payment.</p>
<p>6.2. Consultant retains pre-existing IP.</p>
<p>6.3. License granted for pre-existing IP incorporated into deliverables.</p>

<h3>7. Confidentiality</h3>
<p>Both parties keep confidential proprietary information for <strong>2 years</strong> following termination.</p>

<h3>8. Data Protection</h3>
<p>Both parties comply with the <strong>Data Protection Act, 2019</strong>.</p>

<h3>9. Indemnification</h3>
<p>Each party indemnifies the other against claims arising from its own breach or negligence.</p>

<h3>10. Limitation of Liability</h3>
<p>Consultant's aggregate liability not to exceed total fees paid. No indirect or consequential damages.</p>

<h3>11. Force Majeure</h3>
<p>Neither party liable for non-performance due to events beyond control.</p>

<h3>12. Governing Law and Dispute Resolution</h3>
<p>Governed by the <strong>Laws of Kenya</strong>. Disputes resolved through arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>13. Termination</h3>
<p>13.1. Either party: <strong>14 days' notice</strong> for material breach.</p>
<p>13.2. Client: <strong>30 days' notice</strong> for convenience.</p>
<p>13.3. Payment for work completed up to termination.</p>

<h3>14. Entire Agreement</h3>
<p>This Agreement constitutes the entire understanding.</p>

<h3>15. Amendments</h3>
<p>Written agreement required.</p>

<h3>16. Severability</h3>
<p>Invalid provisions do not affect remaining terms.</p>

<h3>17. Notices</h3>
<p>In writing to addresses in MOU header.</p>`,
        },
      },
      {
        id: "emp-secondment",
        title: "Secondment Agreement",
        description:
          "Temporary assignment of an employee to another organization.",
        icon: "🔄",
        data: {
          title: "Employee Secondment Agreement",
          agreement_type: "Other",
          description:
            "This Agreement governs the temporary secondment of an employee from the Home Organization to the Host Organization, including duties, duration, compensation, and return obligations.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Either party may terminate with 30 days' written notice. The Home Organization may recall the employee with 14 days' notice.",
          dispute_resolution:
            "Disputes between the Home and Host Organizations shall be resolved through arbitration under the Arbitration Act, 1995 (Kenya).",
          ip_terms:
            "IP created during secondment is owned as agreed between the Home and Host Organizations.",
          renewal_terms:
            "Secondment may be extended by written agreement of all parties.",
          payment_terms:
            "Home Organization pays salary; Host Organization reimburses as per Annex B",
          confidentiality: true,
          non_compete: false,
          non_solicitation: true,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            renewal_terms: true,
          },
          content_html: `<h2>Employee Secondment Agreement</h2>
<p>This Agreement governs the secondment of the Employee from the Home Organization to the Host Organization.</p>

<h3>1. Definitions</h3>
<ul>
  <li>"<strong>Home Organization</strong>" means the employer of the Employee.</li>
  <li>"<strong>Host Organization</strong>" means the organization to which the Employee is seconded.</li>
  <li>"<strong>Secondment Period</strong>" means the duration of the secondment.</li>
</ul>

<h3>2. Secondment</h3>
<p>2.1. The Home Organization secondes the Employee to the Host Organization for the Secondment Period.</p>
<p>2.2. The Employee remains an employee of the Home Organization throughout.</p>

<h3>3. Duties</h3>
<p>3.1. The Employee shall perform duties as specified by the Host Organization, as described in Annex A.</p>
<p>3.2. The Employee shall comply with the Host Organization's policies and procedures.</p>

<h3>4. Duration</h3>
<p>4.1. Secondment commences on the Effective Date and continues for _____ months.</p>
<p>4.2. Extension requires written agreement of all parties.</p>

<h3>5. Compensation</h3>
<p>5.1. The Home Organization continues to pay the Employee's salary and benefits.</p>
<p>5.2. The Host Organization reimburses the Home Organization as specified in Annex B.</p>
<p>5.3. The Host Organization may provide additional allowances as agreed.</p>

<h3>6. Leave</h3>
<p>Leave is approved by the Host Organization but processed through the Home Organization.</p>

<h3>7. Confidentiality</h3>
<p>The Employee shall keep confidential the Host Organization's proprietary information during and after the secondment.</p>

<h3>8. Intellectual Property</h3>
<p>IP created during secondment is owned as agreed between the Home and Host Organizations in Annex C.</p>

<h3>9. Data Protection</h3>
<p>Personal data processing shall comply with the <strong>Data Protection Act, 2019</strong>. A data sharing agreement between the organizations may be required.</p>

<h3>10. Insurance and Liability</h3>
<p>10.1. The Home Organization maintains employment insurance.</p>
<p>10.2. The Host Organization maintains workplace insurance.</p>
<p>10.3. Third-party liability during secondment is the Host Organization's responsibility.</p>

<h3>11. Return</h3>
<p>11.1. Upon completion, the Employee returns to the Home Organization.</p>
<p>11.2. The Employee shall hand over all Host Organization materials and information.</p>

<h3>12. Non-Solicitation</h3>
<p>During secondment and for 6 months thereafter, the Employee shall not solicit the Host Organization's clients or employees.</p>

<h3>13. Governing Law and Dispute Resolution</h3>
<p>Governed by the <strong>Laws of Kenya</strong>. Disputes resolved through arbitration under the <strong>Arbitration Act, 1995</strong>.</p>

<h3>14. Termination</h3>
<p>14.1. Either party may terminate with <strong>30 days' written notice</strong>.</p>
<p>14.2. Home Organization may recall the employee with <strong>14 days' notice</strong>.</p>

<h3>15. Entire Agreement</h3>
<p>This Agreement constitutes the understanding between all parties.</p>

<h3>16. Amendments</h3>
<p>Written agreement of all parties required.</p>

<h3>17. Severability</h3>
<p>Invalid provisions do not affect remaining terms.</p>

<h3>18. Notices</h3>
<p>In writing to addresses in the MOU header.</p>`,
        },
      },
      {
        id: "emp-noncompete",
        title: "Non-Compete Agreement",
        description:
          "Restrict employee from competing during and after employment.",
        icon: "🚫",
        data: {
          title: "Non-Compete and Restrictive Covenants Agreement",
          agreement_type: "NDA",
          description:
            "This Agreement sets out the restrictive covenants binding on the Employee during and after employment, including non-competition, non-solicitation, and confidentiality obligations.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "This Agreement terminates upon termination of employment. Restrictive covenants survive for the periods specified herein.",
          dispute_resolution:
            "Disputes shall be referred to the Employment and Labour Relations Court.",
          ip_terms: "All IP created during employment belongs to the Employer.",
          renewal_terms:
            "This Agreement continues for the duration of employment and the restrictive periods thereafter.",
          confidentiality: true,
          confidentiality_duration: "2 years",
          non_compete: true,
          non_solicitation: true,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            governing_law: true,
            termination_clause: true,
            ip_terms: true,
          },
          content_html:
            `<h2>Non-Compete and Restrictive Covenants Agreement</h2>
<p>This Agreement sets out the restrictive covenants binding on the Employee.</p>

<h3>1. Non-Competition</h3>
<p>1.1. During employment and for <strong>12 months</strong> after termination, the Employee shall not:</p>
<ul>
  <li>Engage in any business that competes with the Employer;</li>
  <li>Work for a competitor of the Employer;</li>
  <li>Be a shareholder, director, or advisor to a competitor.</li>
</ul>
<p>1.2. This restriction applies within <strong>Kenya</strong> (or as specified in Annex A).</p>
<p>1.3. The Employer may waive this restriction by written notice.</p>

<h3>2. Non-Solicitation of Clients</h3>
<p>During employment and for <strong>12 months</strong> after termination, the Employee shall not:</p>
<ul>
  <li>Solicit the Employer's clients or customers;</li>
  <li>Divert business from the Employer;</li>
  <li>Encourage clients to terminate their relationship with the Employer.</li>
</ul>

<h3>3. Non-Solicitation of Employees</h3>
<p>During employment and for <strong>12 months</strong> after termination, the Employee shall not:</p>
<ul>
  <li>Solicit or recruit the Employer's employees;</li>
  <li>Encourage employees to leave the Employer.</li>
</ul>

<h3>4. Confidentiality</h3>
<p>4.1. The Employee shall keep confidential all proprietary information during and after employment.</p>
<p>4.2. Confidential information includes trade secrets, customer data, business strategies, and financial information.</p>
<p>4.3. Confidentiality obligations survive for <strong>2 years</strong> after termination.</p>

<h3>5. Intellectual Property</h3>
<p>All IP created during employment belongs to the Employer. The Employee assigns all rights.</p>

<h3>6. Return of Materials</h3>
<p>Upon termination, the Employee shall return all documents, data, and materials belonging to the Employer.</p>

<h3>7. Reasonableness</h3>
<p>The Employee acknowledges that these restrictions are reasonable and necessary to protect the Employer's legitimate business interests.</p>

<h3>8. Severability</h3>
<p>If any restriction is held unenforceable, the remaining restrictions continue in full force. The court may modify unenforceable restrictions to the minimum extent necessary.</p>

<h3>9. Remedies</h3>
<p>9.1. The Employer may seek injunctive relief for breach of this Agreement.</p>
<p>9.2. The Employee shall indemnify the Employer against losses arising from breach.</p>

<h3>10. Governing Law</h3>
<p>This Agreement is governed by the <strong>Laws of Kenya</strong>. Disputes shall be referred to the <strong>Employment and Labour Relations Court</strong>.</p>

<h3>11. Entire Agreement</h3>
<p>This Agreement constitutes the understanding between the Parties.</p>

<h3>12. Amendments</h3>
<p>Written agreement required.</p>

<h3>13. Notices</h3>
<p>In writing to addresses in the MOU header.</p>`,
        },
      },
    ],
  },
];
