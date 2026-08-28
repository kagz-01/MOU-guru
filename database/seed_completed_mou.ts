// database/seed_completed_mou.ts
// Seeds a fully completed, sealed, stamped and terminated MOU under Kevin's account.
// Run: deno run -A database/seed_completed_mou.ts

import { execute } from "./connection.ts";

const TENANT_ID   = "a1000000-0000-4000-8000-000000000001";
const USER_ID     = "b1000000-0000-4000-8000-000000000001";
const DEPT_LEGAL  = "c1000000-0000-4000-8000-000000000001";

const PARTY_KU      = "d1000000-0000-4000-8000-000000000001";
const PARTY_STRATH  = "d1000000-0000-4000-8000-000000000006";

const MOU_COMPLETED = "e1000000-0000-4000-8000-000000000004";

const CONTACT_KEVIN  = "f1000000-0000-4000-8000-000000000001";
const CONTACT_STRATH = "f1000000-0000-4000-8000-000000000006";

async function main() {
  console.log("🏆 Seeding completed MOU — Joint Library Digitization Program...\n");

  // 1. New party — Strathmore University
  console.log("  🏛️  Creating Strathmore University party...");
  await execute(`
    INSERT INTO parties (party_id, name, address, type, tenant_id)
    VALUES ($1, 'Strathmore University', 'Ole Sangale Rd, Madaraka, Nairobi', 'organization', $2)
    ON CONFLICT (party_id) DO UPDATE SET name = EXCLUDED.name
  `, [PARTY_STRATH, TENANT_ID]);

  // Contact for Strathmore
  await execute(`
    INSERT INTO contacts (contact_id, party_id, fullname, title, email, phone, is_primary)
    VALUES ($1, $2, 'Dr. Wanjiku Kamau', 'Director of Library Services', 'wkamau@strathmore.edu', '+254-720-123-456', true)
    ON CONFLICT (contact_id) DO NOTHING
  `, [CONTACT_STRATH, PARTY_STRATH]);

  // 2. Create the completed MOU
  console.log("  📄 Creating MOU: Joint Library Digitization Program...");
  await execute(`
    INSERT INTO mous (
      mou_id, reference_no, title, description, start_date, end_date,
      status, governing_law, agreement_type, business_objective,
      party_names, confidentiality_level, ip_terms, renewal_terms,
      termination_clause, tenant_id, owning_department_id, created_by,
      content_html, jurisdiction, is_finalized, finalized_at,
      version_no, stamp_status, stamp_reference, blockchain_tx_hash,
      signed_state, binding_metadata
    ) VALUES (
      $1, 'KU/2023/DIG-007',
      'Joint Library Digitization and Open Access Program',
      'Partnership between Kenyatta University and Strathmore University to jointly digitize 50,000+ academic texts,建立 a shared open-access digital repository, and provide cross-institutional library access for 80,000+ students and faculty.',
      '2023-01-15', '2025-01-14',
      'Terminated', 'Laws of Kenya', 'Research Collaboration',
      'Create East Africa''s largest open-access academic digital repository, enhancing research visibility and cross-institutional collaboration.',
      '["Kenyatta University", "Strathmore University"]',
      'internal',
      'All digitized content shall be jointly owned under Creative Commons CC-BY 4.0 license. Each party retains ownership of pre-existing materials.',
      'Agreement auto-renewed once for 1 year. Now terminated after successful completion of all milestones.',
      'Terminated by mutual agreement upon completion of all deliverables. No outstanding obligations remain.',
      $2, $3, $4,
      '<h1>Joint Library Digitization and Open Access Program</h1>
<p><strong>Memorandum of Understanding</strong></p>
<p>Entered into on 15 January 2023 between:</p>
<ul>
<li><strong>Party A:</strong> Kenyatta University ("the University"), represented by the Vice-Chancellor</li>
<li><strong>Party B:</strong> Strathmore University, represented by the Vice-Chancellor</li>
</ul>

<h2>1. Purpose and Scope</h2>
<p>This MOU establishes a collaborative framework for the joint digitization of academic library collections, creation of a shared open-access digital repository, and provision of cross-institutional library access.</p>

<h2>2. Objectives</h2>
<ul>
<li>Digitize 50,000+ academic texts spanning 15 disciplines</li>
<li>Build a shared Open Access Repository using DSpace 7.x platform</li>
<li>Provide cross-institutional e-library access for 80,000+ users</li>
<li>Train 40 library staff on digital preservation techniques</li>
<li>Ensure long-term sustainability through institutional commitment</li>
</ul>

<h2>3. Implementation Timeline</h2>
<table border="1" cellpadding="8">
<tr><th>Phase</th><th>Activity</th><th>Timeline</th></tr>
<tr><td>Phase 1</td><td>Infrastructure setup and pilot digitization (5,000 texts)</td><td>Jan–Jun 2023</td></tr>
<tr><td>Phase 2</td><td>Full-scale digitization (25,000 texts) and platform deployment</td><td>Jul 2023–Jun 2024</td></tr>
<tr><td>Phase 3</td><td>Remaining digitization (20,000 texts) and open access launch</td><td>Jul 2024–Dec 2024</td></tr>
</table>

<h2>4. Financial Contributions</h2>
<ul>
<li>Kenyatta University: KES 12 million (scanning equipment, 10 FTE staff, hosting)</li>
<li>Strathmore University: KES 8 million (software licenses, metadata specialists, training)</li>
<li>Joint external grant applications: Target KES 5 million from GET.invest /EIFL</li>
</ul>

<h2>5. Intellectual Property</h2>
<p>All digitized content licensed under CC-BY 4.0. Pre-existing materials remain property of originating institution. Metadata is jointly owned.</p>

<h2>6. Governance</h2>
<p>A Joint Steering Committee with 2 representatives from each institution meets monthly. Quarterly progress reports submitted to both Vice-Chancellors.</p>

<h2>7. Term and Completion</h2>
<p>Effective 15 January 2023 to 14 January 2025. Both parties confirm successful completion of all milestones. The digital repository is operational at repository.ku-strath.ac.ke with 52,347 digitized items.</p>

<p><em>This agreement has been fully executed and all obligations met. Signed and sealed.</em></p>',
      'Kenya', true, '2025-01-14T16:00:00Z',
      2, 'verified', 'KRA/eStamp/KU/2023/DIG-007/001',
      '0x7f3a8b2c1d4e5f6a9b0c3d2e1f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2',
      '{"parties":[
        {"party_id":"d1000000-0000-4000-8000-000000000001","name":"Kenyatta University","role":"Research Lead","signer_name":"Prof. James Odhiambo","signed_at":"2023-01-12T10:30:00Z","status":"Signed","clause":"description","signature_metadata":{"method":"type","ip":"41.89.0.1"}},
        {"party_id":"d1000000-0000-4000-8000-000000000006","name":"Strathmore University","role":"Research Partner","signer_name":"Dr. Wanjiku Kamau","signed_at":"2023-01-13T14:15:00Z","status":"Signed","clause":"description","signature_metadata":{"method":"draw","ip":"41.89.0.2"}}
      ]}',
      '{"description":true,"governing_law":true,"ip_terms":true,"renewal_terms":false,"termination_clause":true}'
    )
    ON CONFLICT (reference_no) DO UPDATE SET
      status = EXCLUDED.status,
      finalized_at = EXCLUDED.finalized_at,
      stamp_status = EXCLUDED.stamp_status,
      blockchain_tx_hash = EXCLUDED.blockchain_tx_hash,
      signed_state = EXCLUDED.signed_state
  `, [
    MOU_COMPLETED, TENANT_ID, DEPT_LEGAL, USER_ID,
  ]);

  // 3. Link parties
  console.log("  🤝 Linking parties...");
  await execute(`
    INSERT INTO mou_parties (mou_id, party_id, role, approval_role, approval_status, signed_at)
    VALUES
      ($1, $2, 'Research Lead', 'Lead Institution', 'Approved', '2023-01-12T10:30:00Z'),
      ($1, $3, 'Research Partner', 'Co-Investigator', 'Approved', '2023-01-13T14:15:00Z')
    ON CONFLICT (mou_id, party_id) DO UPDATE SET
      approval_status = EXCLUDED.approval_status,
      signed_at = EXCLUDED.signed_at
  `, [MOU_COMPLETED, PARTY_KU, PARTY_STRATH]);

  // 4. All obligations — COMPLETED
  console.log("  ✅ Seeding completed obligations...");
  await execute(`
    INSERT INTO obligations (mou_id, responsible_party_id, title, description, obligation_type, due_date, status, completion_date, extracted_by_ai, ai_confidence_score)
    VALUES
      ($1, $2, 'Digitize Phase 1: Pilot collection (5,000 texts)', 'Scan and process 5,000 academic texts from KU Main Library special collections using Epson DS-50000 scanners.', 'delivery', '2023-06-30', 'Completed', '2023-06-15', true, 0.95),
      ($1, $2, 'Deploy DSpace 7.x repository platform', 'Install, configure, and deploy the shared digital repository on Strathmore''s cloud infrastructure.', 'delivery', '2023-06-30', 'Completed', '2023-06-20', true, 0.92),
      ($1, $2, 'Train library staff on digital preservation', 'Conduct 5-day training workshop for 20 KU and 20 Strathmore library staff on metadata standards and digital preservation.', 'delivery', '2023-09-30', 'Completed', '2023-09-22', false, null),
      ($1, $2, 'Full-scale digitization: 25,000 texts', 'Process 25,000 additional texts from both institutions'' collections across 15 disciplines.', 'milestone', '2024-06-30', 'Completed', '2024-06-28', true, 0.88),
      ($1, $2, 'Integrate cross-institutional authentication', 'Implement Shibboleth/SAML SSO to allow KU students to access Strathmore''s e-resources and vice versa.', 'delivery', '2023-12-31', 'Completed', '2023-12-18', true, 0.91),
      ($1, $2, 'Disburse KU contribution KES 12M', 'Release university matching funds for scanning equipment, staff, and hosting infrastructure.', 'payment', '2023-03-31', 'Completed', '2023-03-28', false, null),
      ($1, $2, 'Disburse Strathmore contribution KES 8M', 'Release Strathmore''s contribution for software licenses, metadata specialists, and training.', 'payment', '2023-03-31', 'Completed', '2023-03-30', false, null),
      ($1, $2, 'Final digitization: 20,000 texts', 'Process remaining 20,000 texts to reach the 50,000 target. Complete metadata indexing and quality assurance.', 'milestone', '2024-12-31', 'Completed', '2024-12-15', true, 0.89),
      ($1, $2, 'Launch Open Access Repository', 'Public launch of repository.ku-strath.ac.ke with full-text search, DOI minting via DataCite, and OAI-PMH harvesting.', 'milestone', '2024-06-30', 'Completed', '2024-07-01', true, 0.94),
      ($1, $2, 'Submit quarterly progress reports', 'Submit all required quarterly progress reports (8 reports total over 2 years) to both Vice-Chancellors.', 'reporting', '2024-12-31', 'Completed', '2024-12-30', false, null),
      ($1, $2, 'Complete cross-institutional e-library access', 'Enable 80,000+ students and faculty to access combined digital collections from both institutions.', 'delivery', '2024-06-30', 'Completed', '2024-06-25', true, 0.93),
      ($1, $2, 'EIFL Open Access grant reporting', 'Submit final grant utilization report to EIFL for the KES 3.2M sub-grant received.', 'compliance', '2024-12-31', 'Completed', '2024-12-20', false, null)
  `, [MOU_COMPLETED, USER_ID]);

  // 5. Milestones — ALL DONE
  console.log("  🏁 Seeding completed milestones...");
  await execute(`
    INSERT INTO milestones (mou_id, title, due_date, responsible_party_id, status, notes)
    VALUES
      ($1, 'Pilot collection digitized (5,000 texts)', '2023-06-30T00:00:00Z', $2, 'Done', 'Completed 2 weeks early'),
      ($1, 'DSpace platform deployed', '2023-06-30T00:00:00Z', $3, 'Done', 'Live at repository.ku-strath.ac.ke'),
      ($1, 'Staff training completed', '2023-09-30T00:00:00Z', $2, 'Done', '40 staff trained across both institutions'),
      ($1, 'SSO integration live', '2023-12-31T00:00:00Z', $3, 'Done', 'Shibboleth SSO operational'),
      ($1, 'Full-scale digitization (25,000 texts)', '2024-06-30T00:00:00Z', $2, 'Done', '25,847 texts processed'),
      ($1, 'Open Access Repository public launch', '2024-07-01T00:00:00Z', $3, 'Done', 'Launched with 30,000+ items'),
      ($1, 'Final digitization (20,000 texts)', '2024-12-31T00:00:00Z', $2, 'Done', 'Total: 52,347 digitized texts'),
      ($1, 'Cross-institutional access enabled', '2024-06-30T00:00:00Z', $2, 'Done', '82,000+ users with access'),
      ($1, 'Final report and project closure', '2025-01-14T00:00:00Z', $2, 'Done', 'All milestones met. Agreement terminated by completion.')
  `, [MOU_COMPLETED, PARTY_KU, PARTY_STRATH]);

  // 6. Audit logs — full lifecycle
  console.log("  📋 Seeding audit trail...");
  await execute(`
    INSERT INTO audit_logs (mou_id, user_id, action, entity_type, entity_id, new_values, ip_address, user_agent)
    VALUES
      ($1, $2, 'created', 'mou', $1, '{"status":"Draft","title":"Joint Library Digitization and Open Access Program"}', '192.168.1.10', 'Mozilla/5.0'),
      ($1, $2, 'status_changed', 'mou', $1, '{"old_status":"Draft","new_status":"Pending Approval"}', '192.168.1.10', 'Mozilla/5.0'),
      ($1, $2, 'party_approved', 'mou_party', $1, '{"party":"Kenyatta University","status":"Approved"}', '192.168.1.10', 'Mozilla/5.0'),
      ($1, $2, 'party_approved', 'mou_party', $1, '{"party":"Strathmore University","status":"Approved"}', '192.168.1.10', 'Mozilla/5.0'),
      ($1, $2, 'signed', 'mou', $1, '{"party":"Kenyatta University","signer":"Prof. James Odhiambo"}', '192.168.1.10', 'Mozilla/5.0'),
      ($1, $2, 'signed', 'mou', $1, '{"party":"Strathmore University","signer":"Dr. Wanjiku Kamau"}', '192.168.1.10', 'Mozilla/5.0'),
      ($1, $2, 'status_changed', 'mou', $1, '{"old_status":"Pending Approval","new_status":"Active"}', '192.168.1.10', 'Mozilla/5.0'),
      ($1, $2, 'sealed', 'mou', $1, '{"blockchain_tx_hash":"0x7f3a8b2c..."}', '192.168.1.10', 'Mozilla/5.0'),
      ($1, $2, 'stamped', 'mou_stamp', $1, '{"stamp_status":"verified","kra_duty_amount":12500,"stamp_reference":"KRA/eStamp/KU/2023/DIG-007/001"}', '192.168.1.10', 'Mozilla/5.0'),
      ($1, $2, 'obligation_completed', 'obligation', $1, '{"title":"Pilot collection digitized","completed":"2023-06-15"}', '192.168.1.10', 'Mozilla/5.0'),
      ($1, $2, 'obligation_completed', 'obligation', $1, '{"title":"DSpace platform deployed","completed":"2023-06-20"}', '192.168.1.10', 'Mozilla/5.0'),
      ($1, $2, 'obligation_completed', 'obligation', $1, '{"title":"Staff training completed","completed":"2023-09-22"}', '192.168.1.10', 'Mozilla/5.0'),
      ($1, $2, 'obligation_completed', 'obligation', $1, '{"title":"SSO integration live","completed":"2023-12-18"}', '192.168.1.10', 'Mozilla/5.0'),
      ($1, $2, 'obligation_completed', 'obligation', $1, '{"title":"KU funds disbursed","amount":12000000}', '192.168.1.10', 'Mozilla/5.0'),
      ($1, $2, 'obligation_completed', 'obligation', $1, '{"title":"Strathmore funds disbursed","amount":8000000}', '192.168.1.10', 'Mozilla/5.0'),
      ($1, $2, 'obligation_completed', 'obligation', $1, '{"title":"Full-scale digitization complete","count":25847}', '192.168.1.10', 'Mozilla/5.0'),
      ($1, $2, 'obligation_completed', 'obligation', $1, '{"title":"Open Access Repository launched"}', '192.168.1.10', 'Mozilla/5.0'),
      ($1, $2, 'obligation_completed', 'obligation', $1, '{"title":"Final digitization complete","total":52347}', '192.168.1.10', 'Mozilla/5.0'),
      ($1, $2, 'obligation_completed', 'obligation', $1, '{"title":"Cross-institutional access enabled","users":82000}', '192.168.1.10', 'Mozilla/5.0'),
      ($1, $2, 'status_changed', 'mou', $1, '{"old_status":"Active","new_status":"Terminated","reason":"All obligations completed successfully"}', '192.168.1.10', 'Mozilla/5.0')
  `, [MOU_COMPLETED, USER_ID]);

  // 7. Stamp — verified
  console.log("  🔏 Creating verified stamp...");
  await execute(`
    INSERT INTO mou_stamps (
      stamp_id, mou_id, stamp_reference, stamp_status, stamp_date,
      kra_duty_amount, kra_reference, stamp_metadata, compliance_notes,
      registered_by, created_at, updated_at
    ) VALUES (
      'ESTAMP/KU/2023/DIG-007', $1,
      'KRA/eStamp/KU/2023/DIG-007/001', 'verified', '2024-07-15T10:00:00Z',
      12500.00, 'KRA-REF-2024-78432',
      '{"stamp_type":"eStamp Kenya","stamp_authority":"Kenya Revenue Authority","digital_certificate":"eCert-KU-2023-007","verification_url":"https://estamp.kra.go.ke/verify/78432","compliance_standard":"ICT Authority Digital Signature Guidelines 2023"}',
      'Fully compliant. KRA duty of KES 12,500 paid. Digital certificate verified. Agreement meets all Kenyan legal requirements for binding MOUs.',
      $2, '2024-07-15T10:00:00Z', '2025-01-14T16:00:00Z'
    )
    ON CONFLICT (stamp_id) DO UPDATE SET
      stamp_status = EXCLUDED.stamp_status,
      stamp_date = EXCLUDED.stamp_date,
      kra_duty_amount = EXCLUDED.kra_duty_amount,
      updated_at = EXCLUDED.updated_at
  `, [MOU_COMPLETED, USER_ID]);

  // 8. Notifications
  console.log("  🔔 Seeding notifications...");
  await execute(`
    INSERT INTO notifications (user_id, type, title, body, is_read, entity_type, entity_id, created_at)
    VALUES
      ($1, 'mou_finalized', '🏆 Agreement Completed!', 'The Joint Library Digitization Program has been successfully completed. All 12 obligations met. Agreement terminated.', false, 'mou', $2, '2025-01-14T16:00:00Z'),
      ($1, 'mou_signed', '🔏 E-Stamp Verified', 'Your eStamp for the Joint Library Digitization Program has been verified by KRA. Duty: KES 12,500.', false, 'mou', $2, '2024-07-15T10:00:00Z'),
      ($1, 'info', '🏁 Final Milestone Achieved', 'All 52,347 texts digitized. Open Access Repository operational. Cross-institutional access enabled for 82,000+ users.', false, 'mou', $2, '2024-12-31T00:00:00Z')
  `, [USER_ID, MOU_COMPLETED]);

  console.log("\n✅ Completed MOU seeded successfully!");
  console.log(`   MOU ID: ${MOU_COMPLETED}`);
  console.log(`   Reference: KU/2023/DIG-007`);
  console.log(`   Status: Terminated (all obligations completed)`);
  console.log(`   Stamp: Verified (KES 12,500 KRA duty)`);
  console.log(`   Blockchain: Sealed with tx hash`);
  console.log(`   Obligations: 12/12 Completed`);
  console.log(`   Milestones: 9/9 Done`);
  console.log(`   Parties: Both signed and approved\n`);
}

main().catch(console.error);
