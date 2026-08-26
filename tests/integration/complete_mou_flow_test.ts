// @ts-nocheck: Full MOU lifecycle integration test with mock DB
import { assertEquals, assertExists } from "https://deno.land/std@0.216.0/assert/mod.ts";
import { setMockConnectionOverride } from "../../database/connection.ts";
import { createJWT } from "../../utils/auth.ts";
import { handler as createHandler } from "../../backend/routes/api/mou/create.ts";

Deno.env.set("MOCK_DB", "true");
Deno.env.set("JWT_SECRET", "test-jwt-secret");
Deno.env.set("ENABLE_CRON", "false");

// ============================================================================
// SAMPLE MOU PAYLOADS
// ============================================================================

const NDA_PAYLOAD = {
  reference_no: "MOU-2026-001",
  title: "Non-Disclosure Agreement between KU and JKUAT",
  description:
    "This Memorandum of Understanding establishes a framework for the exchange of confidential academic and research information between Kenyatta University and Jomo Kenyatta University of Agriculture and Technology.",
  start_date: "2026-08-29",
  end_date: "2028-01-01",
  agreement_type: "Non-Disclosure Agreement",
  business_objective:
    "Facilitate the transfer of students and sharing of academic resources between the two institutions while protecting confidential student data including names and age.",
  party_names: ["Kenyatta University", "Jomo Kenyatta University of Agriculture and Technology"],
  governing_law: "Laws of Kenya",
  confidentiality_level: "confidential",
  confidentiality_duration: "2 years",
  ip_terms:
    "All intellectual property developed during this collaboration shall remain the property of the developing institution unless otherwise agreed in writing.",
  renewal_terms:
    "This agreement may be renewed for additional one-year periods upon written consent of both parties.",
  termination_clause:
    "Either party may terminate this agreement with three (3) months written notice to the other party.",
  non_compete: true,
  non_solicitation: true,
  binding_metadata: {
    description: true,
    governing_law: true,
    ip_terms: true,
    renewal_terms: true,
    termination_clause: true,
  },
  content_html: generateNDAContent(),
};

const PARTNERSHIP_PAYLOAD = {
  reference_no: "MOU-2026-002",
  title: "Strategic Partnership Agreement - Nairobi Tech Hub & Mombasa Innovation Center",
  description:
    "A partnership agreement to establish joint innovation programs, share technology infrastructure, and co-develop solutions for the East African market.",
  start_date: "2026-09-01",
  end_date: "2029-08-31",
  agreement_type: "Partnership Agreement",
  business_objective:
    "Create a joint innovation hub that combines Nairobi's tech ecosystem with Mombasa's growing digital economy to serve the East African Community.",
  party_names: [
    "Nairobi Tech Hub Ltd",
    "Mombasa Innovation Center",
    "East African Development Fund",
  ],
  governing_law: "Laws of Kenya",
  confidentiality_level: "confidential",
  ip_terms:
    "Jointly developed IP shall be owned jointly by the parties. Each party retains rights to pre-existing IP.",
  renewal_terms:
    "Automatic renewal for successive two-year periods unless either party provides 6 months notice of non-renewal.",
  termination_clause:
    "This agreement may be terminated by mutual written consent or by either party with 6 months written notice.",
  equity_split: "40-30-30 between Nairobi Tech Hub, Mombasa Innovation Center, and EADF",
  capital_contributions:
    "Nairobi Tech Hub: KES 5M cash + infrastructure. Mombasa Innovation Center: KES 3M cash + facilities. EADF: KES 10M investment fund.",
  governance_structure:
    "Joint Steering Committee with 2 representatives from each party. Decisions require 2/3 majority.",
  profit_sharing:
    "Net profits distributed 40% Nairobi, 30% Mombasa, 30% EADF after reinvestment reserve of 20%.",
  decision_making:
    "Operational decisions by simple majority. Strategic decisions require 2/3 majority of Steering Committee.",
  binding_metadata: {
    description: true,
    governing_law: true,
    ip_terms: true,
    renewal_terms: true,
    termination_clause: true,
    equity_split: true,
    capital_contributions: true,
    governance_structure: true,
    profit_sharing: true,
    decision_making: true,
  },
  content_html: generatePartnershipContent(),
};

