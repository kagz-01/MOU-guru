import { execute } from "./connection.ts";
import {
  DEMO_PREVIEW_EMAIL,
  DEMO_PREVIEW_TENANT_ID,
  DEMO_PREVIEW_USER_ID,
} from "../utils/demo_preview.ts";

const DEPARTMENTS = {
  governance: "c2000000-0000-4000-8000-000000000001",
  partnerships: "c2000000-0000-4000-8000-000000000002",
  operations: "c2000000-0000-4000-8000-000000000003",
};

const USERS = {
  preview: DEMO_PREVIEW_USER_ID,
  operations: "b2000000-0000-4000-8000-000000000002",
  legal: "b2000000-0000-4000-8000-000000000003",
  partner: "b2000000-0000-4000-8000-000000000004",
};

const PARTIES = {
  institute: "d2000000-0000-4000-8000-000000000001",
  digital: "d2000000-0000-4000-8000-000000000002",
  university: "d2000000-0000-4000-8000-000000000003",
  health: "d2000000-0000-4000-8000-000000000004",
};

const MOUS = {
  research: "e2000000-0000-4000-8000-000000000001",
  services: "e2000000-0000-4000-8000-000000000002",
  exchange: "e2000000-0000-4000-8000-000000000003",
  archive: "e2000000-0000-4000-8000-000000000004",
};

const daysFromToday = (offset: number) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
};

