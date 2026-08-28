// database/seed_kevin_mvp.ts
// Creates Kevin's university MVP account with 3 MOUs, parties, obligations,
// contacts, milestones, notifications, templates, audit logs, and stamps.
// Run: deno run -A database/seed_kevin_mvp.ts

import { execute, getConnection, queryObject } from "./connection.ts";
import { hashPassword } from "../utils/auth.ts";

// ── Deterministic UUIDs (valid UUIDv4) ─────────────────────────────────────
const TENANT_ID   = "a1000000-0000-4000-8000-000000000001";
const USER_ID     = "b1000000-0000-4000-8000-000000000001";
const DEPT_LEGAL  = "c1000000-0000-4000-8000-000000000001";
const DEPT_RESEARCH = "c1000000-0000-4000-8000-000000000002";
const DEPT_ICT    = "c1000000-0000-4000-8000-000000000003";
const DEPT_FINANCE = "c1000000-0000-4000-8000-000000000004";

// Parties
const PARTY_KU        = "d1000000-0000-4000-8000-000000000001";
const PARTY_KEMRI     = "d1000000-0000-4000-8000-000000000002";
const PARTY_SAFARICOM = "d1000000-0000-4000-8000-000000000003";
const PARTY_UCT       = "d1000000-0000-4000-8000-000000000004";
const PARTY_NACOSTI   = "d1000000-0000-4000-8000-000000000005";

// MOUs
const MOU_RESEARCH    = "e1000000-0000-4000-8000-000000000001";
const MOU_ICT         = "e1000000-0000-4000-8000-000000000002";
const MOU_EXCHANGE    = "e1000000-0000-4000-8000-000000000003";

const PASSWORD = "Kevin@2024";

