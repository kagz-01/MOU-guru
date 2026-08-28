// backend/utils/agreement_fields.ts
// Dynamic field configurations per agreement type
// Defines which fields appear, their order, and contextual options

export interface FieldConfig {
  name: string;
  label: string;
  type: "text" | "textarea" | "select" | "date" | "checkbox" | "number";
  placeholder?: string;
  required?: boolean;
  bindingField?: string;
  options?: { value: string; label: string }[];
  description?: string;
  step: number;
}

export interface AgreementTypeConfig {
  id: string;
  label: string;
  icon: string;
  description: string;
  defaultConfidentiality: boolean;
  defaultBinding: Record<string, boolean>;
  fields: FieldConfig[];
}

export const AGREEMENT_TYPE_CONFIGS: Record<string, AgreementTypeConfig> = {
  NDA: {
    id: "NDA",
    label: "Non-Disclosure Agreement",
    icon: "🔒",
    description: "Protect confidential information before deep partnerships",
    defaultConfidentiality: true,
    defaultBinding: {
      description: true,
      governing_law: true,
      ip_terms: true,
      renewal_terms: false,
      termination_clause: true,
    },
    fields: [
      {
        name: "description",
        label: "Scope of Confidentiality",
        type: "textarea",
        placeholder: "Define what information is considered confidential...",
        required: true,
        bindingField: "description",
        step: 2,
      },
      {
        name: "confidentiality_duration",
        label: "Confidentiality Duration",
        type: "select",
        options: [
          { value: "1 year", label: "1 Year" },
          { value: "2 years", label: "2 Years" },
          { value: "3 years", label: "3 Years" },
          { value: "5 years", label: "5 Years" },
          { value: "Indefinite", label: "Indefinite" },
        ],
        placeholder: "Select duration",
        step: 2,
      },
      {
        name: "non_compete",
        label: "Non-Compete Clause",
        type: "checkbox",
        description:
          "Restrict the receiving party from competing during the NDA period",
        step: 3,
      },
      {
        name: "non_solicitation",
        label: "Non-Solicitation Clause",
        type: "checkbox",
        description: "Restrict poaching of employees or clients",
        step: 3,
      },
      {
        name: "ip_terms",
        label: "IP Rights",
        type: "textarea",
        placeholder: "Define ownership of IP shared during the relationship...",
        bindingField: "ip_terms",
        step: 3,
      },
      {
        name: "governing_law",
        label: "Governing Law",
        type: "text",
        placeholder: "e.g. Laws of Kenya",
        required: true,
        bindingField: "governing_law",
        step: 2,
      },
      {
        name: "termination_clause",
        label: "Termination Terms",
        type: "text",
        placeholder: "e.g. 30 days written notice",
        bindingField: "termination_clause",
        step: 3,
      },
    ],
  },
  "Service Agreement": {
    id: "Service Agreement",
    label: "Service Level Agreement",
    icon: "💼",
    description: "Define service standards, SLAs, and payment terms",
    defaultConfidentiality: false,
    defaultBinding: {
      description: true,
      governing_law: true,
      ip_terms: false,
      renewal_terms: true,
      termination_clause: true,
    },
    fields: [
      {
        name: "description",
        label: "Scope of Services",
        type: "textarea",
        placeholder: "Describe the services to be provided...",
        required: true,
        bindingField: "description",
        step: 2,
      },
      {
        name: "sla_metrics",
        label: "Service Level Metrics",
        type: "textarea",
        placeholder: "Define uptime, response time, resolution time targets...",
        description: "Specific measurable service commitments",
        step: 2,
      },
      {
        name: "payment_terms",
        label: "Payment Terms",
        type: "select",
        options: [
          { value: "Net 30", label: "Net 30" },
          { value: "Net 60", label: "Net 60" },
          { value: "Milestone-based", label: "Milestone-based" },
          { value: "Monthly", label: "Monthly Retainer" },
          { value: "Annual", label: "Annual" },
        ],
        placeholder: "Select payment terms",
        step: 2,
      },
      {
        name: "renewal_terms",
        label: "Renewal Terms",
        type: "text",
        placeholder: "e.g. Auto-renews annually unless 30 days notice",
        bindingField: "renewal_terms",
        step: 3,
      },
      {
        name: "termination_clause",
        label: "Termination Terms",
        type: "text",
        placeholder: "e.g. 30 days notice for material breach",
        bindingField: "termination_clause",
        step: 3,
      },
      {
        name: "governing_law",
        label: "Governing Law",
        type: "text",
        placeholder: "e.g. Laws of Kenya",
        required: true,
        bindingField: "governing_law",
        step: 3,
      },
    ],
  },
  "Joint Venture": {
    id: "Joint Venture",
    label: "Joint Venture",
    icon: "🤝",
    description: "Equity split, governance, and capital contributions",
    defaultConfidentiality: true,
    defaultBinding: {
      description: true,
      governing_law: true,
      ip_terms: true,
      renewal_terms: false,
      termination_clause: true,
    },
    fields: [
      {
        name: "description",
        label: "Joint Venture Purpose",
        type: "textarea",
        placeholder: "Describe the business venture and objectives...",
        required: true,
        bindingField: "description",
        step: 2,
      },
      {
        name: "equity_split",
        label: "Equity Split (%)",
        type: "text",
        placeholder: "e.g. 60/40 or 50/50",
        description: "How ownership is divided between parties",
        step: 2,
      },
      {
        name: "capital_contributions",
        label: "Capital Contributions",
        type: "textarea",
        placeholder:
          "Define each party's capital, assets, or resource contributions...",
        step: 2,
      },
      {
        name: "governance_structure",
        label: "Governance Structure",
        type: "select",
        options: [
          { value: "Equal Management", label: "Equal Management Committee" },
          { value: "Majority Vote", label: "Majority Vote" },
          { value: "Managing Partner", label: "Managing Partner" },
          { value: "Board of Directors", label: "Board of Directors" },
        ],
        placeholder: "Select governance model",
        step: 3,
      },
      {
        name: "ip_terms",
        label: "IP Ownership",
        type: "textarea",
        placeholder: "Define ownership of jointly developed IP...",
        bindingField: "ip_terms",
        step: 3,
      },
      {
        name: "termination_clause",
        label: "Exit Terms",
        type: "text",
        placeholder: "e.g. 90 days notice, buyout provisions",
        bindingField: "termination_clause",
        step: 3,
      },
      {
        name: "governing_law",
        label: "Governing Law",
        type: "text",
        placeholder: "e.g. Laws of Kenya",
        required: true,
        bindingField: "governing_law",
        step: 3,
      },
    ],
  },
  "Supply Agreement": {
    id: "Supply Agreement",
    label: "Supply Agreement",
    icon: "📦",
    description: "Delivery terms, quality standards, volume commitments",
    defaultConfidentiality: false,
    defaultBinding: {
      description: true,
      governing_law: true,
      ip_terms: false,
      renewal_terms: false,
      termination_clause: true,
    },
    fields: [
      {
        name: "description",
        label: "Goods Description",
        type: "textarea",
        placeholder: "Describe the products/goods to be supplied...",
        required: true,
        bindingField: "description",
        step: 2,
      },
      {
        name: "delivery_terms",
        label: "Delivery Terms",
        type: "select",
        options: [
          { value: "FOB", label: "FOB (Free on Board)" },
          { value: "CIF", label: "CIF (Cost, Insurance, Freight)" },
          { value: "DAP", label: "DAP (Delivered at Place)" },
          { value: "EXW", label: "EXW (Ex Works)" },
        ],
        placeholder: "Select delivery terms",
        step: 2,
      },
      {
        name: "quality_standards",
        label: "Quality Standards",
        type: "textarea",
        placeholder:
          "Define quality requirements, certifications, inspection procedures...",
        step: 2,
      },
      {
        name: "volume_commitments",
        label: "Volume Commitments",
        type: "text",
        placeholder: "e.g. Minimum 1000 units/month, maximum 5000 units/month",
        step: 3,
      },
      {
        name: "termination_clause",
        label: "Termination Terms",
        type: "text",
        placeholder: "e.g. 30 days notice for material breach",
        bindingField: "termination_clause",
        step: 3,
      },
      {
        name: "governing_law",
        label: "Governing Law",
        type: "text",
        placeholder: "e.g. Laws of Kenya",
        required: true,
        bindingField: "governing_law",
        step: 3,
      },
    ],
  },
  "Partnership Agreement": {
    id: "Partnership Agreement",
    label: "Partnership Agreement",
    icon: "🏛️",
    description: "Profit sharing, decision making, dispute resolution",
    defaultConfidentiality: true,
    defaultBinding: {
      description: true,
      governing_law: true,
      ip_terms: false,
      renewal_terms: true,
      termination_clause: true,
    },
    fields: [
      {
        name: "description",
        label: "Partnership Purpose",
        type: "textarea",
        placeholder: "Describe the nature and purpose of the partnership...",
        required: true,
        bindingField: "description",
        step: 2,
      },
      {
        name: "profit_sharing",
        label: "Profit Sharing",
        type: "text",
        placeholder: "e.g. Equal split, or based on capital contribution ratio",
        description: "How profits and losses are distributed",
        step: 2,
      },
      {
        name: "decision_making",
        label: "Decision Making",
        type: "select",
        options: [
          { value: "Unanimous", label: "Unanimous Consent Required" },
          { value: "Majority", label: "Majority Vote" },
          { value: "Managing Partner", label: "Managing Partner Decides" },
        ],
        placeholder: "Select decision-making model",
        step: 3,
      },
      {
        name: "dispute_resolution",
        label: "Dispute Resolution",
        type: "select",
        options: [
          { value: "Mediation", label: "Mediation First" },
          { value: "Arbitration", label: "Binding Arbitration" },
          { value: "Litigation", label: "Court Litigation" },
          {
            value: "Mediation-Arbitration",
            label: "Mediation then Arbitration",
          },
        ],
        placeholder: "Select dispute resolution method",
        step: 3,
      },
      {
        name: "renewal_terms",
        label: "Term & Renewal",
        type: "text",
        placeholder: "e.g. 5-year initial term, auto-renews for 2-year periods",
        bindingField: "renewal_terms",
        step: 3,
      },
      {
        name: "termination_clause",
        label: "Exit Terms",
        type: "text",
        placeholder: "e.g. 90 days notice, buyout provisions",
        bindingField: "termination_clause",
        step: 3,
      },
      {
        name: "governing_law",
        label: "Governing Law",
        type: "text",
        placeholder: "e.g. Partnership Act, Laws of Kenya",
        required: true,
        bindingField: "governing_law",
        step: 3,
      },
    ],
  },
  "Employment Agreement": {
    id: "Employment Agreement",
    label: "Employment Agreement",
    icon: "👔",
    description: "Job terms, compensation, benefits, and exit provisions",
    defaultConfidentiality: false,
    defaultBinding: {
      description: true,
      governing_law: true,
      ip_terms: false,
      renewal_terms: false,
      termination_clause: true,
    },
    fields: [
      {
        name: "description",
        label: "Position & Duties",
        type: "textarea",
        placeholder: "Describe the role, responsibilities, and reporting structure...",
        required: true,
        bindingField: "description",
        step: 2,
      },
      {
        name: "job_title",
        label: "Job Title",
        type: "text",
        placeholder: "e.g. Senior Software Engineer",
        step: 2,
      },
      {
        name: "employment_type",
        label: "Employment Type",
        type: "select",
        options: [
          { value: "Permanent", label: "Permanent" },
          { value: "Contract", label: "Fixed-Term Contract" },
          { value: "Internship", label: "Internship" },
          { value: "Consultancy", label: "Consultancy" },
        ],
        placeholder: "Select employment type",
        step: 2,
      },
      {
        name: "salary_range",
        label: "Compensation",
        type: "text",
        placeholder: "e.g. KES 150,000 - 200,000 per month",
        description: "Salary range and payment frequency",
        step: 3,
      },
      {
        name: "benefits",
        label: "Benefits",
        type: "textarea",
        placeholder: "e.g. Medical insurance, pension, annual leave days...",
        step: 3,
      },
      {
        name: "probation_period",
        label: "Probation Period",
        type: "select",
        options: [
          { value: "3 months", label: "3 Months" },
          { value: "6 months", label: "6 Months" },
          { value: "None", label: "No Probation" },
        ],
        placeholder: "Select probation period",
        step: 3,
      },
      {
        name: "notice_period",
        label: "Notice Period",
        type: "select",
        options: [
          { value: "1 week", label: "1 Week" },
          { value: "1 month", label: "1 Month" },
          { value: "2 months", label: "2 Months" },
          { value: "3 months", label: "3 Months" },
        ],
        placeholder: "Select notice period",
        step: 3,
      },
      {
        name: "non_compete",
        label: "Non-Compete Clause",
        type: "checkbox",
        description: "Restrict the employee from competing after termination",
        step: 3,
      },
      {
        name: "governing_law",
        label: "Governing Law",
        type: "text",
        placeholder: "e.g. Employment Act, Laws of Kenya",
        required: true,
        bindingField: "governing_law",
        step: 2,
      },
    ],
  },
  "Licensing Agreement": {
    id: "Licensing Agreement",
    label: "Licensing Agreement",
    icon: "📜",
    description: "License scope, royalties, territory, and IP usage rights",
    defaultConfidentiality: false,
    defaultBinding: {
      description: true,
      governing_law: true,
      ip_terms: true,
      renewal_terms: false,
      termination_clause: true,
    },
    fields: [
      {
        name: "description",
        label: "Licensed IP Description",
        type: "textarea",
        placeholder: "Describe the intellectual property being licensed...",
        required: true,
        bindingField: "description",
        step: 2,
      },
      {
        name: "license_scope",
        label: "License Scope",
        type: "select",
        options: [
          { value: "Exclusive", label: "Exclusive License" },
          { value: "Non-Exclusive", label: "Non-Exclusive License" },
          { value: "Sole", label: "Sole License" },
        ],
        placeholder: "Select license type",
        step: 2,
      },
      {
        name: "territory",
        label: "Territory",
        type: "text",
        placeholder: "e.g. Kenya, East Africa, Worldwide",
        description: "Geographic scope of the license",
        step: 2,
      },
      {
        name: "royalty_terms",
        label: "Royalty Terms",
        type: "textarea",
        placeholder: "Define royalty rates, payment schedule, minimum guarantees...",
        step: 3,
      },
      {
        name: "sublicensing_allowed",
        label: "Sublicensing Allowed",
        type: "checkbox",
        description: "Whether the licensee can grant sub-licenses to third parties",
        step: 3,
      },
      {
        name: "quality_control",
        label: "Quality Control",
        type: "textarea",
        placeholder: "Define quality standards the licensor requires for licensed products...",
        step: 3,
      },
      {
        name: "governing_law",
        label: "Governing Law",
        type: "text",
        placeholder: "e.g. Industrial Property Act, Laws of Kenya",
        required: true,
        bindingField: "governing_law",
        step: 2,
      },
    ],
  },
  "Research Collaboration": {
    id: "Research Collaboration",
    label: "Research Collaboration",
    icon: "🔬",
    description: "Research scope, funding, IP ownership, and publication rights",
    defaultConfidentiality: true,
    defaultBinding: {
      description: true,
      governing_law: true,
      ip_terms: true,
      renewal_terms: false,
      termination_clause: true,
    },
    fields: [
      {
        name: "description",
        label: "Research Objective",
        type: "textarea",
        placeholder: "Describe the research goals, methodology, and expected outcomes...",
        required: true,
        bindingField: "description",
        step: 2,
      },
      {
        name: "research_area",
        label: "Research Area",
        type: "text",
        placeholder: "e.g. AI for agriculture, renewable energy, public health",
        step: 2,
      },
      {
        name: "funding_source",
        label: "Funding Source",
        type: "select",
        options: [
          { value: "Joint", label: "Jointly Funded" },
          { value: "Party A", label: "Funded by Party A" },
          { value: "Party B", label: "Funded by Party B" },
          { value: "External Grant", label: "External Grant" },
        ],
        placeholder: "Select funding arrangement",
        step: 2,
      },
      {
        name: "ip_ownership",
        label: "IP Ownership",
        type: "select",
        options: [
          { value: "Joint", label: "Jointly Owned" },
          { value: "Institutional", label: "Institutional Ownership" },
          { value: "Researcher", label: "Researcher Ownership" },
        ],
        placeholder: "Select IP ownership model",
        step: 3,
      },
      {
        name: "publication_rights",
        label: "Publication Rights",
        type: "textarea",
        placeholder: "Define terms for publishing research findings...",
        step: 3,
      },
      {
        name: "data_sharing_terms",
        label: "Data Sharing Terms",
        type: "textarea",
        placeholder: "Define how research data will be shared, stored, and accessed...",
        step: 3,
      },
      {
        name: "ethics_compliance",
        label: "Ethics Compliance Required",
        type: "checkbox",
        description: "Require institutional ethics board approval before research begins",
        step: 3,
      },
      {
        name: "governing_law",
        label: "Governing Law",
        type: "text",
        placeholder: "e.g. Laws of Kenya",
        required: true,
        bindingField: "governing_law",
        step: 2,
      },
    ],
  },
  "Government/PPP": {
    id: "Government/PPP",
    label: "Government / PPP",
    icon: "⚖️",
    description: "Public sector compliance, procurement, and transparency requirements",
    defaultConfidentiality: false,
    defaultBinding: {
      description: true,
      governing_law: true,
      ip_terms: false,
      renewal_terms: false,
      termination_clause: true,
    },
    fields: [
      {
        name: "description",
        label: "Project Scope",
        type: "textarea",
        placeholder: "Describe the public-private partnership or government collaboration...",
        required: true,
        bindingField: "description",
        step: 2,
      },
      {
        name: "procurement_type",
        label: "Procurement Method",
        type: "select",
        options: [
          { value: "Open Tender", label: "Open Tender" },
          { value: "Restricted Tender", label: "Restricted Tender" },
          { value: "Direct Procurement", label: "Direct Procurement" },
          { value: "Request for Quotation", label: "Request for Quotation" },
        ],
        placeholder: "Select procurement method",
        step: 2,
      },
      {
        name: "compliance_requirements",
        label: "Compliance Requirements",
        type: "textarea",
        placeholder: "List regulatory compliance obligations (PPDA Act, Public Finance Act)...",
        step: 2,
      },
      {
        name: "public_interest_clause",
        label: "Public Interest Clause",
        type: "textarea",
        placeholder: "Define public interest provisions and community benefit requirements...",
        step: 3,
      },
      {
        name: "transparency_obligations",
        label: "Transparency Obligations",
        type: "textarea",
        placeholder: "Define reporting, disclosure, and audit requirements...",
        step: 3,
      },
      {
        name: "audit_rights",
        label: "Audit Rights",
        type: "textarea",
        placeholder: "e.g. Annual independent audit, Comptroller General access",
        step: 3,
      },
      {
        name: "governing_law",
        label: "Governing Law",
        type: "text",
        placeholder: "e.g. Public Procurement and Asset Disposal Act, Laws of Kenya",
        required: true,
        bindingField: "governing_law",
        step: 2,
      },
    ],
  },
  Other: {
    id: "Other",
    label: "Other Agreement",
    icon: "📄",
    description: "Custom agreement with all standard fields",
    defaultConfidentiality: false,
    defaultBinding: {
      description: false,
      governing_law: true,
      ip_terms: false,
      renewal_terms: false,
      termination_clause: true,
    },
    fields: [
      {
        name: "description",
        label: "Agreement Description",
        type: "textarea",
        placeholder: "Describe the purpose and scope of this agreement...",
        required: true,
        bindingField: "description",
        step: 2,
      },
      {
        name: "ip_terms",
        label: "IP Terms",
        type: "textarea",
        placeholder: "Define IP ownership and licensing terms...",
        bindingField: "ip_terms",
        step: 3,
      },
      {
        name: "renewal_terms",
        label: "Renewal Terms",
        type: "text",
        placeholder: "e.g. Auto-renews annually unless 30 days notice",
        bindingField: "renewal_terms",
        step: 3,
      },
      {
        name: "termination_clause",
        label: "Termination Terms",
        type: "text",
        placeholder: "e.g. 30 days written notice",
        bindingField: "termination_clause",
        step: 3,
      },
      {
        name: "governing_law",
        label: "Governing Law",
        type: "text",
        placeholder: "e.g. Laws of Kenya",
        required: true,
        bindingField: "governing_law",
        step: 2,
      },
    ],
  },
};

