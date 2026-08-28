// backend/scripts/seed_demo_mous.ts
// Creates demo MOUs with parties and obligations for AI agent processing.
// Run with: deno run -A backend/scripts/seed_demo_mous.ts

import { execute, getConnection } from "../../database/connection.ts";

const TENANT_TOUCHLINE = "d56e52a8-b338-47dc-a606-94cb8864eab3";

async function getUsers() {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<{
      user_id: string;
      email: string;
      tenant_id: string;
      full_name: string;
    }>(
      `SELECT user_id, email, tenant_id, full_name FROM app_users WHERE email = 'silas@gmail.com'`,
    );
    return result.rows;
  } finally {
    conn.release();
  }
}

async function createParty(
  name: string,
  type: string,
  tenantId: string,
): Promise<string> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<{ party_id: string }>(
      `INSERT INTO parties (name, type, tenant_id)
       VALUES ($1, $2, $3)
       ON CONFLICT DO NOTHING
       RETURNING party_id`,
      [name, type, tenantId],
    );
    if (result.rows.length > 0) return result.rows[0].party_id;
    // Already exists — fetch it
    const existing = await conn.queryObject<{ party_id: string }>(
      `SELECT party_id FROM parties WHERE name = $1 AND tenant_id = $2`,
      [name, tenantId],
    );
    return existing.rows[0].party_id;
  } finally {
    conn.release();
  }
}

async function createMOU(
  referenceNo: string,
  title: string,
  description: string,
  startDate: string,
  endDate: string,
  status: string,
  governingLaw: string,
  agreementType: string,
  tenantId: string,
  departmentId: string,
  createdBy: string,
  partyNames: string[],
  contentHtml: string,
): Promise<string> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<{ mou_id: string }>(
      `INSERT INTO mous (
        reference_no, title, description, start_date, end_date,
        status, governing_law, agreement_type, tenant_id,
        owning_department_id, created_by, party_names, content_html
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      ON CONFLICT (reference_no) DO NOTHING
      RETURNING mou_id`,
      [
        referenceNo,
        title,
        description,
        startDate,
        endDate,
        status,
        governingLaw,
        agreementType,
        tenantId,
        departmentId,
        createdBy,
        JSON.stringify(partyNames),
        contentHtml,
      ],
    );
    if (result.rows.length > 0) return result.rows[0].mou_id;
    const existing = await conn.queryObject<{ mou_id: string }>(
      `SELECT mou_id FROM mous WHERE reference_no = $1`,
      [referenceNo],
    );
    return existing.rows[0].mou_id;
  } finally {
    conn.release();
  }
}

async function linkParty(
  mouId: string,
  partyId: string,
  role: string,
  approvalStatus: string,
  signedAt: string | null,
) {
  await execute(
    `INSERT INTO mou_parties (mou_id, party_id, role, party_role, approval_role, approval_status, signed_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (mou_id, party_id) DO NOTHING`,
    [mouId, partyId, role, role, "Participant", approvalStatus, signedAt],
  );
}