async function main() {
  console.log("🎓 Seeding Kevin's University MVP account...\n");
  const passwordHash = await hashPassword(PASSWORD);

  // ══════════════════════════════════════════════════════════════════════════
  // 1. TENANT
  // ══════════════════════════════════════════════════════════════════════════
  console.log("🏫 Creating tenant...");
  await execute(`
    INSERT INTO tenants (tenant_id, name, domain, subscription_tier, is_active)
    VALUES ($1, 'Kenyatta University', 'kenyatta.ac.ke', 'enterprise', true)
    ON CONFLICT (tenant_id) DO UPDATE SET name = EXCLUDED.name
  `, [TENANT_ID]);

  // ══════════════════════════════════════════════════════════════════════════
  // 2. DEPARTMENTS
  // ══════════════════════════════════════════════════════════════════════════
  console.log("🏛️  Creating departments...");
  await execute(`
    INSERT INTO departments (department_id, tenant_id, name, description)
    VALUES
      ('${DEPT_LEGAL}', '${TENANT_ID}', 'Legal Affairs', 'Handles all MOU drafting, review, and compliance'),
      ('${DEPT_RESEARCH}', '${TENANT_ID}', 'Research & Innovation', 'Manages research partnerships and grants'),
      ('${DEPT_ICT}', '${TENANT_ID}', 'ICT Department', 'Oversees technology infrastructure and services'),
      ('${DEPT_FINANCE}', '${TENANT_ID}', 'Finance & Procurement', 'Manages budgets, payments, and procurement')
    ON CONFLICT (department_id) DO NOTHING
  `);

  // ══════════════════════════════════════════════════════════════════════════
  // 3. USERS — KEVIN (Admin) + party liaison users
  // ══════════════════════════════════════════════════════════════════════════
  console.log("👤 Creating Kevin (admin) + liaison users...");
  await execute(`
    INSERT INTO app_users (user_id, email, full_name, role, tenant_id, department_id, is_active, password_hash)
    VALUES ($1, 'kevin@kenyatta.ac.ke', 'Kevin Mwangi', 'admin', $2, $3, true, $4)
    ON CONFLICT (email) DO UPDATE SET
      full_name = EXCLUDED.full_name,
      role = EXCLUDED.role,
      is_active = EXCLUDED.is_active,
      password_hash = EXCLUDED.password_hash
  `, [USER_ID, TENANT_ID, DEPT_LEGAL, passwordHash]);

  // Create liaison users for each external party (so obligations FK works)
  await execute(`
    INSERT INTO app_users (email, full_name, role, tenant_id, department_id, is_active, password_hash)
    VALUES
      ('m.odhiambo@kemri.org', 'Dr. Michael Odhiambo', 'editor', '${TENANT_ID}', '${DEPT_LEGAL}', true, '${passwordHash}'),
      ('j.muthoni@safaricom.co.ke', 'Jane Muthoni', 'editor', '${TENANT_ID}', '${DEPT_ICT}', true, '${passwordHash}'),
      ('thabo.mbeki@uct.ac.za', 'Prof. Thabo Mbeki', 'editor', '${TENANT_ID}', '${DEPT_RESEARCH}', true, '${passwordHash}'),
      ('dg@nacosti.go.ke', 'Dr. Charles Wanjiku', 'editor', '${TENANT_ID}', '${DEPT_FINANCE}', true, '${passwordHash}')
    ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name, is_active = true
  `);

  // Fetch all user IDs
  const allUsers: any = await queryObject(
    `SELECT user_id, email FROM app_users WHERE tenant_id = $1`,
    [TENANT_ID],
  );
  const userRows = Array.isArray(allUsers) ? allUsers : (allUsers.rows || []);
  const getUser = (email: string) => userRows.find((u: any) => u.email === email)?.user_id || USER_ID;

  const kemriUser = getUser("m.odhiambo@kemri.org");
  const safUser = getUser("j.muthoni@safaricom.co.ke");
  const uctUser = getUser("thabo.mbeki@uct.ac.za");
  const nacostiUser = getUser("dg@nacosti.go.ke");

  // ══════════════════════════════════════════════════════════════════════════
  // 4. NOTIFICATION PREFERENCES
  // ══════════════════════════════════════════════════════════════════════════
  console.log("🔔 Setting notification preferences...");
  await execute(`
    INSERT INTO notification_preferences (user_id, email_enabled, sms_enabled, in_app_enabled, timezone, reminder_days_before)
    VALUES ($1, true, true, true, 'Africa/Nairobi', 14)
    ON CONFLICT (user_id) DO NOTHING
  `, [USER_ID]);

  // ══════════════════════════════════════════════════════════════════════════
  // 5. PARTIES
  // ══════════════════════════════════════════════════════════════════════════
  console.log("🤝 Creating parties...");
  await execute(`
    INSERT INTO parties (party_id, name, address, type, tenant_id)
    VALUES
      ($1, 'Kenyatta University', 'P.O. Box 43844-00100, Nairobi, Kenya', 'institution', $6),
      ($2, 'Kenya Medical Research Institute (KEMRI)', 'P.O. Box 54840-00200, Nairobi, Kenya', 'institution', $6),
      ($3, 'Safaricom PLC', 'P.O. Box 30468-00100, Nairobi, Kenya', 'company', $6),
      ($4, 'University of Cape Town', 'Rondebosch, 7701, Cape Town, South Africa', 'institution', $6),
      ($5, 'National Commission for Science, Technology and Innovation (NACOSTI)', 'P.O. Box 49651-00100, Nairobi, Kenya', 'institution', $6)
    ON CONFLICT (party_id) DO NOTHING
  `, [PARTY_KU, PARTY_KEMRI, PARTY_SAFARICOM, PARTY_UCT, PARTY_NACOSTI, TENANT_ID]);

  // ══════════════════════════════════════════════════════════════════════════
  // 6. CONTACTS
  // ══════════════════════════════════════════════════════════════════════════
  console.log("📇 Creating contacts...");
  await execute(`
    INSERT INTO contacts (party_id, fullname, title, email, phone, is_primary)
    VALUES
      ($1, 'Prof. Samuel Waweru', 'Vice-Chancellor', 'vc@kenyatta.ac.ke', '+254720000001', true),
      ($1, 'Dr. Faith Njeri', 'Director, Research & Innovation', 'faith.njeri@kenyatta.ac.ke', '+254720000002', false),
      ($2, 'Dr. Michael Odhiambo', 'Head of Research Partnerships', 'modhiambo@kemri.org', '+254720000003', true),
      ($3, 'Jane Muthoni', 'Enterprise Solutions Director', 'jane.muthoni@safaricom.co.ke', '+254720000004', true),
      ($4, 'Prof. Thabo Mbeki', 'International Partnerships', 'thabo.mbeki@uct.ac.za', '+2720000001', true),
      ($5, 'Dr. Charles Wanjiku', 'Director General', 'dg@nacosti.go.ke', '+254720000005', true)
  `, [PARTY_KU, PARTY_KEMRI, PARTY_SAFARICOM, PARTY_UCT, PARTY_NACOSTI]);

  // ══════════════════════════════════════════════════════════════════════════
  // 7. TEMPLATES (3 for university use cases)
  // ══════════════════════════════════════════════════════════════════════════
  console.log("📝 Creating templates...");
  await execute(`
    INSERT INTO templates (owner_id, tenant_id, title, description, category, icon, content_html, data, visibility, is_ai_generated, is_active)
    VALUES
      ($1, $2, 'Research Collaboration Agreement',
       'Standard template for joint research partnerships between universities and research institutions.',
       'Research Collaboration', '🔬',
       '<h1>Research Collaboration Agreement</h1><p>This Agreement sets forth the terms and conditions under which the Parties shall collaborate on research activities.</p><h2>1. Purpose</h2><p>To establish a framework for collaborative research in [Research Area].</p><h2>2. Duration</h2><p>This Agreement shall be effective for [Duration] from the Effective Date.</p>',
       '{"title":"Research Collaboration Agreement","category":"Research Collaboration","content_html":"<h1>Research Collaboration Agreement</h1>"}',
       'public', false, true),
      ($1, $2, 'ICT Service Level Agreement',
       'Template for technology service agreements with SLA commitments.',
       'Service Agreement', '💻',
       '<h1>ICT Service Level Agreement</h1><p>This SLA defines the technology services to be provided by the Service Provider.</p><h2>1. Scope of Services</h2><p>[Description of services]</p><h2>2. Service Levels</h2><p>Uptime: [X]%. Response time: [X] hours.</p>',
       '{"title":"ICT Service Level Agreement","category":"Service Agreement","content_html":"<h1>ICT Service Level Agreement</h1>"}',
       'public', false, true),
      ($1, $2, 'Student Exchange Partnership',
       'Template for international student and faculty exchange programs.',
       'Partnership Agreement', '🌍',
       '<h1>Student Exchange Partnership</h1><p>This Agreement establishes the framework for student and faculty exchange between the Parties.</p><h2>1. Exchange Program</h2><p>Up to [Number] students per semester.</p><h2>2. Credits</h2><p>Credits earned at the host institution shall be recognized by the home institution.</p>',
       '{"title":"Student Exchange Partnership","category":"Partnership Agreement","content_html":"<h1>Student Exchange Partnership</h1>"}',
       'public', false, true)
    ON CONFLICT DO NOTHING
  `, [USER_ID, TENANT_ID]);

  // ══════════════════════════════════════════════════════════════════════════
  // 8. MOU 1 — Research Collaboration (Active)
  // ══════════════════════════════════════════════════════════════════════════
  console.log("📄 MOU 1: Research Collaboration Agreement (Active)...");
  await execute(`
    INSERT INTO mous (
      mou_id, reference_no, title, description, start_date, end_date,
      status, governing_law, agreement_type, business_objective,
      party_names, confidentiality_level, ip_terms, renewal_terms,
      termination_clause, tenant_id, owning_department_id, created_by,
      content_html, jurisdiction, is_finalized, version_no
    ) VALUES (
      $1, 'KU/2024/RES-001',
      'Joint Research Partnership on Malaria Vaccine Development',
      'Collaborative research agreement between Kenyatta University and KEMRI to develop and test next-generation malaria vaccine candidates using mRNA technology.',
      '2024-01-15', '2027-01-14',
      'Active', 'Laws of Kenya', 'Research Collaboration Agreement',
      'Advance malaria vaccine research through shared laboratory resources, joint funding applications, and co-authored publications.',
      '["Kenyatta University", "Kenya Medical Research Institute (KEMRI)"]',
      'confidential',
      'Intellectual property arising from joint research shall be jointly owned. Each party retains rights to independently developed IP.',
      'Automatically renews for 1-year periods unless either party provides 90 days written notice.',
      'Either party may terminate with 90 days written notice. Immediate termination for material breach.',
      $2, $3, $4,
      '<h1>Joint Research Partnership on Malaria Vaccine Development</h1>
<p><strong>Effective Date:</strong> 15 January 2024</p>
<p><strong>Parties:</strong> Kenyatta University (''University'') and Kenya Medical Research Institute (''KEMRI'')</p>

<h2>1. Purpose</h2>
<p>This Memorandum of Understanding establishes the framework for a collaborative research partnership between the University and KEMRI to develop and test next-generation malaria vaccine candidates using mRNA technology platform.</p>

<h2>2. Scope of Collaboration</h2>
<p>The Parties agree to collaborate on:</p>
<ul>
<li>Joint laboratory research at KEMRI''s Centre for Geographical Medicine Research</li>
<li>Preclinical studies on mRNA vaccine candidates targeting <em>Plasmodium falciparum</em></li>
<li>Clinical trial design and implementation (Phase I and Phase II)</li>
<li>Joint grant applications to NIH, Wellcome Trust, and EU Horizon Europe</li>
<li>Co-authored peer-reviewed publications</li>
</ul>

<h2>3. Financial Arrangements</h2>
<p>Total project budget: KES 150 million over 3 years, funded jointly through:</p>
<ul>
<li>KEMRI: KES 80 million (laboratory infrastructure and personnel)</li>
<li>University: KES 50 million (research staff and student stipends)</li>
<li>External grants: KES 20 million (target)</li>
</ul>

<h2>4. Intellectual Property</h2>
<p>Intellectual property arising from joint research shall be jointly owned. Each party retains rights to independently developed IP. Commercialization terms to be negotiated separately.</p>

<h2>5. Governance</h2>
<p>A Joint Steering Committee comprising 3 representatives from each party shall meet quarterly to review progress and approve work plans.</p>

<h2>6. Term</h2>
<p>This Agreement is effective from 15 January 2024 and expires on 14 January 2027, subject to renewal.</p>',
      'Kenya', true, 1
    )
    ON CONFLICT (reference_no) DO NOTHING
  `, [MOU_RESEARCH, TENANT_ID, DEPT_RESEARCH, USER_ID]);

  // Link parties to MOU 1
  await execute(`
    INSERT INTO mou_parties (mou_id, party_id, role, approval_role, approval_status, signed_at)
    VALUES
      ($1, $2, 'Research Lead', 'Lead Researcher', 'Approved', '2024-01-10T09:00:00Z'),
      ($1, $3, 'Research Partner', 'Co-Investigator', 'Approved', '2024-01-12T14:30:00Z')
    ON CONFLICT (mou_id, party_id) DO NOTHING
  `, [MOU_RESEARCH, PARTY_KU, PARTY_KEMRI]);

  // Obligations for MOU 1
  console.log("  📋 Adding obligations...");
  await execute(`
    INSERT INTO obligations (mou_id, responsible_party_id, title, description, obligation_type, due_date, status, extracted_by_ai, ai_confidence_score)
    VALUES
      ($1, $2, 'Establish joint laboratory', 'Set up dedicated mRNA research lab at KEMRI with shared access for UoN researchers.', 'delivery', '2024-06-30', 'Completed', true, 0.92),
      ($1, $3, 'Submit first grant application', 'Prepare and submit NIH R01 grant application for malaria vaccine preclinical studies.', 'delivery', '2024-09-30', 'Completed', false, null),
      ($1, $2, 'Complete Phase I trial design', 'Develop Phase I clinical trial protocol and submit to KEMRI伦理 Review Board.', 'delivery', '2025-03-31', 'In Progress', true, 0.87),
      ($1, $4, 'Disburse Year 1 funding KES 50M', 'Release university matching funds for Year 1 research activities.', 'payment', '2024-12-31', 'Completed', false, null),
      ($1, $2, 'Quarterly progress report Q1 2025', 'Submit comprehensive research progress report including data milestones.', 'reporting', '2025-04-15', 'Pending', true, 0.88),
      ($1, $3, 'Complete preclinical efficacy study', 'Complete in-vivo efficacy testing of top 3 mRNA vaccine candidates.', 'milestone', '2025-09-30', 'Pending', false, null),
      ($1, $5, 'NACOSTI research permit renewal', 'Renew research permit with National Commission for Science, Technology and Innovation.', 'compliance', '2025-06-30', 'Pending', false, null)
  `, [MOU_RESEARCH, kemriUser, kemriUser, USER_ID, nacostiUser]);

  // Milestones for MOU 1
  await execute(`
    INSERT INTO milestones (mou_id, title, due_date, responsible_party_id, status, notes)
    VALUES
      ($1, 'Joint laboratory operational', '2024-06-30T00:00:00Z', $2, 'Done', 'Lab fully equipped and operational'),
      ($1, 'First grant submission', '2024-09-30T00:00:00Z', $3, 'Done', 'NIH R01 submitted'),
      ($1, 'Preclinical candidates selected', '2025-03-31T00:00:00Z', $2, 'In Progress', 'Testing top 5 candidates'),
      ($1, 'Phase I trial ready', '2025-12-31T00:00:00Z', $2, 'Pending', 'Protocol + ethics approval required'),
      ($1, 'Year 2 publication target', '2026-06-30T00:00:00Z', $3, 'Pending', 'Target: Nature Medicine or Lancet')
  `, [MOU_RESEARCH, kemriUser, USER_ID]);

  // Audit logs for MOU 1
  await execute(`
    INSERT INTO audit_logs (mou_id, user_id, action, entity_type, entity_id, new_values, ip_address, user_agent)
    VALUES
      ($1, $2, 'created', 'mou', $1, '{"status":"Draft","title":"Joint Research Partnership on Malaria Vaccine Development"}', '192.168.1.100', 'Mozilla/5.0'),
      ($1, $2, 'status_changed', 'mou', $1, '{"old_status":"Draft","new_status":"Pending Approval"}', '192.168.1.100', 'Mozilla/5.0'),
      ($1, $2, 'status_changed', 'mou', $1, '{"old_status":"Pending Approval","new_status":"Active"}', '192.168.1.100', 'Mozilla/5.0'),
      ($1, $2, 'party_approved', 'mou_party', $1, '{"party":"Kenyatta University","status":"Approved"}', '192.168.1.100', 'Mozilla/5.0'),
      ($1, $2, 'party_approved', 'mou_party', $1, '{"party":"KEMRI","status":"Approved"}', '192.168.1.100', 'Mozilla/5.0'),
      ($1, $2, 'obligation_completed', 'obligation', $1, '{"title":"Establish joint laboratory","status":"Completed"}', '192.168.1.100', 'Mozilla/5.0'),
      ($1, $2, 'obligation_completed', 'obligation', $1, '{"title":"Submit first grant application","status":"Completed"}', '192.168.1.100', 'Mozilla/5.0'),
      ($1, $2, 'payment_made', 'payment', $1, '{"amount":50000000,"currency":"KES","description":"Year 1 funding"}', '192.168.1.100', 'Mozilla/5.0')
  `, [MOU_RESEARCH, USER_ID]);

  // ══════════════════════════════════════════════════════════════════════════
  // 9. MOU 2 — ICT Service Agreement (Active)
  // ══════════════════════════════════════════════════════════════════════════
  console.log("📄 MOU 2: ICT Service Level Agreement (Active)...");
  await execute(`
    INSERT INTO mous (
      mou_id, reference_no, title, description, start_date, end_date,
      status, governing_law, agreement_type, business_objective,
      party_names, confidentiality_level, ip_terms, renewal_terms,
      termination_clause, tenant_id, owning_department_id, created_by,
      content_html, jurisdiction, is_finalized, version_no
    ) VALUES (
      $1, 'KU/2024/ICT-002',
      'Enterprise Cloud Infrastructure and Network Services Agreement',
      'Master service agreement for cloud hosting, campus network upgrade, and managed ICT services provided by Safaricom to Kenyatta University.',
      '2024-03-01', '2026-02-28',
      'Active', 'Laws of Kenya', 'Service Agreement',
      'Modernize university ICT infrastructure to support 40,000+ students and 5,000 staff with reliable, secure, and scalable technology services.',
      '["Kenyatta University", "Safaricom PLC"]',
      'confidential',
      'All university data remains the property of Kenyatta University. Safaricom shall not use university data for any purpose other than service delivery.',
      'Auto-renews annually. Either party may terminate with 180 days written notice.',
      'Termination for cause with 30 days cure period. Immediate termination for data breach.',
      $2, $3, $4,
      '<h1>Enterprise Cloud Infrastructure and Network Services Agreement</h1>
<p><strong>Effective Date:</strong> 1 March 2024</p>
<p><strong>Parties:</strong> Kenyatta University (''University'') and Safaricom PLC (''Provider'')</p>

<h2>1. Scope of Services</h2>
<p>The Provider shall deliver:</p>
<ul>
<li><strong>Cloud Hosting:</strong> Dedicated VMware cloud environment for university ERP (Oracle), LMS (Moodle), and student portal</li>
<li><strong>Campus Network:</strong> Upgrade and manage campus-wide WiFi6 network across 5 campuses (Main, South B, Kikuyu, Nairobi CBD, Pakawa)</li>
<li><strong>Managed Services:</strong> 24/7 NOC support, quarterly security audits, and disaster recovery</li>
<li><strong>Connectivity:</strong> 1Gbps dedicated internet link with 99.95% uptime SLA</li>
</ul>

<h2>2. Service Level Agreement</h2>
<table>
<tr><th>Service</th><th>SLA Target</th><th>Credit</th></tr>
<tr><td>Cloud Uptime</td><td>99.95%</td><td>5% monthly credit per 0.1% below target</td></tr>
<tr><td>Network Uptime</td><td>99.9%</td><td>3% monthly credit per 0.1% below target</td></tr>
<tr><td>Incident Response</td><td>15 minutes (critical), 4 hours (high)</td><td>N/A</td></tr>
</table>

<h2>3. Pricing</h2>
<p>Annual fee: KES 45 million (cloud) + KES 18 million (network) = KES 63 million/year</p>
<p>Payment: Quarterly in arrears within 30 days of invoice.</p>

<h2>4. Data Protection</h2>
<p>All data handling complies with the Kenya Data Protection Act 2019. Provider processes data only as instructed by University.</p>',
      'Kenya', true, 1
    )
    ON CONFLICT (reference_no) DO NOTHING
  `, [MOU_ICT, TENANT_ID, DEPT_ICT, USER_ID]);

  // Link parties to MOU 2
  await execute(`
    INSERT INTO mou_parties (mou_id, party_id, role, approval_role, approval_status, signed_at)
    VALUES
      ($1, $2, 'Client', 'University IT Director', 'Approved', '2024-02-25T11:00:00Z'),
      ($1, $3, 'Service Provider', 'Enterprise Account Manager', 'Approved', '2024-02-28T16:00:00Z')
    ON CONFLICT (mou_id, party_id) DO NOTHING
  `, [MOU_ICT, PARTY_KU, PARTY_SAFARICOM]);

  // Obligations for MOU 2
  console.log("  📋 Adding obligations...");
  await execute(`
    INSERT INTO obligations (mou_id, responsible_party_id, title, description, obligation_type, due_date, status, extracted_by_ai, ai_confidence_score)
    VALUES
      ($1, $2, 'Deploy cloud infrastructure', 'Provision and configure VMware cloud environment with Oracle ERP, Moodle LMS, and student portal.', 'delivery', '2024-06-30', 'Completed', false, null),
      ($1, $2, 'Complete campus WiFi6 rollout', 'Install and commission WiFi6 access points across all 5 campuses.', 'delivery', '2024-09-30', 'Completed', false, null),
      ($1, $3, 'Pay Q1 invoice KES 15.75M', 'Process first quarterly payment for cloud and network services.', 'payment', '2024-06-30', 'Completed', false, null),
      ($1, $2, 'Conduct security penetration test', 'Perform comprehensive security audit and pen test on all university-facing systems.', 'compliance', '2025-03-31', 'In Progress', true, 0.91),
      ($1, $3, 'Pay Q3 invoice KES 15.75M', 'Process quarterly payment.', 'payment', '2025-01-15', 'Pending', false, null),
      ($1, $2, 'Deliver quarterly SLA report', 'Provide uptime, incident, and performance metrics report.', 'reporting', '2025-04-30', 'Pending', true, 0.95)
  `, [MOU_ICT, safUser, USER_ID]);

  // Milestones for MOU 2
  await execute(`
    INSERT INTO milestones (mou_id, title, due_date, responsible_party_id, status, notes)
    VALUES
      ($1, 'Cloud infrastructure live', '2024-06-30T00:00:00Z', $2, 'Done', 'All services migrated'),
      ($1, 'WiFi6 campus-wide', '2024-09-30T00:00:00Z', $2, 'Done', '2,400 access points installed'),
      ($1, 'First annual review', '2025-03-01T00:00:00Z', $3, 'Done', 'Performance met targets'),
      ($1, 'Security audit complete', '2025-06-30T00:00:00Z', $2, 'Pending', 'Pen test scheduled'),
      ($1, 'Network upgrade Phase 2', '2025-12-31T00:00:00Z', $2, 'Pending', '400G backbone upgrade')
  `, [MOU_ICT, safUser, USER_ID]);

  // Audit logs for MOU 2
  await execute(`
    INSERT INTO audit_logs (mou_id, user_id, action, entity_type, entity_id, new_values, ip_address, user_agent)
    VALUES
      ($1, $2, 'created', 'mou', $1, '{"status":"Draft","title":"Enterprise Cloud Infrastructure and Network Services Agreement"}', '192.168.1.100', 'Mozilla/5.0'),
      ($1, $2, 'status_changed', 'mou', $1, '{"old_status":"Draft","new_status":"Pending Approval"}', '192.168.1.100', 'Mozilla/5.0'),
      ($1, $2, 'status_changed', 'mou', $1, '{"old_status":"Pending Approval","new_status":"Active"}', '192.168.1.100', 'Mozilla/5.0'),
      ($1, $2, 'payment_made', 'payment', $1, '{"amount":15750000,"currency":"KES","description":"Q1 2024 payment"}', '192.168.1.100', 'Mozilla/5.0')
  `, [MOU_ICT, USER_ID]);

  // ══════════════════════════════════════════════════════════════════════════
  // 10. MOU 3 — Student Exchange Partnership (Draft)
  // ══════════════════════════════════════════════════════════════════════════
  console.log("📄 MOU 3: Student Exchange Partnership (Draft)...");
  await execute(`
    INSERT INTO mous (
      mou_id, reference_no, title, description, start_date, end_date,
      status, governing_law, agreement_type, business_objective,
      party_names, confidentiality_level, ip_terms, renewal_terms,
      termination_clause, tenant_id, owning_department_id, created_by,
      content_html, jurisdiction, is_finalized, version_no
    ) VALUES (
      $1, 'KU/2024/EXC-003',
      'International Student and Faculty Exchange Program',
      'Partnership framework for reciprocal student and faculty exchange between Kenyatta University and University of Cape Town.',
      '2025-01-01', '2028-12-31',
      'Draft', 'Laws of Kenya', 'Partnership Agreement',
      'Enhance international academic collaboration, expose students to diverse learning environments, and strengthen research ties between East and Southern Africa.',
      '["Kenyatta University", "University of Cape Town"]',
      'internal',
      'Academic credits earned at the host institution shall be recognized. Intellectual property from collaborative teaching remains with the originating institution.',
      '3-year initial term with option to renew for additional 2-year periods.',
      'Either party may terminate with 12 months written notice before renewal date.',
      $2, $3, $4,
      '<h1>International Student and Faculty Exchange Program</h1>
<p><strong>Effective Date:</strong> 1 January 2025 (upon execution)</p>
<p><strong>Parties:</strong> Kenyatta University (''University A'') and University of Cape Town (''University B'')</p>

<h2>1. Purpose</h2>
<p>This Agreement establishes a reciprocal framework for the exchange of students and faculty between the Parties to promote academic excellence, cultural understanding, and research collaboration.</p>

<h2>2. Exchange Program Structure</h2>
<p><strong>Student Exchange:</strong></p>
<ul>
<li>Up to 10 students per semester (undergraduate and postgraduate)</li>
<li>Minimum GPA: 3.0 (on a 4.0 scale)</li>
<li>Exchange duration: 1 semester or 1 academic year</li>
<li>Credits recognized through existing credit transfer agreements</li>
</ul>

<p><strong>Faculty Exchange:</strong></p>
<ul>
<li>Up to 3 faculty per year for teaching or research visits</li>
<li>Duration: 2 weeks to 3 months</li>
<li>Travel and accommodation funded by sending institution</li>
</ul>

<h2>3. Financial Terms</h2>
<p>Each Party covers:</p>
<ul>
<li>International airfare for its own exchange participants</li>
<li>Tuition fees waived at host institution (reciprocal fee waiver)</li>
<li>Host institution provides assistance with accommodation sourcing</li>
</ul>

<h2>4. Academic Governance</h2>
<p>Exchange students remain enrolled at their home institution and are subject to the academic regulations of both institutions.</p>

<h2>5. Insurance and Liability</h2>
<p>Each Party is responsible for health and travel insurance coverage for its own exchange participants.</p>

<h2>6. Term</h2>
<p>This Agreement shall be effective for 3 years from the Effective Date, renewable for additional 2-year periods.</p>',
      'Kenya', false, 1
    )
    ON CONFLICT (reference_no) DO NOTHING
  `, [MOU_EXCHANGE, TENANT_ID, DEPT_LEGAL, USER_ID]);

  // Link parties to MOU 3
  await execute(`
    INSERT INTO mou_parties (mou_id, party_id, role, approval_role, approval_status, signed_at)
    VALUES
      ($1, $2, 'Home Institution', 'Academic Coordinator', 'Pending', null),
      ($1, $3, 'Host Institution', 'International Office', 'Pending', null)
    ON CONFLICT (mou_id, party_id) DO NOTHING
  `, [MOU_EXCHANGE, PARTY_KU, PARTY_UCT]);

  // Obligations for MOU 3
  console.log("  📋 Adding obligations...");
  await execute(`
    INSERT INTO obligations (mou_id, responsible_party_id, title, description, obligation_type, due_date, status, extracted_by_ai, ai_confidence_score)
    VALUES
      ($1, $2, 'Finalize exchange criteria', 'Develop and publish selection criteria, application process, and credit transfer guidelines.', 'delivery', '2024-11-30', 'In Progress', true, 0.86),
      ($1, $3, 'Appoint international office liaison', 'Designate a contact person at UCT International Office for exchange coordination.', 'delivery', '2024-10-31', 'Pending', false, null),
      ($1, $2, 'Secure budget allocation', 'Obtain approval from university finance committee for exchange program funding (KES 8M/year).', 'payment', '2024-12-15', 'Pending', false, null),
      ($1, $2, 'Submit joint report to MoE', 'File exchange program proposal with Ministry of Education for approval.', 'reporting', '2025-02-28', 'Pending', true, 0.82)
  `, [MOU_EXCHANGE, USER_ID, uctUser]);

  // Milestones for MOU 3
  await execute(`
    INSERT INTO milestones (mou_id, title, due_date, responsible_party_id, status, notes)
    VALUES
      ($1, 'MOU signed', '2025-01-01T00:00:00Z', $2, 'Pending', 'Awaiting VC signature'),
      ($1, 'First cohort selected', '2025-03-01T00:00:00Z', $2, 'Pending', 'Application portal opens Feb 2025'),
      ($1, 'First exchange semester', '2025-09-01T00:00:00Z', $3, 'Pending', '10 students from each side')
  `, [MOU_EXCHANGE, USER_ID, uctUser]);

  // Audit logs for MOU 3
  await execute(`
    INSERT INTO audit_logs (mou_id, user_id, action, entity_type, entity_id, new_values, ip_address, user_agent)
    VALUES
      ($1, $2, 'created', 'mou', $1, '{"status":"Draft","title":"International Student and Faculty Exchange Program"}', '192.168.1.100', 'Mozilla/5.0')
  `, [MOU_EXCHANGE, USER_ID]);

  // ══════════════════════════════════════════════════════════════════════════
  // 11. NOTIFICATIONS
  // ══════════════════════════════════════════════════════════════════════════
  console.log("🔔 Creating notifications...");
  await execute(`
    INSERT INTO notifications (user_id, type, title, body, entity_type, entity_id, is_read)
    VALUES
      ($1, 'mou_signed', 'Research MOU Signed', 'The Joint Research Partnership on Malaria Vaccine Development has been signed by all parties.', 'mou', $2, true),
      ($1, 'mou_finalized', 'ICT Agreement Finalized', 'The Enterprise Cloud Infrastructure agreement with Safaricom is now active.', 'mou', $3, true),
      ($1, 'mou_invite', 'Exchange Program Review Required', 'The Student Exchange Partnership with UCT requires your review and approval.', 'mou', $4, false),
      ($1, 'info', 'Obligation Due Soon', 'NACOSTI research permit renewal is due in 30 days.', 'obligation', $5, false),
      ($1, 'warning', 'Payment Overdue', 'Q3 payment to Safaricom (KES 15.75M) is due on 15 Jan 2025.', 'obligation', $6, false),
      ($1, 'critical', 'Security Audit Pending', 'The annual security penetration test with Safaricom must be completed by 31 March 2025.', 'obligation', $7, false)
  `, [USER_ID, MOU_RESEARCH, MOU_ICT, MOU_EXCHANGE, MOU_RESEARCH, MOU_ICT, MOU_ICT]);

  // ══════════════════════════════════════════════════════════════════════════
  // 12. MOU STAMPS (for finalized MOUs)
  // ══════════════════════════════════════════════════════════════════════════
  console.log("🔖 Creating stamps...");
  await execute(`
    INSERT INTO mou_stamps (stamp_id, mou_id, stamp_reference, stamp_status, stamp_date, kra_duty_amount, kra_reference, compliance_notes, registered_by)
    VALUES
      ('STAMP-2024-001', $1, 'KRA/DUTY/2024/RES-001', 'verified', '2024-01-20T10:00:00Z', 2000.00, 'KRA-REF-78901', 'Research collaboration stamp duty paid. Exempt under Science & Technology Act.', $2),
      ('STAMP-2024-002', $3, 'KRA/DUTY/2024/ICT-002', 'registered', '2024-03-05T14:00:00Z', 5000.00, 'KRA-REF-78902', 'Service agreement stamp duty. Payment confirmed via M-Pesa.', $2)
    ON CONFLICT (stamp_id) DO NOTHING
  `, [MOU_RESEARCH, USER_ID, MOU_ICT]);

  // ══════════════════════════════════════════════════════════════════════════
  // 13. MOU ANALYTICS
  // ══════════════════════════════════════════════════════════════════════════
  console.log("📊 Creating analytics...");
  await execute(`
    INSERT INTO mou_analytics (mou_id, total_obligations, completed_obligations, overdue_obligations, completion_percentage, total_amendments, last_activity_date)
    VALUES
      ($1, 7, 2, 0, 28.57, 0, '2025-01-15T10:00:00Z'),
      ($2, 6, 3, 0, 50.00, 0, '2025-01-10T14:00:00Z'),
      ($3, 4, 0, 0, 0.00, 0, '2024-12-01T09:00:00Z')
    ON CONFLICT (mou_id) DO NOTHING
  `, [MOU_RESEARCH, MOU_ICT, MOU_EXCHANGE]);

  // ══════════════════════════════════════════════════════════════════════════
  // 14. EXPERIENCE STATES
  // ══════════════════════════════════════════════════════════════════════════
  console.log("✨ Creating experience states...");
  await execute(`
    INSERT INTO experience_states (mou_id, profile_json)
    VALUES
      ($1, '{"phase":"active","risk_level":"low","engagement_score":85,"last_review":"2025-01-15","tags":["research","malaria","mRNA","KEMRI"],"notes":"Strong partnership. KEMRI lab fully operational."}'),
      ($2, '{"phase":"active","risk_level":"medium","engagement_score":72,"last_review":"2025-01-10","tags":["ict","cloud","safaricom","wifi"],"notes":"SLA targets met. Security audit pending."}'),
      ($3, '{"phase":"draft","risk_level":"low","engagement_score":45,"last_review":"2024-12-01","tags":["exchange","international","UCT","students"],"notes":"Awaiting VC approval. Budget approval needed."}')
    ON CONFLICT (mou_id) DO NOTHING
  `, [MOU_RESEARCH, MOU_ICT, MOU_EXCHANGE]);

  // ══════════════════════════════════════════════════════════════════════════
  // SUMMARY
  // ══════════════════════════════════════════════════════════════════════════
  console.log("\n" + "═".repeat(60));
  console.log("✅ Kevin's MVP account seeded successfully!");
  console.log("═".repeat(60));
  console.log(`
  🏫 Tenant:     Kenyatta University (enterprise)
  👤 Login:      kevin@kenyatta.ac.ke / Kevin@2024
  📧 Role:       Admin
  🏛️  Departments: Legal Affairs, Research & Innovation, ICT, Finance

  📄 MOUs Created:
  ┌──────────────────────────────────────────────────────┐
  │ 1. Research Collaboration (Active)                   │
  │    KU/2024/RES-001 — Malaria Vaccine with KEMRI     │
  │    7 obligations, 5 milestones, 8 audit logs        │
  │    Parties: Kenyatta University + KEMRI             │
  ├──────────────────────────────────────────────────────┤
  │ 2. ICT Service Agreement (Active)                    │
  │    KU/2024/ICT-002 — Cloud & Network with Safaricom │
  │    6 obligations, 5 milestones, 4 audit logs        │
  │    Parties: Kenyatta University + Safaricom PLC     │
  ├──────────────────────────────────────────────────────┤
  │ 3. Student Exchange (Draft)                          │
  │    KU/2024/EXC-003 — Exchange with UCT              │
  │    4 obligations, 3 milestones, 1 audit log         │
  │    Parties: Kenyatta University + UCT               │
  └──────────────────────────────────────────────────────┘

  🤝 5 Parties | 📇 6 Contacts | 📝 3 Templates
  🔔 6 Notifications | 🔖 2 Stamps | 📊 3 Analytics
  `);
}

main().then(() => Deno.exit(0)).catch((e) => {
  console.error("❌ Seed failed:", e);
  Deno.exit(1);
});