// Get step labels based on agreement type
export function getStepLabels(agreementType: string): string[] {
  const config = AGREEMENT_TYPE_CONFIGS[agreementType];
  const labels: string[] = ["Agreement Type", "Core Details"];

  if (!config) {
    labels.push("Details", "Review & Create");
    return labels;
  }

  const maxStep = Math.max(...config.fields.map((f) => f.step));

  if (agreementType === "NDA") {
    labels.push("Confidentiality Terms", "Restrictions & IP");
  } else if (agreementType === "Joint Venture") {
    labels.push("Structure & Equity", "Governance & IP");
  } else if (agreementType === "Service Agreement") {
    labels.push("Service Terms", "Renewal & Termination");
  } else if (agreementType === "Supply Agreement") {
    labels.push("Supply Terms", "Quality & Termination");
  } else if (agreementType === "Partnership Agreement") {
    labels.push("Partnership Terms", "Governance & Exit");
  } else if (agreementType === "Employment Agreement") {
    labels.push("Position & Type", "Compensation & Benefits");
  } else if (agreementType === "Licensing Agreement") {
    labels.push("License Terms", "Royalties & Territory");
  } else if (agreementType === "Research Collaboration") {
    labels.push("Research Terms", "IP & Publishing");
  } else if (agreementType === "Government/PPP") {
    labels.push("Regulatory Terms", "Compliance & Audit");
  } else {
    for (let i = 2; i <= maxStep; i++) {
      labels.push(`Details ${i - 1}`);
    }
  }

  labels.push("Review & Create");
  return labels;
}

// Get total steps for an agreement type
export function getTotalSteps(agreementType: string): number {
  const config = AGREEMENT_TYPE_CONFIGS[agreementType];
  if (!config) return 3;
  return Math.max(...config.fields.map((f) => f.step));
}

// Get fields for a specific step
export function getFieldsForStep(
  agreementType: string,
  step: number,
): FieldConfig[] {
  const config = AGREEMENT_TYPE_CONFIGS[agreementType];
  if (!config) return [];
  return config.fields.filter((f) => f.step === step);
}