const SERVICE_PAYLOAD = {
  reference_no: "MOU-2026-003",
  title: "ICT Service Level Agreement - County Government of Nakuru",
  description:
    "Service level agreement for the provision of ICT infrastructure maintenance, support, and digital transformation services.",
  start_date: "2026-10-01",
  end_date: "2027-09-30",
  agreement_type: "Service Agreement",
  business_objective:
    "Ensure 99.9% uptime for critical government systems and provide 24/7 technical support for digital service delivery.",
  party_names: ["County Government of Nakuru", "Savannah Digital Solutions Ltd"],
  governing_law: "Laws of Kenya",
  confidentiality_level: "internal",
  sla_metrics:
    "System uptime: 99.9%. Response time for critical issues: 1 hour. Resolution time: 4 hours. Monthly reporting.",
  payment_terms:
    "KES 2.5M per quarter, payable within 30 days of invoice. Late payments attract 2% monthly interest.",
  ip_terms:
    "All custom software developed under this agreement shall be owned by the County Government of Nakuru.",
  renewal_terms:
    "Subject to annual performance review. Automatic renewal if performance targets are met.",
  termination_clause:
    "Either party may terminate with 3 months notice. Immediate termination for material breach.",
  binding_metadata: {
    description: true,
    governing_law: true,
    sla_metrics: true,
    payment_terms: true,
    ip_terms: true,
    renewal_terms: true,
    termination_clause: true,
  },
  content_html: generateServiceContent(),
};

// ============================================================================
// HTML CONTENT GENERATORS
// ============================================================================

function generateNDAContent(): string {
  return `
<h1>MEMORANDUM OF UNDERSTANDING</h1>
<h2>Non-Disclosure Agreement</h2>

<h3>1. PARTIES</h3>
<p><strong>Party A:</strong> Kenyatta University (hereinafter referred to as "KU")</p>
<p><strong>Party B:</strong> Jomo Kenyatta University of Agriculture and Technology (hereinafter referred to as "JKUAT")</p>

<h3>2. PURPOSE</h3>
<p>This Memorandum of Understanding (hereinafter referred to as "this Agreement") is entered into for the purpose of establishing a framework for the exchange of confidential academic and research information between the two institutions, with specific focus on the transfer of students and sharing of academic resources.</p>

<h3>3. SCOPE OF CONFIDENTIALITY</h3>
<p>The parties agree to maintain strict confidentiality of all student data exchanged under this agreement, including but not limited to:</p>
<ul>
  <li>Student names and identification numbers</li>
  <li>Student age and demographic information</li>
  <li>Academic records and transcripts</li>
  <li>Research data and findings</li>
  <li>Institutional strategies and methodologies</li>
</ul>

<h3>4. DURATION</h3>
<p>This Agreement shall commence on <strong>29th August 2026</strong> and shall remain in force until <strong>1st January 2028</strong>, unless terminated earlier in accordance with the provisions of this Agreement.</p>

<h3>5. CONFIDENTIALITY OBLIGATIONS</h3>
<p>Each party agrees to:</p>
<ol>
  <li>Use the confidential information solely for the purposes outlined in this Agreement</li>
  <li>Not disclose confidential information to any third party without prior written consent</li>
  <li>Implement appropriate security measures to protect confidential data</li>
  <li>Ensure that only authorized personnel have access to confidential information</li>
  <li>Return or destroy all confidential information upon termination of this Agreement</li>
</ol>

<h3>6. NON-COMPETE CLAUSE</h3>
<p>During the term of this Agreement and for a period of <strong>one (1) year</strong> following its termination, neither party shall directly or indirectly engage in any activity that competes with the joint programs established under this Agreement without prior written consent of the other party.</p>

<h3>7. NON-SOLICITATION CLAUSE</h3>
<p>Neither party shall, during the term of this Agreement or for a period of <strong>one (1) year</strong> thereafter, solicit or recruit students, staff, or faculty members who are involved in the programs covered by this Agreement.</p>

<h3>8. INTELLECTUAL PROPERTY RIGHTS</h3>
<p>All intellectual property developed during this collaboration shall remain the property of the developing institution unless otherwise agreed in writing. Joint developments shall be jointly owned, with each party having the right to use such IP without accounting to the other.</p>

<h3>9. GOVERNING LAW</h3>
<p>This Agreement shall be governed by and construed in accordance with the <strong>Laws of Kenya</strong>. Any disputes arising from this Agreement shall be resolved through arbitration in Nairobi, Kenya.</p>

<h3>10. TERMINATION</h3>
<p>Either party may terminate this Agreement by providing <strong>three (3) months</strong> written notice to the other party. Termination shall not affect any rights or obligations that have accrued prior to the date of termination.</p>

<h3>11. AMENDMENTS</h3>
<p>No amendment to this Agreement shall be valid unless made in writing and signed by authorized representatives of both parties.</p>

<h3>12. ENTIRE AGREEMENT</h3>
<p>This Agreement constitutes the entire understanding between the parties with respect to the subject matter hereof and supersedes all prior negotiations, discussions, and agreements.</p>

<hr>
<p><strong>IN WITNESS WHEREOF</strong>, the parties have executed this Agreement as of the date first written above.</p>

<table style="width:100%; border-collapse:collapse; margin-top:20px;">
  <tr>
    <td style="width:50%; padding:10px; vertical-align:top;">
      <p><strong>For and on behalf of Kenyatta University:</strong></p>
      <br><br>
      <p>_________________________</p>
      <p>Name:</p>
      <p>Title:</p>
      <p>Date:</p>
    </td>
    <td style="width:50%; padding:10px; vertical-align:top;">
      <p><strong>For and on behalf of JKUAT:</strong></p>
      <br><br>
      <p>_________________________</p>
      <p>Name:</p>
      <p>Title:</p>
      <p>Date:</p>
    </td>
  </tr>
</table>`;
}

