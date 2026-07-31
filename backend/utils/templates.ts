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
          content_html: `<h2>Produce Offtake Agreement</h2>
  <p>This Produce Offtake Agreement (the "Agreement") is entered into between the Producer and the Buyer on the Effective Date.</p>
  <h3>1. Scope</h3>
  <p>The Producer agrees to deliver and the Buyer agrees to purchase the quantities and quality of produce specified in <strong>Annex A</strong>.</p>
  <h3>2. Pricing & Payment</h3>
  <p>Prices are as set in <strong>Annex B</strong>. Payments will be made within 30 days of delivery and acceptance.</p>
  <h3>3. Delivery & Acceptance</h3>
  <p>Delivery terms: DAP (Delivered at Place) as described in Annex A. Buyer shall inspect and accept or reject within 5 business days.</p>
  <h3>4. Warranties & Standards</h3>
  <p>Producer warrants that produce meets the quality standards specified. Failure to meet standards entitles Buyer to remedies in Annex C.</p>
  <h3>5. Termination</h3>
  <p>Either party may terminate for material breach with 30 days' notice if breach is not remedied.</p>
  `,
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
          content_html: `<h2>Agricultural Equipment Leasing Agreement</h2>
  <p>This Equipment Leasing Agreement sets out the terms on which the Lessor leases equipment to the Lessee.</p>
  <h3>1. Equipment</h3>
  <p>Details and condition of equipment are recorded in Annex A.</p>
  <h3>2. Lease Term & Fees</h3>
  <p>The lease commences on the Effective Date and continues for the Term. Lessee will pay fees as set out in Annex B.</p>
  <h3>3. Maintenance & Use</h3>
  <p>Lessee will operate equipment in accordance with manufacturer's instructions and perform routine maintenance.</p>
  `,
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
          content_html: `<h2>Joint Investment Syndicate MOU</h2>
  <p>This MOU records the parties' intention to form an SPV and the initial capital contributions, governance structure and exit mechanics.</p>
  <h3>1. Purpose</h3>
  <p>Form and manage the SPV for the acquisition and management of the Project.</p>
  `,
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
          content_html: `<h2>Mutual Non-Disclosure Agreement</h2>
  <p>This NDA governs the disclosure of Confidential Information between the Parties for the Purpose.</p>
  <h3>1. Definition</h3>
  <p>Confidential Information includes trade secrets, business plans, and technical data.</p>
  <h3>2. Obligations</h3>
  <p>Receiving Party shall not disclose Confidential Information except to its employees on a need-to-know basis and shall protect it with reasonable care.</p>
  `,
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
          content_html: `<h2>Public-Private Partnership (PPP) Framework</h2>
  <p>This Framework sets out roles, performance milestones and financing arrangements for the Project.</p>
  <h3>1. Parties</h3>
  <p>County Government and Private Entity.</p>
  <h3>2. Scope & Deliverables</h3>
  <p>Defined in Annex A with timelines and acceptance criteria.</p>
  `,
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
          content_html: `<h2>Student Industrial Attachment Protocol</h2>
  <p>Host Organization will provide supervised attachment to students for the period specified. Host agrees to provide a mentor and learning objectives.</p>
  `,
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
          content_html: `<h2>Grant Disbursement & Compliance Protocol</h2>
  <p>Funds will be disbursed in tranches upon submission and verification of milestone reports. Recipient will maintain audited accounts.</p>
  <h3>1. Reporting</h3>
  <p>Quarterly narrative and financial reports are required within 30 days after the period end.</p>
  `,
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
