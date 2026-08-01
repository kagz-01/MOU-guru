import {
  type MockHandlerLike,
  setMockConnectionOverride,
} from "./database/connection.ts";
import { handler as approveHandler } from "./backend/routes/api/mou/[id]/approve-party.ts";
import { handler as finalizeHandler } from "./backend/routes/api/mou/[id]/finalize.ts";
import { createJWT } from "./utils/auth.ts";

Deno.env.set("MOCK_DB", "true");

let approvalStatus = "Pending";
let mouFinalized = false;
const DEMO_MOU_ID = "mou-approval-flow";
const DEMO_TENANT_ID = "tenant-approval";
const DEMO_PARTY_ID = 1;

setMockConnectionOverride(
  ((query: unknown, ...args: unknown[]) => {
    const qobj = typeof query === "string" ? null : query as unknown as {
      text?: string;
      args?: unknown[];
    } | null;
    const text: string = typeof query === "string" ? query : (qobj?.text ?? "");
    const params: unknown[] = typeof query === "object" && query !== null
      ? (qobj?.args ?? args) as unknown[]
      : args;
    console.log("QUERY:", text.replace(/\n/g, " "));
    console.log("PARAMS:", params);
    if (text.includes("FROM mou_parties")) {
      return {
        rows: [{
          mou_id: DEMO_MOU_ID,
          party_id: DEMO_PARTY_ID,
          role: "Approver",
          name: "Approver Org",
          address: null,
          type: "Organization",
          verification_status: "verified",
          verification_updated_at: new Date().toISOString(),
          approval_role: "Approver",
          approval_status: approvalStatus,
          review_comments: null,
          reviewed_at: null,
        }],
      };
    }
    if (text.includes("FROM mous") && text.includes("WHERE")) {
      return {
        rows: [{
          mou_id: DEMO_MOU_ID,
          reference_no: "REF-APPROVAL-001",
          title: "Approval Flow MOU",
          description: "A test MOU",
          start_date: new Date(),
          end_date: new Date(Date.now() + 86400000),
          status: "Draft",
          governing_law: "Testland",
          confidentiality_level: "internal",
          ip_terms: "Standard",
          renewal_terms: "None",
          termination_clause: "Standard",
          tenant_id: DEMO_TENANT_ID,
          owning_department_id: "dept-approval",
          created_by: "admin",
          created_at: new Date(),
          updated_at: new Date(),
          binding_metadata: {},
          is_finalized: mouFinalized,
          signed_state: { parties: [] },
        }],
      };
    }
    if (text.startsWith("UPDATE mou_parties SET approval_status")) {
      approvalStatus = params[0] as string;
      console.log("SET approvalStatus:", approvalStatus);
      return { rows: [], rowCount: 1 };
    }
    if (text.startsWith("SELECT payload_hash")) return { rows: [] };
    if (text.includes("INSERT INTO audit_logs")) return { rows: [] };
    if (text.startsWith("UPDATE mous") && text.includes("is_finalized")) {
      mouFinalized = true;
      return {
        rows: [{
          mou_id: DEMO_MOU_ID,
          is_finalized: true,
          status: "Active",
          signed_state: { parties: [] },
          pqc_hash: "mocked-pqc",
          blockchain_tx_hash: "0xmock",
        }],
      };
    }
    if (text.startsWith("UPDATE mous") && text.includes("status =")) {
      return {
        rows: [{
          mou_id: DEMO_MOU_ID,
          is_finalized: true,
          status: "Active",
          signed_state: { parties: [] },
          pqc_hash: "mocked-pqc",
          blockchain_tx_hash: "0xmock",
        }],
      };
    }
    if (text.includes("FROM contacts")) return { rows: [] };
    if (text.includes("FROM tenants")) {
      return { rows: [{ billing_model: "free" }] };
    }
    if (text.includes("FROM mou_stamps")) return { rows: [] };
    return { rows: [] };
  }) as MockHandlerLike,
);

const token = await createJWT({
  user_id: "user-approval",
  email: "approver@example.com",
  full_name: "Approver User",
  role: "admin",
  tenant_id: DEMO_TENANT_ID,
  is_active: true,
  created_at: new Date(),
  updated_at: new Date(),
});
const ctx: { params: { id: string }; state: Record<string, unknown> } = {
  params: { id: DEMO_MOU_ID },
  state: {},
};

async function runRoute(
  route: {
    POST?: (req: Request, ctx: unknown) => Promise<Response | undefined>;
  },
  req: Request,
) {
  const res = await route.POST?.(req, ctx as unknown);
  console.log("RESULT STATUS", res?.status);
  const body = await res?.text();
  try {
    console.log("RESULT BODY", JSON.parse(body ?? ""));
  } catch {
    console.log("RESULT BODY", body);
  }
  return res;
}

console.log("--- BLOCKED FINALIZE ---");
await runRoute(
  finalizeHandler as {
    POST?: (req: Request, ctx: unknown) => Promise<Response | undefined>;
  },
  new Request(`http://localhost/api/mou/${DEMO_MOU_ID}/finalize`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: `auth_token=${token}`,
    },
    body: JSON.stringify({ signed_state: { signatories: [] } }),
  }),
);

console.log("--- APPROVE PARTY ---");
await runRoute(
  approveHandler as {
    POST?: (req: Request, ctx: unknown) => Promise<Response | undefined>;
  },
  new Request(`http://localhost/api/mou/${DEMO_MOU_ID}/approve-party`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: `auth_token=${token}`,
    },
    body: JSON.stringify({
      party_id: DEMO_PARTY_ID,
      approval_status: "Approved",
    }),
  }),
);

console.log("--- SUCCESS FINALIZE ---");
await runRoute(
  finalizeHandler as {
    POST?: (req: Request, ctx: unknown) => Promise<Response | undefined>;
  },
  new Request(`http://localhost/api/mou/${DEMO_MOU_ID}/finalize`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: `auth_token=${token}`,
    },
    body: JSON.stringify({ signed_state: { signatories: [] } }),
  }),
);