function generatePartnershipContent(): string {
  return `
<h1>MEMORANDUM OF UNDERSTANDING</h1>
<h2>Strategic Partnership Agreement</h2>

<h3>1. PARTIES</h3>
<p><strong>Party A:</strong> Nairobi Tech Hub Ltd (Company No. XXXXX)</p>
<p><strong>Party B:</strong> Mombasa Innovation Center (Registration No. XXXXX)</p>
<p><strong>Party C:</strong> East African Development Fund (Fund No. XXXXX)</p>

<h3>2. PURPOSE AND OBJECTIVE</h3>
<p>This Agreement establishes a strategic partnership to create a joint innovation hub that combines Nairobi's tech ecosystem with Mombasa's growing digital economy to serve the East African Community. The partnership aims to:</p>
<ul>
  <li>Develop joint innovation programs</li>
  <li>Share technology infrastructure</li>
  <li>Co-develop digital solutions for the East African market</li>
  <li>Foster entrepreneurship and startup growth</li>
</ul>

<h3>3. TERM</h3>
<p>This Agreement shall commence on <strong>1st September 2026</strong> and shall remain in force until <strong>31st August 2029</strong>, a period of three (3) years.</p>

<h3>4. CAPITAL CONTRIBUTIONS</h3>
<p>Each party shall contribute the following to the partnership:</p>
<table style="width:100%; border-collapse:collapse; border:1px solid #ccc;">
  <tr style="background:#f5f5f5;">
    <th style="border:1px solid #ccc; padding:8px;">Party</th>
    <th style="border:1px solid #ccc; padding:8px;">Cash Contribution</th>
    <th style="border:1px solid #ccc; padding:8px;">In-Kind Contribution</th>
  </tr>
  <tr>
    <td style="border:1px solid #ccc; padding:8px;">Nairobi Tech Hub Ltd</td>
    <td style="border:1px solid #ccc; padding:8px;">KES 5,000,000</td>
    <td style="border:1px solid #ccc; padding:8px;">Office infrastructure and equipment</td>
  </tr>
  <tr>
    <td style="border:1px solid #ccc; padding:8px;">Mombasa Innovation Center</td>
    <td style="border:1px solid #ccc; padding:8px;">KES 3,000,000</td>
    <td style="border:1px solid #ccc; padding:8px;">Facilities and local network</td>
  </tr>
  <tr>
    <td style="border:1px solid #ccc; padding:8px;">East African Development Fund</td>
    <td style="border:1px solid #ccc; padding:8px;">KES 10,000,000</td>
    <td style="border:1px solid #ccc; padding:8px;">Investment fund management</td>
  </tr>
</table>

<h3>5. EQUITY SPLIT</h3>
<p>Ownership in the joint venture shall be divided as follows:</p>
<ul>
  <li>Nairobi Tech Hub Ltd: <strong>40%</strong></li>
  <li>Mombasa Innovation Center: <strong>30%</strong></li>
  <li>East African Development Fund: <strong>30%</strong></li>
</ul>

<h3>6. GOVERNANCE STRUCTURE</h3>
<p>The partnership shall be governed by a <strong>Joint Steering Committee</strong> comprising:</p>
<ul>
  <li>Two (2) representatives from Nairobi Tech Hub Ltd</li>
  <li>Two (2) representatives from Mombasa Innovation Center</li>
  <li>Two (2) representatives from East African Development Fund</li>
</ul>
<p>Decisions of the Steering Committee shall require a <strong>two-thirds (2/3) majority</strong> for strategic matters and a simple majority for operational decisions.</p>

<h3>7. DECISION MAKING</h3>
<p><strong>Operational Decisions:</strong> Simple majority of Steering Committee members present.</p>
<p><strong>Strategic Decisions:</strong> Two-thirds (2/3) majority of the Steering Committee, including at least one representative from each party.</p>
<p><strong>Reserved Matters:</strong> Changes to equity split, additional capital calls, admission of new partners, and dissolution require unanimous consent.</p>

<h3>8. PROFIT SHARING</h3>
<p>Net profits of the partnership shall be distributed as follows:</p>
<ol>
  <li>First, a reinvestment reserve of <strong>20%</strong> of net profits shall be set aside</li>
  <li>Remaining profits distributed:
    <ul>
      <li>Nairobi Tech Hub Ltd: 40%</li>
      <li>Mombasa Innovation Center: 30%</li>
      <li>East African Development Fund: 30%</li>
    </ul>
  </li>
</ol>
<p>Distributions shall be made quarterly within 30 days of the end of each financial quarter.</p>

<h3>9. INTELLECTUAL PROPERTY</h3>
<p><strong>Pre-Existing IP:</strong> Each party retains full ownership of its pre-existing intellectual property.</p>
<p><strong>Joint IP:</strong> Intellectual property jointly developed during the partnership shall be owned jointly by all parties, with each party having the right to use such IP without accounting to the others.</p>
<p><strong>Solo IP:</strong> IP developed independently by one party shall remain the sole property of that party.</p>

<h3>10. CONFIDENTIALITY</h3>
<p>All parties agree to maintain strict confidentiality of proprietary information, trade secrets, and business strategies shared during the partnership. This obligation survives termination for a period of <strong>three (3) years</strong>.</p>

<h3>11. NON-COMPETE</h3>
<p>During the term of this Agreement and for <strong>two (2) years</strong> following termination, no party shall directly compete with the partnership's activities within the East African Community without prior written consent.</p>

<h3>12. TERMINATION</h3>
<p>This Agreement may be terminated:</p>
<ul>
  <li>By mutual written consent of all parties</li>
  <li>By either party with <strong>six (6) months</strong> written notice</li>
  <li>Immediately upon material breach that remains uncured for 30 days after written notice</li>
  <li>Upon insolvency or bankruptcy of any party</li>
</ul>

<h3>13. GOVERNING LAW</h3>
<p>This Agreement shall be governed by the <strong>Laws of Kenya</strong>. Disputes shall be resolved through arbitration under the Nairobi Centre for International Arbitration (NCIA) rules.</p>

<h3>14. FORCE MAJEURE</h3>
<p>Neither party shall be liable for failure to perform due to circumstances beyond its reasonable control, including natural disasters, pandemics, government actions, or civil unrest.</p>

<hr>
<p><strong>IN WITNESS WHEREOF</strong>, the parties have executed this Agreement as of the date first written above.</p>

<table style="width:100%; border-collapse:collapse; margin-top:20px;">
  <tr>
    <td style="width:33%; padding:10px; vertical-align:top;">
      <p><strong>Nairobi Tech Hub Ltd:</strong></p>
      <br><br>
      <p>_________________________</p>
      <p>Name:</p>
      <p>Title:</p>
      <p>Date:</p>
    </td>
    <td style="width:33%; padding:10px; vertical-align:top;">
      <p><strong>Mombasa Innovation Center:</strong></p>
      <br><br>
      <p>_________________________</p>
      <p>Name:</p>
      <p>Title:</p>
      <p>Date:</p>
    </td>
    <td style="width:33%; padding:10px; vertical-align:top;">
      <p><strong>East African Development Fund:</strong></p>
      <br><br>
      <p>_________________________</p>
      <p>Name:</p>
      <p>Title:</p>
      <p>Date:</p>
    </td>
  </tr>
</table>`;
}

