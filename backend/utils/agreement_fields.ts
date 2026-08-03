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
    labels.push("Details", "Review & Confirm");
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
  } else {
    for (let i = 2; i <= maxStep; i++) {
      labels.push(`Details ${i - 1}`);
    }
  }

  labels.push("Review & Confirm");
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
