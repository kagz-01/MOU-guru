// backend/utils/templates.ts

export type MouFormData = {
  reference_no: string;
  title: string;
  start_date: string;
  end_date: string;
  description: string;
  governing_law: string;
  confidentiality: boolean;
  ip_terms: string;
  renewal_terms: string;
  termination_clause: string;
  owning_department_id: number;
  binding_metadata: Record<string, boolean>;
  content_html?: string;
  source_template_id?: string;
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
  description: "",
  governing_law: "Laws of Kenya",
  confidentiality: false,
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
  {
    id: "agribusiness",
    title: "Agribusiness",
    description: "Supply chain, cooperatives, and farming agreements.",
    templates: [
      {
        id: "agri-offtake",
        title: "Produce Offtake Agreement",
        description:
          "Standardized buyer/farmer commitments with yield pricing.",
        icon: "🚜",
        data: {
          title: "Produce Offtake Agreement",
          description:
            "This Agreement governs the commercial supply of agricultural produce between the Producer and the Buyer. The Buyer agrees to purchase the agreed quota at the pre-negotiated rate.",
          governing_law: "Laws of Kenya",
          termination_clause:
            "Either party may terminate upon 30 days written notice if the other party breaches material terms (e.g. failing to meet quality standards or payment schedules).",
          binding_metadata: { ...defaultBinding, description: true },
        },
      },
      {
        id: "agri-leasing",
        title: "Equipment Leasing",
        description: "For sharing tractors or processing machinery.",
        icon: "⚙️",
        data: {
          title: "Agricultural Equipment Leasing Agreement",
          description:
            "This Agreement outlines the terms under which the Lessor provides agricultural machinery to the Lessee for the specified duration.",
          ip_terms:
            "All modifications to the equipment remain the property of the Lessor.",
          binding_metadata: { ...defaultBinding, description: true },
        },
      },
    ],
  },
  {
    id: "chamas",
    title: "Chamas & Community",
    description: "Savings groups, investment syndicates, and micro-lending.",
    templates: [
      {
        id: "chama-constitution",
        title: "Chama Constitution",
        description: "Defines contribution rules, penalties, and leadership.",
        icon: "🤝",
        data: {
          title: "Chama Operating Protocol",
          description:
            "This Protocol serves as the binding constitution for the Chama. It defines mandatory monthly contributions, meeting quorums, and default penalties.",
          termination_clause:
            "A member may exit the Chama by providing 60 days notice. Their aggregate contributions will be refunded minus any outstanding fines or loan balances.",
          confidentiality: true,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            termination_clause: true,
          },
        },
      },
      {
        id: "chama-syndicate",
        title: "Investment Syndicate",
        description: "Short-term agreements for buying real estate jointly.",
        icon: "🏢",
        data: {
          title: "Joint Investment Syndicate MOU",
          description:
            "This MOU establishes a Special Purpose Vehicle (SPV) among the undersigned for the purpose of acquiring, holding, or developing specific real estate assets.",
          binding_metadata: { ...defaultBinding, description: true },
        },
      },
    ],
  },
  {
    id: "sme",
    title: "SMEs & Freelancers",
    description: "B2B partnerships, SLAs, and NDAs.",
    templates: [
      {
        id: "sme-sla",
        title: "Service Level Agreement",
        description: "Clean, basic scope-of-work agreements.",
        icon: "💼",
        data: {
          title: "Service Level Agreement (SLA)",
          description:
            "The Service Provider shall deliver the services outlined in Annex A to the Client, adhering to the specified quality standards and delivery timelines.",
          renewal_terms:
            "This SLA automatically renews for successive 1-year periods unless written notice of non-renewal is provided 30 days prior to expiration.",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            renewal_terms: true,
          },
        },
      },
      {
        id: "sme-nda",
        title: "Non-Disclosure Agreement",
        description: "Protect intellectual property before deep partnerships.",
        icon: "🔒",
        data: {
          title: "Mutual Non-Disclosure Agreement (NDA)",
          description:
            "The Parties agree to exchange Confidential Information for the purpose of exploring a potential business relationship. Neither Party shall disclose this information to unauthorized third parties.",
          ip_terms:
            "No intellectual property rights are granted or implied by the disclosure of Confidential Information under this Agreement.",
          confidentiality: true,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            ip_terms: true,
          },
        },
      },
    ],
  },
  {
    id: "govt",
    title: "Government & Public",
    description: "PPPs and inter-agency frameworks.",
    templates: [
      {
        id: "gov-ppp",
        title: "Public-Private Partnership",
        description: "Standardized PPP framework for county development.",
        icon: "🏛️",
        data: {
          title: "Public-Private Partnership (PPP) Framework",
          description:
            "This Framework governs the partnership between the County Government and the Private Entity for the execution of the specified infrastructure or service delivery project.",
          governing_law: "Public Private Partnerships Act, Laws of Kenya",
          binding_metadata: { ...defaultBinding, description: true },
        },
      },
    ],
  },
  {
    id: "education",
    title: "Universities & Research",
    description: "Research partnerships and student exchanges.",
    templates: [
      {
        id: "edu-placement",
        title: "Student Attachment MOU",
        description:
          "Between the university and corporate attachment providers.",
        icon: "🎓",
        data: {
          title: "Student Industrial Attachment Protocol",
          description:
            "This Protocol establishes an industrial attachment program where the Host Organization will provide practical training opportunities to students of the Institution.",
          confidentiality: true,
          binding_metadata: { ...defaultBinding, description: true },
        },
      },
    ],
  },
  {
    id: "ngo",
    title: "NGOs & Non-Profits",
    description: "Funding agreements and strategic partnerships.",
    templates: [
      {
        id: "ngo-funder",
        title: "Funder Disbursement Protocol",
        description:
          "Standardized milestones for releasing tranches of funding.",
        icon: "🌍",
        data: {
          title: "Grant Disbursement & Compliance Protocol",
          description:
            "This Protocol governs the disbursement of grant funds to the Implementing Partner, subject to the successful completion of verified project milestones.",
          termination_clause:
            "The Funder reserves the right to suspend or terminate disbursements immediately upon discovery of misappropriation of funds or failure to submit required audit reports.",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            termination_clause: true,
          },
        },
      },
    ],
  },
];