function generateServiceContent(): string {
  return `
<h1>MEMORANDUM OF UNDERSTANDING</h1>
<h2>Service Level Agreement</h2>

<h3>1. PARTIES</h3>
<p><strong>Client:</strong> County Government of Nakuru (hereinafter referred to as "the County")</p>
<p><strong>Service Provider:</strong> Savannah Digital Solutions Ltd (hereinafter referred to as "SDS")</p>

<h3>2. PURPOSE</h3>
<p>This Agreement sets forth the terms and conditions for the provision of ICT infrastructure maintenance, technical support, and digital transformation services by SDS to the County.</p>

<h3>3. TERM</h3>
<p>This Agreement shall commence on <strong>1st October 2026</strong> and shall remain in force until <strong>30th September 2027</strong>, a period of one (1) year.</p>

<h3>4. SCOPE OF SERVICES</h3>
<p>SDS shall provide the following services:</p>
<ul>
  <li>24/7 monitoring and maintenance of ICT infrastructure</li>
  <li>Help desk support for all county employees</li>
  <li>Network security management and incident response</li>
  <li>Software updates and patch management</li>
  <li>Data backup and disaster recovery services</li>
  <li>Digital transformation consulting and implementation</li>
</ul>

<h3>5. SERVICE LEVEL TARGETS (SLA METRICS)</h3>
<table style="width:100%; border-collapse:collapse; border:1px solid #ccc;">
  <tr style="background:#f5f5f5;">
    <th style="border:1px solid #ccc; padding:8px;">Metric</th>
    <th style="border:1px solid #ccc; padding:8px;">Target</th>
    <th style="border:1px solid #ccc; padding:8px;">Measurement</th>
  </tr>
  <tr>
    <td style="border:1px solid #ccc; padding:8px;">System Uptime</td>
    <td style="border:1px solid #ccc; padding:8px;">99.9%</td>
    <td style="border:1px solid #ccc; padding:8px;">Monthly</td>
  </tr>
  <tr>
    <td style="border:1px solid #ccc; padding:8px;">Critical Issue Response</td>
    <td style="border:1px solid #ccc; padding:8px;">1 hour</td>
    <td style="border:1px solid #ccc; padding:8px;">Per incident</td>
  </tr>
  <tr>
    <td style="border:1px solid #ccc; padding:8px;">Critical Issue Resolution</td>
    <td style="border:1px solid #ccc; padding:8px;">4 hours</td>
    <td style="border:1px solid #ccc; padding:8px;">Per incident</td>
  </tr>
  <tr>
    <td style="border:1px solid #ccc; padding:8px;">Minor Issue Resolution</td>
    <td style="border:1px solid #ccc; padding:8px;">24 hours</td>
    <td style="border:1px solid #ccc; padding:8px;">Per incident</td>
  </tr>
  <tr>
    <td style="border:1px solid #ccc; padding:8px;">Monthly Report</td>
    <td style="border:1px solid #ccc; padding:8px;">By 5th of month</td>
    <td style="border:1px solid #ccc; padding:8px;">Monthly</td>
  </tr>
</table>

<h3>6. PAYMENT TERMS</h3>
<p>The County shall pay SDS a service fee of <strong>KES 2,500,000 per quarter</strong>, payable within thirty (30) days of receipt of invoice. Late payments shall attract interest at the rate of <strong>2% per month</strong>.</p>

<h3>7. INTELLECTUAL PROPERTY</h3>
<p>All custom software, documentation, and materials developed specifically for the County under this Agreement shall be the exclusive property of the County Government of Nakuru. SDS retains ownership of its pre-existing tools and methodologies.</p>

<h3>8. PERFORMANCE REVIEW</h3>
<p>The parties shall conduct quarterly performance reviews to assess SLA compliance. If SDS fails to meet SLA targets for two consecutive quarters, the County may:</p>
<ul>
  <li>Require a performance improvement plan</li>
  <li>Withhold up to 10% of quarterly payments</li>
  <li>Terminate this Agreement with 3 months notice</li>
</ul>

<h3>9. RENEWAL</h3>
<p>This Agreement is subject to annual performance review. It shall automatically renew for successive one-year periods if SDS meets or exceeds SLA targets, unless either party provides 3 months written notice of non-renewal.</p>

<h3>10. TERMINATION</h3>
<p>Either party may terminate this Agreement by providing <strong>three (3) months</strong> written notice. Immediate termination is permitted in cases of:</p>
<ul>
  <li>Material breach that remains uncured for 30 days after written notice</li>
  <li>Insolvency or bankruptcy of either party</li>
  <li>Violation of anti-corruption or data protection laws</li>
</ul>

<h3>11. CONFIDENTIALITY</h3>
<p>SDS shall maintain strict confidentiality of all County data and information accessed during the provision of services. This obligation survives termination for <strong>five (5) years</strong>.</p>

<h3>12. DATA PROTECTION</h3>
<p>SDS shall comply with the Kenya Data Protection Act, 2019 and shall implement appropriate technical and organizational measures to protect personal data processed under this Agreement.</p>

<h3>13. GOVERNING LAW</h3>
<p>This Agreement shall be governed by the <strong>Laws of Kenya</strong>. Disputes shall be resolved through the courts of competent jurisdiction in Nakuru, Kenya.</p>

<hr>
<p><strong>IN WITNESS WHEREOF</strong>, the parties have executed this Agreement as of the date first written above.</p>

<table style="width:100%; border-collapse:collapse; margin-top:20px;">
  <tr>
    <td style="width:50%; padding:10px; vertical-align:top;">
      <p><strong>For and on behalf of the County Government of Nakuru:</strong></p>
      <br><br>
      <p>_________________________</p>
      <p>Name:</p>
      <p>Title:</p>
      <p>Date:</p>
    </td>
    <td style="width:50%; padding:10px; vertical-align:top;">
      <p><strong>For and on behalf of Savannah Digital Solutions Ltd:</strong></p>
      <br><br>
      <p>_________________________</p>
      <p>Name:</p>
      <p>Title:</p>
      <p>Date:</p>
    </td>
  </tr>
</table>`;
}