async function createObligation(
  mouId: string,
  responsiblePartyId: string,
  title: string,
  description: string,
  type: string,
  dueDate: string,
  status: string,
  extractedByAi: boolean,
) {
  const completionDate =
    status === "Completed" ? new Date().toISOString() : null;
  await execute(
    `INSERT INTO obligations (
      mou_id, responsible_party_id, title, description,
      obligation_type, due_date, status, completion_date,
      extracted_by_ai, ai_confidence_score
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [
      mouId,
      responsiblePartyId,
      title,
      description,
      type,
      dueDate,
      status,
      completionDate,
      extractedByAi,
      extractedByAi ? 0.85 : null,
    ],
  );
}

async function main() {
  console.log("🚀 Seeding demo MOUs, parties, and obligations...\n");

  const users = await getUsers();
  const owner = users.find((u) => u.email === "silas@gmail.com");

  if (!owner) {
    console.error(
      "❌ Required user not found. Please ensure 'silas@gmail.com' exists.",
    );
    Deno.exit(1);
  }

  // ── Get department (create one if needed) ─────────────────────────────────
  const conn = await getConnection();
  let deptId: string;
  try {
    const depts = await conn.queryObject<{
      department_id: string;
      tenant_id: string;
    }>(
      `SELECT department_id, tenant_id FROM departments WHERE tenant_id = $1 LIMIT 1`,
      [owner.tenant_id],
    );
    if (depts.rows.length > 0) {
      deptId = depts.rows[0].department_id;
    } else {
      const newDept = await conn.queryObject<{ department_id: string }>(
        `INSERT INTO departments (tenant_id, name, description)
         VALUES ($1, 'General', 'Default department')
         ON CONFLICT DO NOTHING
         RETURNING department_id`,
        [owner.tenant_id],
      );
      deptId = newDept.rows[0]?.department_id || "";
      if (!deptId) {
        const fallback = await conn.queryObject<{ department_id: string }>(
          `SELECT department_id FROM departments WHERE tenant_id = $1 LIMIT 1`,
          [owner.tenant_id],
        );
        deptId = fallback.rows[0]?.department_id || "";
      }
    }
  } finally {
    conn.release();
  }

  // ── Create parties ────────────────────────────────────────────────────────
  console.log("📋 Creating parties...");
  const moeParty = await createParty(
    "Ministry of Education Kenya",
    "institution",
    TENANT_MOE,
  );
  const techhubParty = await createParty(
    "TechHub Kenya Ltd",
    "company",
    TENANT_TECHHUB,
  );
  const kictParty = await createParty(
    "Kenya ICT Authority",
    "institution",
    TENANT_MOE,
  );
  const ukParty = await createParty(
    "University of Nairobi",
    "institution",
    TENANT_MOE,
  );
  const safParty = await createParty(
    "Safaricom PLC",
    "company",
    TENANT_TECHHUB,
  );
  const awsParty = await createParty(
    "Amazon Web Services (Kenya)",
    "company",
    TENANT_TECHHUB,
  );
  const euParty = await createParty(
    "European Union Delegation to Kenya",
    "institution",
    TENANT_MOE,
  );
  const worldbankParty = await createParty(
    "World Bank Group",
    "institution",
    TENANT_MOE,
  );
  console.log("  ✅ 8 parties created\n");

  // ══════════════════════════════════════════════════════════════════════════
  // MOU 1: Digital Literacy Program — ACTIVE (MoE)
  // ══════════════════════════════════════════════════════════════════════════
  console.log("📄 MOU 1: Digital Literacy Program Partnership...");
  const mou1 = await createMOU(
    "MOE/2025/DLP-001",
    "Digital Literacy Program Partnership",
    "Partnership between MoE, KICT, and TechHub to deploy digital literacy labs in 1,000 public primary schools across Kenya.",
    "2025-01-01",
    "2027-12-31",
    "Active",
    "Laws of Kenya",
    "Partnership Agreement",
    TENANT_MOE,
    moeDeptId,
    moeAdmin.user_id,
    [
      "Ministry of Education Kenya",
      "Kenya ICT Authority",
      "TechHub Kenya Ltd",
    ],
    `<h1>Digital Literacy Program Partnership</h1>
<p>This Memorandum of Understanding establishes the partnership between the Ministry of Education, the Kenya ICT Authority, and TechHub Kenya for the deployment of digital literacy laboratories in public primary schools.</p>
<h2>1. Purpose</h2>
<p>To equip 1,000 public primary schools with digital literacy labs, teacher training, and content by December 2027.</p>
<h2>2. Obligations</h2>
<p>Each party shall fulfil their respective obligations as outlined in Annex A.</p>
<h2>3. Term</h2>
<p>This agreement is effective from 1 January 2025 and expires 31 December 2027 unless renewed.</p>`,
  );

  await linkParty(mou1, moeParty, "Primary", "Approved", null);
  await linkParty(mou1, kictParty, "Technical Partner", "Approved", null);
  await linkParty(mou1, techhubParty, "Implementation Partner", "Approved", "2025-01-15T10:00:00Z");

  await createObligation(
    mou1,
    moeParty,
    "Deploy 500 labs in Phase 1",
    "Deploy digital literacy labs in 500 schools across Nairobi, Mombasa, and Kisumu counties by Q4 2025.",
    "delivery",
    "2025-12-31",
    "In Progress",
    false,
  );
  await createObligation(
    mou1,
    techhubParty,
    "Deliver teacher training curriculum",
    "Develop and deliver a 40-hour digital literacy training curriculum for 2,000 primary school teachers.",
    "delivery",
    "2025-06-30",
    "Completed",
    false,
  );
  await createObligation(
    mou1,
    kictParty,
    "Provide connectivity infrastructure",
    "Ensure broadband connectivity to all 500 Phase 1 schools via the National Optic Fibre Backbone Infrastructure.",
    "delivery",
    "2025-09-30",
    "In Progress",
    false,
  );
  await createObligation(
    mou1,
    moeParty,
    "Submit quarterly progress report",
    "Submit a comprehensive progress report to the Cabinet Secretary every quarter.",
    "reporting",
    "2025-09-30",
    "Pending",
    true,
  );
  await createObligation(
    mou1,
    techhubParty,
    "Process milestone payment KES 45M",
    "Disburse KES 45 million for Phase 1 school equipment procurement upon delivery confirmation.",
    "payment",
    "2025-10-15",
    "Overdue",
    false,
  );
  console.log("  ✅ MOU 1 created with 5 obligations\n");

  // ══════════════════════════════════════════════════════════════════════════
  // MOU 2: Cloud Services Agreement — ACTIVE (TechHub)
  // ══════════════════════════════════════════════════════════════════════════
  console.log("📄 MOU 2: TechHub Cloud Services Agreement...");
  const mou2 = await createMOU(
    "TH/2024/CSA-042",
    "TechHub Cloud Services Agreement",
    "Master services agreement for cloud hosting, DevOps support, and managed database services for TechHub's SaaS platform.",
    "2024-06-01",
    "2026-05-31",
    "Active",
    "Laws of Kenya",
    "Service Agreement",
    TENANT_TECHHUB,
    techDeptId,
    techManager.user_id,
    ["TechHub Kenya Ltd", "Amazon Web Services (Kenya)"],
    `<h1>Cloud Services Agreement</h1>
<p>This agreement governs the provision of cloud infrastructure, managed databases, and DevOps support by AWS to TechHub Kenya for its SaaS platform operations.</p>
<h2>1. Scope of Services</h2>
<p>AWS shall provide EC2 compute, RDS PostgreSQL, S3 storage, CloudFront CDN, and 24/7 DevOps support.</p>
<h2>2. Service Level Agreement</h2>
<p>99.95% uptime guarantee. Credits apply for downtime exceeding SLA thresholds.</p>`,
  );

  await linkParty(mou2, techhubParty, "Client", "Approved", null);
  await linkParty(mou2, awsParty, "Service Provider", "Approved", "2024-06-10T14:30:00Z");

  await createObligation(
    mou2,
    awsParty,
    "Maintain 99.95% uptime SLA",
    "Ensure all production infrastructure maintains 99.95% monthly uptime across all availability zones.",
    "compliance",
    "2026-05-31",
    "In Progress",
    false,
  );
  await createObligation(
    mou2,
    techhubParty,
    "Monthly infrastructure payment USD 12,500",
    "Pay monthly cloud infrastructure costs of USD 12,500 by the 15th of each month.",
    "payment",
    "2025-09-15",
    "Pending",
    false,
  );
  await createObligation(
    mou2,
    awsParty,
    "Quarterly security audit report",
    "Provide a SOC 2 Type II compliance report and penetration test summary quarterly.",
    "reporting",
    "2025-10-01",
    "Pending",
    true,
  );
  await createObligation(
    mou2,
    awsParty,
    "Disaster recovery drill",
    "Conduct a full disaster recovery drill and restore test every 6 months.",
    "milestone",
    "2025-12-01",
    "Pending",
    false,
  );
  console.log("  ✅ MOU 2 created with 4 obligations\n");

  // ══════════════════════════════════════════════════════════════════════════
  // MOU 3: Joint Research Initiative — DRAFT (MoE)
  // ══════════════════════════════════════════════════════════════════════════
  console.log("📄 MOU 3: Joint Research Initiative...");
  const mou3 = await createMOU(
    "MOE/2025/JRI-003",
    "Joint Research Initiative on AI in Education",
    "Collaborative research partnership between MoE and University of Nairobi to study AI applications in Kenyan education.",
    "2025-09-01",
    "2028-08-31",
    "Draft",
    "Laws of Kenya",
    "Research Collaboration Agreement",
    TENANT_MOE,
    moeDeptId,
    moeAdmin.user_id,
    ["Ministry of Education Kenya", "University of Nairobi"],
    `<h1>Joint Research Initiative on AI in Education</h1>
<p>This draft MOU outlines the framework for a collaborative research partnership between the Ministry of Education and the University of Nairobi to explore AI-driven educational tools and policy recommendations.</p>
<h2>1. Research Objectives</h2>
<p>Study the impact of AI tutoring systems on learning outcomes in Kenyan secondary schools.</p>
<h2>2. Funding</h2>
<p>Total project budget of KES 120 million over 3 years, funded jointly by MoE and EU delegation.</p>`,
  );

  await linkParty(mou3, moeParty, "Funding Partner", "Pending", null);
  await linkParty(mou3, ukParty, "Research Lead", "Pending", null);
  await linkParty(mou3, euParty, "Co-Funder", "Not Required", null);

  await createObligation(
    mou3,
    ukParty,
    "Submit research proposal",
    "Submit a detailed research proposal including methodology,伦理 review, and budget breakdown.",
    "delivery",
    "2025-10-15",
    "Pending",
    false,
  );
  await createObligation(
    mou3,
    moeParty,
    "Approve ethics clearance",
    "Review and approve the research ethics application for data collection in public schools.",
    "compliance",
    "2025-11-01",
    "Pending",
    false,
  );
  await createObligation(
    mou3,
    euParty,
    "Disburse first tranche EUR 500K",
    "Release the first funding tranche of EUR 500,000 upon signed agreement and proposal approval.",
    "payment",
    "2025-12-01",
    "Pending",
    false,
  );
  console.log("  ✅ MOU 3 created with 3 obligations\n");

  // ══════════════════════════════════════════════════════════════════════════
  // MOU 4: Legacy System Migration — PENDING APPROVAL (TechHub)
  // ══════════════════════════════════════════════════════════════════════════
  console.log("📄 MOU 4: Legacy System Migration...");
  const mou4 = await createMOU(
    "TH/2025/LSM-007",
    "Legacy System Migration to Cloud-Native Platform",
    "Migration of TechHub's on-premise legacy ERP and CRM systems to a cloud-native microservices architecture.",
    "2025-10-01",
    "2026-06-30",
    "Pending Approval",
    "Laws of Kenya",
    "Technology Services Agreement",
    TENANT_TECHHUB,
    techDeptId,
    techManager.user_id,
    ["TechHub Kenya Ltd", "Safaricom PLC"],
    `<h1>Legacy System Migration</h1>
<p>This agreement governs the phased migration of TechHub's legacy on-premise systems to a cloud-native architecture managed by Safaricom's enterprise division.</p>
<h2>1. Migration Scope</h2>
<p>Phase 1: CRM migration (Q4 2025). Phase 2: ERP migration (Q1-Q2 2026). Phase 3: Decommission legacy (Q3 2026).</p>
<h2>2. Data Protection</h2>
<p>All data handling shall comply with the Kenya Data Protection Act 2019 and GDPR where applicable.</p>`,
  );

  await linkParty(mou4, techhubParty, "Client", "Pending", null);
  await linkParty(mou4, safParty, "Migration Partner", "Pending", null);

  await createObligation(
    mou4,
    safParty,
    "Complete Phase 1 CRM migration",
    "Migrate all CRM data and workflows to the new cloud-native platform with zero data loss.",
    "delivery",
    "2025-12-31",
    "Pending",
    false,
  );
  await createObligation(
    mou4,
    techhubParty,
    "Provide legacy system documentation",
    "Supply comprehensive documentation of all legacy system APIs, data schemas, and business rules.",
    "delivery",
    "2025-10-31",
    "Pending",
    false,
  );
  await createObligation(
    mou4,
    safParty,
    "Conduct security penetration test",
    "Perform an independent security audit and penetration test on the new platform before go-live.",
    "compliance",
    "2026-01-15",
    "Pending",
    false,
  );
  await createObligation(
    mou4,
    techhubParty,
    "Migration payment KES 28M",
    "Pay KES 28 million upon successful completion of Phase 1 CRM migration.",
    "payment",
    "2026-01-31",
    "Pending",
    false,
  );
  console.log("  ✅ MOU 4 created with 4 obligations\n");

  // ══════════════════════════════════════════════════════════════════════════
  // MOU 5: Public-Private Partnership — EXPIRED (MoE)
  // ══════════════════════════════════════════════════════════════════════════
  console.log("📄 MOU 5: STEM Education PPP...");
  const mou5 = await createMOU(
    "MOE/2022/STEM-019",
    "STEM Education Public-Private Partnership",
    "Partnership for establishing STEM innovation hubs in 50 secondary schools across Kenya.",
    "2022-07-01",
    "2025-06-30",
    "Expired",
    "Laws of Kenya",
    "Public-Private Partnership",
    TENANT_MOE,
    moeDeptId,
    moeAdmin.user_id,
    ["Ministry of Education Kenya", "Safaricom PLC", "World Bank Group"],
    `<h1>STEM Education Public-Private Partnership</h1>
<p>This PPP agreement established STEM innovation hubs in 50 secondary schools with joint funding from MoE, Safaricom, and the World Bank.</p>
<h2>1. Outcome</h2>
<p>42 of 50 hubs were established and operational. 8 schools deferred due to infrastructure challenges.</p>
<h2>2. Legacy</h2>
<p>All equipment and content transferred to school management boards upon expiry.</p>`,
  );

  await linkParty(mou5, moeParty, "Government Partner", "Approved", "2022-07-15T09:00:00Z");
  await linkParty(mou5, safParty, "Private Partner", "Approved", "2022-07-20T11:00:00Z");
  await linkParty(mou5, worldbankParty, "Funder", "Approved", "2022-08-01T08:00:00Z");

  await createObligation(
    mou5,
    safParty,
    "Equip 50 STEM hubs",
    "Supply and install ICT equipment, 3D printers, and science lab kits in 50 secondary schools.",
    "delivery",
    "2024-06-30",
    "Completed",
    false,
  );
  await createObligation(
    mou5,
    worldbankParty,
    "Disburse USD 2.5M grant",
    "Disburse the USD 2.5 million grant for STEM hub construction and teacher training.",
    "payment",
    "2023-12-31",
    "Completed",
    false,
  );
  await createObligation(
    mou5,
    moeParty,
    "Final impact assessment report",
    "Submit a comprehensive impact assessment covering 50,000 students reached across all 50 hubs.",
    "reporting",
    "2025-09-30",
    "Overdue",
    true,
  );
  console.log("  ✅ MOU 5 created with 3 obligations\n");

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log("═══════════════════════════════════════════════════════════");
  console.log("✅ Demo seeding complete!");
  console.log("   5 MOUs created across 2 tenants");
  console.log("   19 obligations total (various statuses)");
  console.log("   Ready for AI agent processing");
  console.log("═══════════════════════════════════════════════════════════");
}

main().then(() => Deno.exit(0)).catch((e) => {
  console.error("❌ Seed failed:", e);
  Deno.exit(1);
});