async function seedDemoPreview() {
  if (Deno.env.get("MOCK_DB") === "true") {
    throw new Error("Cannot seed the demo preview while MOCK_DB=true.");
  }
  if (
    !Deno.env.get("DATABASE_URL")?.trim() &&
    !Deno.env.get("DB_HOST")?.trim()
  ) {
    throw new Error(
      "Cannot seed the demo preview without DATABASE_URL or DB_HOST.",
    );
  }

  await execute(
    `INSERT INTO tenants
      (tenant_id, name, organization_type, subscription_tier, billing_model,
       industry, country, contact_email, description, is_active)
     VALUES ($1, 'MOU-Guru Preview Workspace', 'Research & Innovation',
       'enterprise', 'free', 'Public Services', 'Kenya',
       'preview@mou-guru.example.invalid',
       'Synthetic sample workspace used for product previews.', true)
     ON CONFLICT (tenant_id) DO UPDATE SET
       name = EXCLUDED.name,
       description = EXCLUDED.description,
       is_active = true`,
    [DEMO_PREVIEW_TENANT_ID],
  );

  for (
    const [id, name, description] of [
      [
        DEPARTMENTS.governance,
        "Governance",
        "Approvals and agreement oversight",
      ],
      [
        DEPARTMENTS.partnerships,
        "Partnerships",
        "Research and institutional collaboration",
      ],
      [
        DEPARTMENTS.operations,
        "Operations",
        "Technology delivery and service management",
      ],
    ]
  ) {
    await execute(
      `INSERT INTO departments (department_id, tenant_id, name, description)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (department_id) DO NOTHING`,
      [id, DEMO_PREVIEW_TENANT_ID, name, description],
    );
  }

  const demoUsers = [
    [
      USERS.preview,
      DEMO_PREVIEW_EMAIL,
      "MOU-Guru Demo Visitor",
      "viewer",
      DEPARTMENTS.governance,
    ],
    [
      USERS.operations,
      "operations@sample.example.invalid",
      "Amara Njeri",
      "editor",
      DEPARTMENTS.operations,
    ],
    [
      USERS.legal,
      "legal@sample.example.invalid",
      "Daniel Otieno",
      "editor",
      DEPARTMENTS.governance,
    ],
    [
      USERS.partner,
      "liaison@sample.example.invalid",
      "Leila Hassan",
      "editor",
      DEPARTMENTS.partnerships,
    ],
  ];

  for (const [id, email, name, role, departmentId] of demoUsers) {
    await execute(
      `INSERT INTO app_users
        (user_id, email, full_name, role, tenant_id, department_id,
         is_active, password_hash, auth_provider)
       VALUES ($1, $2, $3, $4, $5, $6, true, NULL, 'demo')
       ON CONFLICT (user_id) DO NOTHING`,
      [id, email, name, role, DEMO_PREVIEW_TENANT_ID, departmentId],
    );
  }

  await execute(
    `INSERT INTO notification_preferences
      (user_id, email_enabled, sms_enabled, in_app_enabled, timezone)
     VALUES ($1, false, false, true, 'Africa/Nairobi')
     ON CONFLICT (user_id) DO NOTHING`,
    [USERS.preview],
  );

  const parties = [
    [
      PARTIES.institute,
      "Kijani Research Institute",
      "institution",
      "Demo District, Kenya",
    ],
    [
      PARTIES.digital,
      "Amani Digital Services",
      "company",
      "Innovation Park, Kenya",
    ],
    [
      PARTIES.university,
      "Mwangaza University",
      "institution",
      "Coastal Region, Kenya",
    ],
    [
      PARTIES.health,
      "Tana Community Health Network",
      "institution",
      "River County, Kenya",
    ],
  ];
  for (const [id, name, type, address] of parties) {
    await execute(
      `INSERT INTO parties (party_id, name, type, address, tenant_id)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (party_id) DO NOTHING`,
      [id, name, type, address, DEMO_PREVIEW_TENANT_ID],
    );
  }

  const contacts = [
    [
      "f2000000-0000-4000-8000-000000000001",
      PARTIES.institute,
      USERS.legal,
      "Daniel Otieno",
      "Director, Partnerships",
    ],
    [
      "f2000000-0000-4000-8000-000000000002",
      PARTIES.digital,
      USERS.operations,
      "Amara Njeri",
      "Service Delivery Lead",
    ],
    [
      "f2000000-0000-4000-8000-000000000003",
      PARTIES.university,
      USERS.partner,
      "Leila Hassan",
      "International Programs",
    ],
    [
      "f2000000-0000-4000-8000-000000000004",
      PARTIES.health,
      USERS.partner,
      "Leila Hassan",
      "Program Liaison",
    ],
  ];
  for (const [id, partyId, userId, name, title] of contacts) {
    await execute(
      `INSERT INTO contacts
        (contact_id, party_id, user_id, fullname, title, email, is_primary)
       VALUES ($1, $2, $3, $4, $5, 'contact@example.invalid', true)
       ON CONFLICT (contact_id) DO NOTHING`,
      [id, partyId, userId, name, title],
    );
  }

  const templates = [
    [
      "f2100000-0000-4000-8000-000000000001",
      "Research Collaboration MOU",
      "Research",
      "Framework for joint studies, data governance, and publication review.",
    ],
    [
      "f2100000-0000-4000-8000-000000000002",
      "Technology Services Agreement",
      "Technology",
      "Service levels, delivery milestones, incident response, and renewal terms.",
    ],
    [
      "f2100000-0000-4000-8000-000000000003",
      "Institutional Exchange Agreement",
      "Partnership",
      "Student mobility, credit recognition, and safeguarding responsibilities.",
    ],
  ];
  for (const [id, title, category, description] of templates) {
    await execute(
      `INSERT INTO templates
        (template_id, owner_id, tenant_id, title, description, category,
         content_html, visibility, is_ai_generated, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'workspace', false, true)
       ON CONFLICT (template_id) DO NOTHING`,
      [
        id,
        USERS.preview,
        DEMO_PREVIEW_TENANT_ID,
        title,
        description,
        category,
        `<h1>${title}</h1><p>${description}</p>`,
      ],
    );
  }

  const mouRows = [
    {
      id: MOUS.research,
      reference: "PREVIEW-2026-RES-001",
      title: "Community Health Data Research Partnership",
      description:
        "A synthetic collaboration to evaluate community health programs using governed, anonymized data.",
      days: [-180, 540],
      status: "Active",
      department: DEPARTMENTS.partnerships,
      parties: ["Kijani Research Institute", "Tana Community Health Network"],
      partyIds: [PARTIES.institute, PARTIES.health],
      objective:
        "Deliver a shared research program with documented consent, data stewardship, and quarterly findings.",
      content:
        `<h1>Community Health Data Research Partnership</h1><p><strong>Sample agreement — not a legal instrument.</strong></p><h2>Purpose</h2><p>The parties will evaluate community health interventions using anonymized sample data.</p><h2>Governance</h2><p>A joint steering group reviews access requests, research ethics, and quarterly progress.</p><h2>Deliverables</h2><p>Methods report, quarterly data-quality review, and a final public summary.</p>`,
      finalized: true,
    },
    {
      id: MOUS.services,
      reference: "PREVIEW-2026-OPS-002",
      title: "Digital Service Delivery and Support Agreement",
      description:
        "A sample service agreement covering a secure records platform, uptime targets, incident handling, and service reviews.",
      days: [-90, 275],
      status: "Active",
      department: DEPARTMENTS.operations,
      parties: ["Kijani Research Institute", "Amani Digital Services"],
      partyIds: [PARTIES.institute, PARTIES.digital],
      objective:
        "Maintain reliable digital services with measurable response times and accountable delivery.",
      content:
        `<h1>Digital Service Delivery and Support Agreement</h1><p><strong>Sample agreement — all amounts and parties are fictional.</strong></p><h2>Service levels</h2><p>Monthly availability target: 99.5%. Critical incidents receive an initial response within one business hour.</p><h2>Service reviews</h2><p>The parties review incidents, usage, and improvement actions every quarter.</p><h2>Data handling</h2><p>Demo data only. No real personal or institutional records are included.</p>`,
      finalized: true,
    },
    {
      id: MOUS.exchange,
      reference: "PREVIEW-2026-EDU-003",
      title: "Student and Faculty Exchange Framework",
      description:
        "A draft framework for reciprocal study visits, academic credit recognition, and participant support.",
      days: [30, 1125],
      status: "Draft",
      department: DEPARTMENTS.governance,
      parties: ["Mwangaza University", "Kijani Research Institute"],
      partyIds: [PARTIES.university, PARTIES.institute],
      objective:
        "Create a structured exchange program with clear selection, safeguarding, and reporting responsibilities.",
      content:
        `<h1>Student and Faculty Exchange Framework</h1><p><strong>Draft sample for preview.</strong></p><h2>Program scope</h2><p>Up to eight participants may join each annual exchange cycle, subject to eligibility and available supervision.</p><h2>Approvals</h2><p>Each institution confirms participant selection, accessibility arrangements, and credit-transfer decisions before travel.</p><h2>Review</h2><p>Program coordinators submit a close-out report after each cycle.</p>`,
      finalized: false,
    },
    {
      id: MOUS.archive,
      reference: "PREVIEW-2026-COM-004",
      title: "Open Knowledge Digitization Initiative",
      description:
        "A completed sample project to digitize teaching materials and provide a shared learning archive.",
      days: [-900, -90],
      status: "Terminated",
      department: DEPARTMENTS.partnerships,
      parties: ["Mwangaza University", "Kijani Research Institute"],
      partyIds: [PARTIES.university, PARTIES.institute],
      objective:
        "Create an accessible learning archive and complete agreed staff training and quality checks.",
      content:
        `<h1>Open Knowledge Digitization Initiative</h1><p><strong>Completed sample agreement — no real institution or records.</strong></p><h2>Outcomes</h2><p>Sample materials were catalogued, quality checked, and published to a demo archive.</p><h2>Close-out</h2><p>All sample milestones were completed and the project was closed by mutual agreement.</p>`,
      finalized: true,
    },
  ];

  for (const row of mouRows) {
    await execute(
      `INSERT INTO mous
        (mou_id, reference_no, title, description, start_date, end_date,
         status, governing_law, agreement_type, business_objective,
         party_names, confidentiality_level, ip_terms, renewal_terms,
         termination_clause, tenant_id, owning_department_id, created_by,
         content_html, jurisdiction, is_finalized, finalized_at, version_no)
       VALUES
        ($1, $2, $3, $4, $5, $6, $7, 'Sample governing terms', $8, $9,
         $10::jsonb, 'internal', $11, $12, $13, $14, $15, $16, $17,
         'Demo jurisdiction', $18, CASE WHEN $18 THEN CURRENT_TIMESTAMP ELSE NULL END, 1)
       ON CONFLICT (mou_id) DO NOTHING`,
      [
        row.id,
        row.reference,
        row.title,
        row.description,
        daysFromToday(row.days[0]),
        daysFromToday(row.days[1]),
        row.status,
        row.status === "Draft" ? "Draft Framework" : "Sample Agreement",
        row.objective,
        JSON.stringify(row.parties),
        "All intellectual property remains with its originating party unless the parties record a written variation.",
        "Renewal requires a documented review and mutual written approval.",
        "Either party may close the sample project after a documented transition plan.",
        DEMO_PREVIEW_TENANT_ID,
        row.department,
        USERS.preview,
        row.content,
        row.finalized,
      ],
    );

    for (let index = 0; index < row.partyIds.length; index++) {
      await execute(
        `INSERT INTO mou_parties
          (mou_id, party_id, role, approval_role, approval_status, signed_at)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (mou_id, party_id) DO NOTHING`,
        [
          row.id,
          row.partyIds[index],
          index === 0 ? "Lead Partner" : "Collaborating Partner",
          index === 0 ? "Program Lead" : "Partner Liaison",
          row.status === "Draft" ? "Pending" : "Approved",
          row.status === "Draft" ? null : daysFromToday(-30),
        ],
      );
    }
  }

  const obligations: Array<
    [string, string, string, string, string, number, string]
  > = [
    [
      MOUS.research,
      USERS.operations,
      "Approve the data governance protocol",
      "Confirm access controls and review the sample data-handling checklist.",
      "compliance",
      -20,
      "Completed",
    ],
    [
      MOUS.research,
      USERS.partner,
      "Submit the quarterly findings brief",
      "Share a concise progress summary and documented open questions.",
      "reporting",
      8,
      "In Progress",
    ],
    [
      MOUS.research,
      USERS.legal,
      "Complete the ethics review checkpoint",
      "Record the next review decision and any required safeguards.",
      "milestone",
      35,
      "Pending",
    ],
    [
      MOUS.services,
      USERS.operations,
      "Complete the service continuity exercise",
      "Run the scheduled recovery exercise and document the outcome.",
      "delivery",
      -4,
      "Overdue",
    ],
    [
      MOUS.services,
      USERS.partner,
      "Submit the monthly service report",
      "Report availability, incidents, and follow-up actions for the sample service.",
      "reporting",
      5,
      "Pending",
    ],
    [
      MOUS.services,
      USERS.legal,
      "Review the data-retention schedule",
      "Confirm the sample records lifecycle and retention responsibilities.",
      "compliance",
      21,
      "Pending",
    ],
    [
      MOUS.exchange,
      USERS.partner,
      "Draft participant selection criteria",
      "Prepare transparent eligibility and selection criteria for review.",
      "delivery",
      45,
      "In Progress",
    ],
    [
      MOUS.exchange,
      USERS.legal,
      "Confirm credit-transfer process",
      "Document the academic approval path for the exchange program.",
      "compliance",
      75,
      "Pending",
    ],
    [
      MOUS.exchange,
      USERS.operations,
      "Prepare participant support plan",
      "List practical support and safeguarding contacts for the sample cohort.",
      "milestone",
      90,
      "Pending",
    ],
    [
      MOUS.archive,
      USERS.operations,
      "Complete the sample catalog",
      "Catalog and quality-check the demonstration learning materials.",
      "delivery",
      -150,
      "Completed",
    ],
    [
      MOUS.archive,
      USERS.partner,
      "Deliver the close-out report",
      "Summarize sample outputs, lessons, and close-out approvals.",
      "reporting",
      -120,
      "Completed",
    ],
    [
      MOUS.archive,
      USERS.legal,
      "Archive the completion record",
      "Record the sample project close-out and retained documentation.",
      "milestone",
      -90,
      "Completed",
    ],
  ];
  for (let index = 0; index < obligations.length; index++) {
    const [mouId, ownerId, title, description, type, dueOffset, status] =
      obligations[index];
    await execute(
      `INSERT INTO obligations
        (obligation_id, mou_id, responsible_party_id, title, description,
         obligation_type, due_date, status, completion_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8,
          CASE WHEN $8::varchar = 'Completed' THEN CURRENT_TIMESTAMP ELSE NULL END)
       ON CONFLICT (obligation_id) DO NOTHING`,
      [
        `92000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
        mouId,
        ownerId,
        title,
        description,
        type,
        daysFromToday(dueOffset),
        status,
      ],
    );
  }

  const milestones: Array<
    [
      string,
      string,
      number,
      string,
      string,
      "Pending" | "In Progress" | "Done" | "Missed",
    ]
  > = [
    [
      MOUS.research,
      "Governance protocol approved",
      -20,
      USERS.operations,
      "Sample checkpoint completed.",
      "Done",
    ],
    [
      MOUS.research,
      "Quarterly findings brief",
      8,
      USERS.partner,
      "Progress summary is in review.",
      "In Progress",
    ],
    [
      MOUS.research,
      "Research review meeting",
      35,
      USERS.legal,
      "Next scheduled decision point.",
      "Pending",
    ],
    [
      MOUS.services,
      "Continuity exercise",
      -4,
      USERS.operations,
      "Follow-up is overdue in the sample workspace.",
      "Missed",
    ],
    [
      MOUS.services,
      "Service review",
      21,
      USERS.partner,
      "Review service measures and next actions.",
      "Pending",
    ],
    [
      MOUS.exchange,
      "Selection criteria approved",
      45,
      USERS.partner,
      "Draft is being prepared.",
      "In Progress",
    ],
    [
      MOUS.exchange,
      "First exchange cycle",
      180,
      USERS.operations,
      "Planning milestone.",
      "Pending",
    ],
    [
      MOUS.archive,
      "Sample archive published",
      -150,
      USERS.operations,
      "Completed sample milestone.",
      "Done",
    ],
    [
      MOUS.archive,
      "Project close-out",
      -90,
      USERS.legal,
      "All sample outputs accepted.",
      "Done",
    ],
  ];
  for (const [mouId, title, offset, ownerId, notes, status] of milestones) {
    await execute(
      `INSERT INTO milestones
        (mou_id, title, due_date, responsible_party_id, status, notes)
       SELECT $1, $2::varchar, $3::date, $4, $5, $6
       WHERE NOT EXISTS (
         SELECT 1 FROM milestones WHERE mou_id = $1 AND title = $2::varchar
       )`,
      [
        mouId,
        title,
        `${daysFromToday(offset)}T12:00:00Z`,
        ownerId,
        status,
        notes,
      ],
    );
  }

  const notifications = [
    [
      MOUS.research,
      "Quarterly research brief due soon",
      "The sample progress brief is due this week.",
      "warning",
      false,
    ],
    [
      MOUS.services,
      "Service continuity action overdue",
      "Review the sample recovery exercise follow-up.",
      "critical",
      false,
    ],
    [
      MOUS.exchange,
      "Exchange framework in draft",
      "Selection criteria are being prepared for review.",
      "info",
      true,
    ],
    [
      MOUS.archive,
      "Sample project completed",
      "The digitization initiative has been closed in the demo workspace.",
      "mou_finalized",
      true,
    ],
  ];
  for (const [mouId, title, body, type, isRead] of notifications) {
    await execute(
      `INSERT INTO notifications
        (user_id, type, title, body, entity_type, entity_id, is_read)
       SELECT $1, $2, $3::varchar, $4, 'mou', $5, $6
       WHERE NOT EXISTS (
         SELECT 1 FROM notifications
         WHERE user_id = $1 AND title = $3::varchar
       )`,
      [USERS.preview, type, title, body, mouId, isRead],
    );
  }

  const auditEvents = [
    [MOUS.research, "created", "Research collaboration draft created"],
    [MOUS.research, "party_approved", "Partner review recorded"],
    [MOUS.research, "status_changed", "Agreement activated"],
    [MOUS.services, "created", "Service agreement drafted"],
    [MOUS.services, "status_changed", "Service agreement activated"],
    [MOUS.exchange, "created", "Exchange framework drafted"],
    [MOUS.archive, "created", "Digitization initiative opened"],
    [MOUS.archive, "status_changed", "Sample project closed"],
  ];
  for (const [mouId, action, summary] of auditEvents) {
    await execute(
      `INSERT INTO audit_logs
        (mou_id, user_id, action, entity_type, entity_id, new_values)
       SELECT $1, $2, $3::varchar, 'mou', $1, $4::jsonb
       WHERE NOT EXISTS (
         SELECT 1 FROM audit_logs
         WHERE mou_id = $1 AND user_id = $2
           AND action = $3::varchar AND entity_id = $1
       )`,
      [
        mouId,
        USERS.preview,
        action,
        JSON.stringify({ summary, source: "synthetic demo data" }),
      ],
    );
  }

  const comments = [
    [
      "82000000-0000-4000-8000-000000000001",
      MOUS.research,
      USERS.legal,
      PARTIES.institute,
      "2.1",
      "Can we record the review interval alongside each access request?",
      "open",
    ],
    [
      "82000000-0000-4000-8000-000000000002",
      MOUS.research,
      USERS.partner,
      PARTIES.health,
      "2.1",
      "Agreed. The quarterly steering review can confirm the access log and exceptions.",
      "resolved",
    ],
    [
      "82000000-0000-4000-8000-000000000003",
      MOUS.services,
      USERS.operations,
      PARTIES.digital,
      "4.2",
      "Please attach the incident response summary to the next service review.",
      "open",
    ],
  ];
  for (const [id, mouId, userId, partyId, clause, text, status] of comments) {
    await execute(
      `INSERT INTO mou_comments
        (comment_id, mou_id, user_id, author_party_id, clause_reference,
         comment_text, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (comment_id) DO NOTHING`,
      [id, mouId, userId, partyId, clause, text, status],
    );
  }

  const versions = [
    [MOUS.research, mouRows[0].content, "v1 — approved sample"],
    [MOUS.services, mouRows[1].content, "v1 — active sample"],
    [MOUS.exchange, mouRows[2].content, "v1 — draft sample"],
  ];
  for (const [mouId, content, label] of versions) {
    await execute(
      `INSERT INTO mou_versions (mou_id, content_html, version_label, saved_by)
       SELECT $1, $2, $3::varchar, $4
       WHERE NOT EXISTS (
         SELECT 1 FROM mou_versions
         WHERE mou_id = $1 AND version_label = $3::varchar
       )`,
      [mouId, content, label, USERS.preview],
    );
  }

  await execute(
    `INSERT INTO amendments
      (amendment_id, mou_id, amendment_no, title, description, proposed_by,
       status, changes_json)
     SELECT
      '83000000-0000-4000-8000-000000000001', $1, 1,
       'Add a quarterly service review',
       'Clarify the review agenda and evidence expected from each party.',
       $2, 'Proposed',
       '{"clause":"5.1","change":"Add quarterly review agenda"}'::jsonb
     WHERE NOT EXISTS (
       SELECT 1 FROM amendments
       WHERE amendment_id = '83000000-0000-4000-8000-000000000001'
          OR (mou_id = $1 AND amendment_no = 1)
     )`,
    [MOUS.services, USERS.preview],
  );

  await execute(
    `INSERT INTO dispute_simulations
      (simulation_id, mou_id, created_by, scenario_title, scenario_description,
       breach_party_id, breach_scenario, ai_analysis, legal_risk_level,
       recommended_remedies, estimated_impact_text, estimated_impact_financial)
     VALUES
      ('84000000-0000-4000-8000-000000000001', $1, $2,
       'Sample delay in quarterly reporting',
       'Preview scenario only: a sample report arrives after the agreed review date.',
       $3,
       'A fictional partner misses a sample reporting milestone.',
       'The sample delay may affect the next review cycle. Confirm the facts, record notice, and assess any documented impact before taking action.',
       'medium',
       'Use the agreement notice process, agree a recovery date, and record the follow-up in the audit history.',
       'Synthetic estimate for demonstration only.',
       250000)
     ON CONFLICT (simulation_id) DO NOTHING`,
    [MOUS.research, USERS.preview, PARTIES.health],
  );

  const analytics = [
    [MOUS.research, 3, 1, 0, 33.33],
    [MOUS.services, 3, 0, 1, 0],
    [MOUS.exchange, 3, 0, 0, 0],
    [MOUS.archive, 3, 3, 0, 100],
  ];
  for (const [mouId, total, completed, overdue, percentage] of analytics) {
    await execute(
      `INSERT INTO mou_analytics
        (mou_id, total_obligations, completed_obligations,
         overdue_obligations, completion_percentage, last_activity_date)
       VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
       ON CONFLICT (mou_id) DO NOTHING`,
      [mouId, total, completed, overdue, percentage],
    );
  }

  const experience = [
    [MOUS.research, {
      phase: "active",
      risk_level: "low",
      engagement_score: 82,
      tags: ["research", "governance"],
      notes: "Sample partnership with a scheduled quarterly review.",
    }],
    [MOUS.services, {
      phase: "active",
      risk_level: "medium",
      engagement_score: 68,
      tags: ["services", "continuity"],
      notes: "Sample service follow-up is overdue.",
    }],
    [MOUS.exchange, {
      phase: "draft",
      risk_level: "low",
      engagement_score: 44,
      tags: ["education", "exchange"],
      notes: "Draft framework awaiting partner review.",
    }],
    [MOUS.archive, {
      phase: "closed",
      risk_level: "low",
      engagement_score: 100,
      tags: ["digitization", "completed"],
      notes: "Sample project completed and archived.",
    }],
  ];
  for (const [mouId, profile] of experience) {
    await execute(
      `INSERT INTO experience_states (mou_id, profile_json)
       VALUES ($1, $2::jsonb)
       ON CONFLICT (mou_id) DO NOTHING`,
      [mouId, JSON.stringify(profile)],
    );
  }

  await execute(
    `INSERT INTO mou_stamps
      (stamp_id, mou_id, stamp_reference, stamp_status, stamp_date,
       stamp_metadata, compliance_notes, registered_by)
     VALUES
      ('DEMO-SAMPLE-001', $1, 'PREVIEW-ONLY-001', 'registered',
       CURRENT_TIMESTAMP,
       '{"source":"synthetic preview data","not_a_legal_stamp":true}'::jsonb,
       'Synthetic preview record only; not a government-issued stamp.', $2)
     ON CONFLICT (stamp_id) DO NOTHING`,
    [MOUS.research, USERS.preview],
  );

  await execute(
    `INSERT INTO tenant_settings (tenant_id, category, key, value)
     VALUES
       ($1, 'preview', 'read_only', 'true'::jsonb),
       ($1, 'preview', 'synthetic_data', 'true'::jsonb)
     ON CONFLICT (tenant_id, category, key) DO NOTHING`,
    [DEMO_PREVIEW_TENANT_ID],
  );

  console.log(
    "Seeded a synthetic preview tenant with agreements, partners, contacts, " +
      "obligations, milestones, an amendment, a dispute simulation, comments, " +
      "versions, templates, notifications, audit history, analytics, and " +
      "sample compliance records.",
  );
}

if (import.meta.main) {
  seedDemoPreview().then(() => {
    console.log("Demo preview tenant seeded.");
  }).catch((error) => {
    console.error("Demo preview seeding failed:", error);
    Deno.exitCode = 1;
  });
}