// ============================================================================
// MOCK DB HELPER
// ============================================================================

let mouCounter = 0;
function mockDbHandler(query: unknown) {
  // Extract sql text and args from the query object { text, args }
  const q = query as Record<string, unknown>;
  const sqlText = typeof q?.text === "string" ? q.text : String(query);
  const args = Array.isArray(q?.args) ? q.args : [];

  // INSERT INTO mous
  if (sqlText.includes("INSERT INTO mous")) {
    mouCounter++;
    return {
      rows: [
        {
          mou_id: `mou-${mouCounter}`,
          reference_no: args[0],
          title: args[1],
          description: args[2],
          start_date: new Date(args[3] as string),
          end_date: new Date(args[4] as string),
          status: args[5],
          governing_law: args[6],
          agreement_type: args[7],
          business_objective: args[8],
          party_names: args[9],
          confidentiality_level: args[10],
          ip_terms: args[11],
          renewal_terms: args[12],
          termination_clause: args[13],
          tenant_id: args[14],
          owning_department_id: args[15],
          created_by: args[16],
          content_html: args[17],
          source_template_id: args[18],
          binding_metadata: args[19],
          created_at: new Date(),
          updated_at: new Date(),
          is_finalized: false,
        },
      ],
    };
  }

  // Party lookups and inserts
  if (sqlText.includes("SELECT party_id FROM parties")) {
    return { rows: [] };
  }
  if (sqlText.includes("INSERT INTO parties")) {
    return { rows: [{ party_id: `party-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` }] };
  }
  if (sqlText.includes("INSERT INTO mou_parties")) {
    return { rows: [] };
  }
  if (sqlText.includes("INSERT INTO audit_logs")) {
    return { rows: [] };
  }
  if (sqlText.includes("INSERT INTO obligations")) {
    return { rows: [] };
  }
  if (sqlText.includes("SELECT") && sqlText.includes("mous")) {
    return { rows: [{ mou_id: "mou-1", is_finalized: false }] };
  }

  return { rows: [] };
}

