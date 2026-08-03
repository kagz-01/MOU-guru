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
      {
        id: "agri-finance",
        title: "Supply Chain Finance Agreement",
        description:
          "Financing support for farmers, buyers and warehousing operators.",
        icon: "💰",
        data: {
          title: "Agricultural Supply Chain Finance Agreement",
          description:
            "This Agreement establishes financing terms for eligible agricultural produce and supply chain participants, including advance payments, warehouse receipts, and repayment milestones.",
          content_html: `<h2>Agricultural Supply Chain Finance Agreement</h2>
  <p>This Agreement governs the provision of working capital finance to the Supplier through the Agent and the off-taker.</p>
  <h3>1. Purpose</h3>
  <p>To provide financing for purchase, storage and delivery of agricultural commodities under agreed commercial terms.</p>
  <h3>2. Financing</h3>
  <p>The Financier will advance funds upon receipt of approved warehouse receipts and delivery notices.</p>
  <h3>3. Repayment</h3>
  <p>Repayment is due within 90 days of delivery and acceptance by the Buyer.</p>
  <h3>4. Security</h3>
  <p>Funds are secured by the goods in storage and the receivables arising from the supply contract.</p>
  `,
          renewal_terms:
            "The facility may be reviewed and renewed annually upon satisfactory performance and compliance.",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            renewal_terms: true,
          },
        },
      },
      {
        id: "agri-jv",
        title: "Processing Joint Venture",
        description:
          "Joint partnership for agro-processing, quality control and marketing.",
        icon: "🏭",
        data: {
          title: "Agricultural Processing Joint Venture Agreement",
          description:
            "This Joint Venture Agreement creates a collaboration between the Parties to develop, finance and operate a processing facility for agricultural products.",
          content_html:
            `<h2>Agricultural Processing Joint Venture Agreement</h2>
  <p>This Agreement sets out the roles, contributions and governance of the Joint Venture between the Parties.</p>
  <h3>1. Objective</h3>
  <p>To process raw agricultural inputs into value-added products for domestic and export markets.</p>
  <h3>2. Contributions</h3>
  <p>Each Party contributes capital, land, equipment or operational expertise as described in Annex A.</p>
  <h3>3. Management</h3>
  <p>The Joint Venture is governed by a management committee with equal representation.</p>
  `,
          ip_terms:
            "Any intellectual property developed in the joint facility belongs to the Joint Venture unless otherwise agreed.",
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
      {
        id: "chama-loan",
        title: "Chama Loan Allocation",
        description: "Formal rules for applying group savings to member loans.",
        icon: "📈",
        data: {
          title: "Chama Loan Allocation Agreement",
          description:
            "This Agreement sets out the policies and repayment terms for loans issued from Chama savings to eligible members.",
          content_html: `<h2>Chama Loan Allocation Agreement</h2>
  <p>The Chama agrees to advance loans to members under the conditions described in this Agreement.</p>
  <h3>1. Eligibility</h3>
  <p>Members must be in good standing and meet the contribution history requirements detailed in Annex A.</p>
  <h3>2. Repayment</h3>
  <p>Loans are repaid through scheduled contributions and may be accelerated by voluntary top-up payments.</p>
  `,
          renewal_terms:
            "Loan terms may be reviewed every 12 months by the Chama management committee.",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            renewal_terms: true,
          },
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
          description:
            "This Agreement governs the purchase and shared ownership of assets acquired by the Chama for collective use.",
          content_html: `<h2>Chama Asset Acquisition Agreement</h2>
  <p>This Agreement defines the process, financing and management of assets purchased by the Chama.</p>
  <h3>1. Asset Details</h3>
  <p>Assets are described in Annex A and are held in trust for the Chama members.</p>
  <h3>2. Use & Maintenance</h3>
  <p>The Chama will establish usage schedules, maintenance responsibilities and cost-sharing arrangements.</p>
  `,
          confidentiality: true,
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
      {
        id: "sme-consulting",
        title: "Consulting Services Agreement",
        description: "Independent adviser engagement terms.",
        icon: "🧑‍💼",
        data: {
          title: "Consulting Services Agreement",
          description:
            "This Agreement governs the provision of consulting services by the Consultant to the Client, including fees, deliverables, and confidentiality.",
          content_html: `<h2>Consulting Services Agreement</h2>
  <p>The Consultant agrees to provide the Services described in Annex A to the Client for the agreed Fees.</p>
  <h3>1. Scope of Services</h3>
  <p>Services are defined in Annex A and may be amended by mutual written agreement.</p>
  <h3>2. Fees & Expenses</h3>
  <p>The Client shall pay the Consultant according to the schedule in Annex B.</p>
  `,
          confidentiality: true,
          binding_metadata: { ...defaultBinding, description: true },
        },
      },
      {
        id: "sme-subscription",
        title: "Subscription Services Agreement",
        description: "Recurring software or managed services contract.",
        icon: "📦",
        data: {
          title: "Subscription Services Agreement",
          description:
            "The Provider will make the Services available on a subscription basis, subject to uptime commitments, usage limits, and renewal terms.",
          content_html: `<h2>Subscription Services Agreement</h2>
  <p>This Agreement sets out the terms under which the Provider delivers subscription-based services to the Subscriber.</p>
  <h3>1. Service Access</h3>
  <p>The Subscriber will receive access to the Services as described in Annex A.</p>
  <h3>2. Renewal & Termination</h3>
  <p>The Agreement renews automatically unless terminated with 30 days notice.</p>
  `,
          renewal_terms:
            "The Agreement will renew automatically for successive periods unless either Party gives notice 30 days before the renewal date.",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            renewal_terms: true,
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
      {
        id: "gov-interagency",
        title: "Inter-Agency Collaboration",
        description:
          "Defines roles for public sector partners on shared initiatives.",
        icon: "🤝",
        data: {
          title: "Inter-Agency Collaboration MOU",
          description:
            "This MOU sets out the shared objectives and delivery roles for Government agencies collaborating on a joint public sector program.",
          content_html: `<h2>Inter-Agency Collaboration MOU</h2>
  <p>This MOU identifies the responsibilities of each agency, coordination mechanisms, and reporting obligations.</p>
  <h3>1. Objectives</h3>
  <p>The agencies agree to collaborate on the Program described in Annex A.</p>
  <h3>2. Governance</h3>
  <p>Coordination will be managed through a steering committee with representatives from each agency.</p>
  `,
          termination_clause:
            "Any party may withdraw from the collaboration with 60 days written notice, subject to completion of in-flight commitments.",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            termination_clause: true,
          },
        },
      },
      {
        id: "gov-service",
        title: "Public Service Delivery Agreement",
        description: "For outsourced service delivery or joint operations.",
        icon: "🛠️",
        data: {
          title: "Public Service Delivery Agreement",
          description:
            "This Agreement governs the provision of services by a third party on behalf of a public institution, including performance metrics and accountability.",
          content_html: `<h2>Public Service Delivery Agreement</h2>
  <p>This Agreement defines services, performance standards, and reporting requirements for the Provider and the Public Entity.</p>
  <h3>1. Services</h3>
  <p>Services are described in Annex A and must meet the standards in Annex B.</p>
  <h3>2. Monitoring</h3>
  <p>Service delivery will be monitored by the Public Entity according to the metrics in Annex C.</p>
  `,
          renewal_terms:
            "The Agreement may be renewed by mutual consent upon review of service performance and compliance.",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            renewal_terms: true,
          },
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
          description:
            "This Protocol defines grant administration, disbursement oversight and performance reporting for public funds awarded to implementing partners.",
          content_html: `<h2>Public Grant Management Protocol</h2>
  <p>This Protocol establishes responsibilities for managing grant funds, reporting outcomes, and ensuring compliance with donor or public sector requirements.</p>
  <h3>1. Grant Purpose</h3>
  <p>The grant shall be used solely for the Project described in Annex A.</p>
  <h3>2. Compliance & Reporting</h3>
  <p>The Grantee will submit progress and financial reports as outlined in Annex B.</p>
  `,
          confidentiality: true,
          binding_metadata: { ...defaultBinding, description: true },
        },
      },
    ],
  },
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
          description:
            "This MOU sets out the strategic collaboration between the School and the Partner to deliver co-curricular programs, student mentoring, and shared facilities.",
          content_html: `<h2>School Partnership Memorandum of Understanding</h2>
  <p>This MOU establishes cooperation between the School and the Partner for the delivery of educational support services and enrichment activities.</p>
  <h3>1. Purpose</h3>
  <p>To support student learning, teacher development and school improvement through shared resources and program delivery.</p>
  <h3>2. Responsibilities</h3>
  <p>The Partner will provide trainers, materials, and logistical support. The School will provide access to learners, facilities, and administrative coordination.</p>
  `,
          confidentiality: true,
          renewal_terms:
            "The partnership may be renewed annually by written agreement based on a joint review of program outcomes.",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            confidentiality: true,
            renewal_terms: true,
          },
        },
      },
      {
        id: "edu-training",
        title: "Teacher Training Collaboration",
        description:
          "Define delivery, attendance, and certification obligations.",
        icon: "🎓",
        data: {
          title: "Teacher Training Collaboration Agreement",
          description:
            "This Agreement defines the roles of the training provider and the educational institution in delivering professional development for teachers.",
          content_html: `<h2>Teacher Training Collaboration Agreement</h2>
  <p>The Parties agree to collaborate on delivering a teacher training program designed to improve instructional quality and curriculum delivery.</p>
  <h3>1. Training Program</h3>
  <p>The program scope, schedule and participant criteria are set out in Annex A.</p>
  <h3>2. Certification</h3>
  <p>Participants who meet the attendance and assessment requirements will receive a certificate as defined in Annex B.</p>
  `,
          renewal_terms:
            "This Agreement may be extended for additional cohorts upon mutual written consent.",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            renewal_terms: true,
          },
        },
      },
      {
        id: "edu-edtech",
        title: "EdTech Deployment Agreement",
        description: "Implementation terms for digital learning platforms.",
        icon: "💻",
        data: {
          title: "Educational Technology Deployment Agreement",
          description:
            "This Agreement governs the provision, support and use of an EdTech platform by the Institution and the Vendor.",
          content_html: `<h2>Educational Technology Deployment Agreement</h2>
  <p>This Agreement defines the deployment of digital learning tools, support obligations, and data governance requirements.</p>
  <h3>1. Deployment</h3>
  <p>The Vendor will install, configure and provide access to the Platform as described in Annex A.</p>
  <h3>2. Support</h3>
  <p>The Vendor will provide technical support, training and updates for the Platform during the Support Period.</p>
  `,
          governing_law: "Laws of Kenya",
          confidentiality: true,
          binding_metadata: {
            ...defaultBinding,
            description: true,
            confidentiality: true,
            governing_law: true,
          },
        },
      },
      {
        id: "edu-research",
        title: "Research Collaboration MOU",
        description:
          "Cooperative research, data sharing and intellectual property.",
        icon: "🔬",
        data: {
          title: "Research Collaboration Memorandum of Understanding",
          description:
            "This MOU sets out the joint research objectives, data sharing protocols and publication rights for collaborating institutions.",
          content_html:
            `<h2>Research Collaboration Memorandum of Understanding</h2>
  <p>This MOU defines how the Parties will work together on research, share resources, and protect intellectual property.</p>
  <h3>1. Objectives</h3>
  <p>The Parties will pursue the research described in Annex A and contribute expertise as outlined in Annex B.</p>
  <h3>2. Publications</h3>
  <p>Publication rights and authorship will be agreed in writing before submission.</p>
  `,
          ip_terms:
            "Intellectual property rights shall be owned as agreed in Annex C and may be licensed between the Parties for non-exclusive use.",
          binding_metadata: {
            ...defaultBinding,
            description: true,
            ip_terms: true,
          },
        },
      },
    ],
  },
];