// ============================================================================
// TESTS
// ============================================================================

async function makeToken() {
  return await createJWT({
    user_id: "test-user-001",
    email: "admin@moe.go.ke",
    full_name: "Test Admin",
    role: "admin",
    tenant_id: "11111111-1111-1111-1111-111111111111",
    department_id: "dept-001",
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
  } as unknown);
}

Deno.test({
  name: "Complete Flow: Create NDA MOU with 2 parties",
  async fn() {
    setMockConnectionOverride(mockDbHandler);
    mouCounter = 0;

    const token = await makeToken();
    const req = new Request("http://localhost:8000/api/mou/create", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `auth_token=${token}`,
      },
      body: JSON.stringify(NDA_PAYLOAD),
    });

    const response = await createHandler.POST?.(req, {} as never);
    assertEquals(response?.status, 201);

    const body = await response!.json();
    assertExists(body.mou_id);
    assertEquals(body.reference_no, "MOU-2026-001");
    assertEquals(body.message, "MOU created successfully");

    console.log(`  NDA MOU created: ${body.mou_id} (${body.reference_no})`);
    console.log(`  Parties: ${body.party_names.join(" & ")}`);
    console.log(`  Status: Draft`);
    console.log(`  Governing Law: Laws of Kenya`);

    setMockConnectionOverride(null);
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "Complete Flow: Create Partnership MOU with 3 parties",
  async fn() {
    setMockConnectionOverride(mockDbHandler);

    const token = await makeToken();
    const req = new Request("http://localhost:8000/api/mou/create", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `auth_token=${token}`,
      },
      body: JSON.stringify(PARTNERSHIP_PAYLOAD),
    });

    const response = await createHandler.POST?.(req, {} as never);
    assertEquals(response?.status, 201);

    const body = await response!.json();
    assertExists(body.mou_id);
    assertEquals(body.reference_no, "MOU-2026-002");
    assertEquals(body.party_names.length, 3);

    console.log(`  Partnership MOU created: ${body.mou_id} (${body.reference_no})`);
    console.log(`  Parties: ${body.party_names.join(", ")}`);
    console.log(`  Equity Split: 40-30-30`);
    console.log(`  Duration: 3 years`);

    setMockConnectionOverride(null);
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "Complete Flow: Create Service Agreement MOU with 2 parties",
  async fn() {
    setMockConnectionOverride(mockDbHandler);

    const token = await makeToken();
    const req = new Request("http://localhost:8000/api/mou/create", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `auth_token=${token}`,
      },
      body: JSON.stringify(SERVICE_PAYLOAD),
    });

    const response = await createHandler.POST?.(req, {} as never);
    assertEquals(response?.status, 201);

    const body = await response!.json();
    assertExists(body.mou_id);
    assertEquals(body.reference_no, "MOU-2026-003");

    console.log(`  Service Agreement MOU created: ${body.mou_id} (${body.reference_no})`);
    console.log(`  Parties: ${body.party_names.join(", ")}`);
    console.log(`  SLA: 99.9% uptime`);
    console.log(`  Payment: KES 2.5M/quarter`);

    setMockConnectionOverride(null);
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "Validation: Reject MOU with missing required fields",
  async fn() {
    setMockConnectionOverride(mockDbHandler);

    const token = await makeToken();
    const incompletePayload = {
      title: "Incomplete MOU",
      // Missing reference_no, start_date, end_date, party_names, etc.
    };

    const req = new Request("http://localhost:8000/api/mou/create", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `auth_token=${token}`,
      },
      body: JSON.stringify(incompletePayload),
    });

    const response = await createHandler.POST?.(req, {} as never);
    assertEquals(response?.status, 400);

    const body = await response!.json();
    console.log(`  Rejected with: ${body.message}`);
    assertEquals(body.message.includes("Missing required"), true);

    setMockConnectionOverride(null);
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "Validation: Reject MOU with only 1 party",
  async fn() {
    setMockConnectionOverride(mockDbHandler);

    const token = await makeToken();
    const singlePartyPayload = {
      ...NDA_PAYLOAD,
      reference_no: "MOU-2026-999",
      party_names: ["Only One University"],
    };

    const req = new Request("http://localhost:8000/api/mou/create", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `auth_token=${token}`,
      },
      body: JSON.stringify(singlePartyPayload),
    });

    const response = await createHandler.POST?.(req, {} as never);
    assertEquals(response?.status, 400);

    const body = await response!.json();
    console.log(`  Rejected with: ${body.message}`);
    assertEquals(response?.status, 400);

    setMockConnectionOverride(null);
  },
  sanitizeResources: false,
  sanitizeOps: false,
});
