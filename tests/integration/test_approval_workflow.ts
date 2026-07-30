// @ts-nocheck: mock test bypass
import {
  assertEquals,
  assertExists,
  assertStringIncludes,
} from "https://deno.land/std@0.201.0/testing/asserts.ts";
import { setMockConnectionOverride } from "../../database/connection.ts";
import { createJWT } from "../../utils/auth.ts";
import * as approvePartyRoute from "../../backend/routes/api/mou/[id]/approve-party.ts";
import * as finalizeRoute from "../../backend/routes/api/mou/[id]/finalize.ts";

Deno.env.set("MOCK_DB", "true");

Deno.test("MOU finalize is blocked until institutional approver approves and then succeeds", async () => {
  const DEMO_MOU_ID = "mou-approval-flow";
  const DEMO_TENANT_ID = "tenant-approval";
  const DEMO_USER_ID = "user-approval";
  const DEMO_PARTY_ID = 1;

  let approvalStatus = "Pending";
  let mouFinalized = false;

  setMockConnectionOverride(
    ((query: unknown, ...args: unknown[]) => {
      const text = typeof query === "string"
        ? query
        : String((query as Record<string, unknown>).text ?? "");
      const rawParams: unknown[] = typeof query === "object" && query !== null
        ? ((query as Record<string, unknown>).args ?? args) as unknown[]
        : args;
      const params: unknown[] =
        Array.isArray(rawParams) && rawParams.length === 1 &&
          Array.isArray(rawParams[0])
          ? rawParams[0] as unknown[]
          : rawParams;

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
            description: "A test MOU for approval gating",
            start_date: new Date(),
            end_date: new Date(Date.now() + 1000 * 60 * 60 * 24),
            status: "Draft",
            governing_law: "Testland",
            confidentiality_level: "internal",
            ip_terms: "Standard",
            renewal_terms: "None",
            termination_clause: "Standard",
            tenant_id: DEMO_TENANT_ID,
            owning_department_id: "dept-approval",
            created_by: DEMO_USER_ID,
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
        return { rows: [], rowCount: 1 };
      }

      if (text.startsWith("SELECT payload_hash")) {
        return { rows: [] };
      }

      if (text.includes("INSERT INTO audit_logs")) {
        return { rows: [] };
      }

      if (text.startsWith("UPDATE mous") && text.includes("is_finalized")) {
        mouFinalized = true;
        return {
          rows: [{
            mou_id: DEMO_MOU_ID,
            is_finalized: true,
            status: "Active",
            signed_state: { parties: [] },
            pqc_hash: "mocked-pqc-hash",
            blockchain_tx_hash: "0xmockedhash",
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
            pqc_hash: "mocked-pqc-hash",
            blockchain_tx_hash: "0xmockedhash",
          }],
        };
      }

      if (text.includes("FROM contacts")) {
        return { rows: [] };
      }

      if (text.includes("FROM tenants")) {
        return { rows: [{ billing_model: "free" }] };
      }

      if (text.includes("FROM mou_stamps")) {
        return { rows: [] };
      }

      return { rows: [] };
    }) as unknown,
  );

  const token = await createJWT({
    user_id: DEMO_USER_ID,
    email: "approver@example.com",
    full_name: "Approver User",
    role: "admin",
    tenant_id: DEMO_TENANT_ID,
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
  } as unknown);

  const ctx = { params: { id: DEMO_MOU_ID }, state: {} } as unknown;

  const blockedFinalizeReq = new Request(
    `http://localhost/api/mou/${DEMO_MOU_ID}/finalize`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `auth_token=${token}`,
      },
      body: JSON.stringify({ signed_state: { signatories: [] } }),
    },
  );

  const blockedFinalizeRes = await finalizeRoute.handler.POST?.(
    blockedFinalizeReq,
    ctx as unknown,
  );

  assertEquals(blockedFinalizeRes?.status, 400);
  const blockedBody = blockedFinalizeRes
    ? await blockedFinalizeRes.json()
    : null;
  assertStringIncludes(
    blockedBody?.message ?? "",
    "institutional approvers and reviewers have approved",
  );
  assertEquals(blockedBody?.pending_approvals?.[0]?.approval_role, "Approver");
  assertEquals(blockedBody?.pending_approvals?.[0]?.approval_status, "Pending");

  const approveReq = new Request(
    `http://localhost/api/mou/${DEMO_MOU_ID}/approve-party`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `auth_token=${token}`,
      },
      body: JSON.stringify({
        party_id: DEMO_PARTY_ID,
        approval_status: "Approved",
      }),
    },
  );

  const approveRes = await approvePartyRoute.handler.POST?.(
    approveReq,
    ctx as unknown,
  );
  assertEquals(approveRes?.status, 200);

  const successFinalizeReq = new Request(
    `http://localhost/api/mou/${DEMO_MOU_ID}/finalize`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `auth_token=${token}`,
      },
      body: JSON.stringify({ signed_state: { signatories: [] } }),
    },
  );

  const successFinalizeRes = await finalizeRoute.handler.POST?.(
    successFinalizeReq,
    ctx as unknown,
  );

  assertEquals(successFinalizeRes?.status, 200);
  const successBody = successFinalizeRes
    ? await successFinalizeRes.json()
    : null;
  assertEquals(successBody?.status, "Active");
  assertExists(successBody?.pqc_hash);
  assertEquals(successBody?.blockchain_tx_hash?.startsWith("0x"), true);
});

Deno.test("MOU finalize is blocked when approver rejects the MOU", async () => {
  const DEMO_MOU_ID = "mou-rejected-approval-flow";
  const DEMO_TENANT_ID = "tenant-rejected-approval";
  const DEMO_USER_ID = "user-rejected-approval";
  const DEMO_PARTY_ID = 4;

  let approvalStatus = "Pending";
  let mouFinalized = false;

  setMockConnectionOverride(
    ((query: unknown, ...args: unknown[]) => {
      const text = typeof query === "string"
        ? query
        : String((query as Record<string, unknown>).text ?? "");
      const rawParams: unknown[] = typeof query === "object" && query !== null
        ? ((query as Record<string, unknown>).args ?? args) as unknown[]
        : args;
      const params: unknown[] =
        Array.isArray(rawParams) && rawParams.length === 1 &&
          Array.isArray(rawParams[0])
          ? rawParams[0] as unknown[]
          : rawParams;

      if (text.includes("FROM mou_parties")) {
        return {
          rows: [{
            mou_id: DEMO_MOU_ID,
            party_id: DEMO_PARTY_ID,
            role: "Approver",
            name: "Rejector Org",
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
            reference_no: "REF-REJECT-001",
            title: "Rejected Approval MOU",
            description: "A rejection gating test",
            start_date: new Date(),
            end_date: new Date(Date.now() + 1000 * 60 * 60 * 24),
            status: "Draft",
            governing_law: "Testland",
            confidentiality_level: "internal",
            ip_terms: "Standard",
            renewal_terms: "None",
            termination_clause: "Standard",
            tenant_id: DEMO_TENANT_ID,
            owning_department_id: "dept-reject",
            created_by: DEMO_USER_ID,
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
        return { rows: [], rowCount: 1 };
      }

      if (text.startsWith("SELECT payload_hash")) {
        return { rows: [] };
      }

      if (text.includes("INSERT INTO audit_logs")) {
        return { rows: [] };
      }

      if (text.startsWith("UPDATE mous") && text.includes("is_finalized")) {
        mouFinalized = true;
        return {
          rows: [{
            mou_id: DEMO_MOU_ID,
            is_finalized: true,
            status: "Active",
            signed_state: { parties: [] },
            pqc_hash: "mocked-pqc-hash",
            blockchain_tx_hash: "0xmockedhash",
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
            pqc_hash: "mocked-pqc-hash",
            blockchain_tx_hash: "0xmockedhash",
          }],
        };
      }

      if (text.includes("FROM contacts")) {
        return { rows: [] };
      }

      if (text.includes("FROM tenants")) {
        return { rows: [{ billing_model: "free" }] };
      }

      if (text.includes("FROM mou_stamps")) {
        return { rows: [] };
      }

      return { rows: [] };
    }) as unknown,
  );

  const token = await createJWT({
    user_id: DEMO_USER_ID,
    email: "rejector@example.com",
    full_name: "Rejector User",
    role: "admin",
    tenant_id: DEMO_TENANT_ID,
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
  } as unknown);

  const ctx = { params: { id: DEMO_MOU_ID }, state: {} } as unknown;

  const rejectReq = new Request(
    `http://localhost/api/mou/${DEMO_MOU_ID}/approve-party`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `auth_token=${token}`,
      },
      body: JSON.stringify({
        party_id: DEMO_PARTY_ID,
        approval_status: "Rejected",
      }),
    },
  );

  const rejectRes = await approvePartyRoute.handler.POST?.(
    rejectReq,
    ctx as unknown,
  );
  assertEquals(rejectRes?.status, 200);

  const finalizeReq = new Request(
    `http://localhost/api/mou/${DEMO_MOU_ID}/finalize`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `auth_token=${token}`,
      },
      body: JSON.stringify({ signed_state: { signatories: [] } }),
    },
  );

  const finalizeRes = await finalizeRoute.handler.POST?.(
    finalizeReq,
    ctx as unknown,
  );
  assertEquals(finalizeRes?.status, 400);
  const finalizeBody = finalizeRes ? await finalizeRes.json() : null;
  assertStringIncludes(
    finalizeBody?.message ?? "",
    "institutional approvers and reviewers have approved",
  );
  assertEquals(
    finalizeBody?.pending_approvals?.[0]?.approval_status,
    "Rejected",
  );
});

Deno.test("MOU finalize succeeds when only reviewer approval roles are pending", async () => {
  const DEMO_MOU_ID = "mou-reviewer-approval-flow";
  const DEMO_TENANT_ID = "tenant-reviewer-approval";
  const DEMO_USER_ID = "user-reviewer-approval";
  const DEMO_PARTY_ID = 2;

  let approvalStatus = "Pending";
  let mouFinalized = false;

  setMockConnectionOverride(
    ((query: unknown, ...args: unknown[]) => {
      const text = typeof query === "string"
        ? query
        : String((query as Record<string, unknown>).text ?? "");
      const rawParams: unknown[] = typeof query === "object" && query !== null
        ? ((query as Record<string, unknown>).args ?? args) as unknown[]
        : args;
      const params: unknown[] =
        Array.isArray(rawParams) && rawParams.length === 1 &&
          Array.isArray(rawParams[0])
          ? rawParams[0] as unknown[]
          : rawParams;

      if (text.includes("FROM mou_parties")) {
        return {
          rows: [{
            mou_id: DEMO_MOU_ID,
            party_id: DEMO_PARTY_ID,
            role: "Reviewer",
            name: "Reviewer Org",
            address: null,
            type: "Organization",
            verification_status: "verified",
            verification_updated_at: new Date().toISOString(),
            approval_role: "Reviewer",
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
            reference_no: "REF-REVIEWER-001",
            title: "Reviewer Approval MOU",
            description: "A reviewer approval gating test",
            start_date: new Date(),
            end_date: new Date(Date.now() + 1000 * 60 * 60 * 24),
            status: "Draft",
            governing_law: "Testland",
            confidentiality_level: "internal",
            ip_terms: "Standard",
            renewal_terms: "None",
            termination_clause: "Standard",
            tenant_id: DEMO_TENANT_ID,
            owning_department_id: "dept-reviewer",
            created_by: DEMO_USER_ID,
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
        return { rows: [], rowCount: 1 };
      }

      if (text.startsWith("SELECT payload_hash")) {
        return { rows: [] };
      }

      if (text.includes("INSERT INTO audit_logs")) {
        return { rows: [] };
      }

      if (text.startsWith("UPDATE mous") && text.includes("is_finalized")) {
        mouFinalized = true;
        return {
          rows: [{
            mou_id: DEMO_MOU_ID,
            is_finalized: true,
            status: "Active",
            signed_state: { parties: [] },
            pqc_hash: "mocked-pqc-hash",
            blockchain_tx_hash: "0xmockedhash",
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
            pqc_hash: "mocked-pqc-hash",
            blockchain_tx_hash: "0xmockedhash",
          }],
        };
      }

      if (text.includes("FROM contacts")) {
        return { rows: [] };
      }

      if (text.includes("FROM tenants")) {
        return { rows: [{ billing_model: "free" }] };
      }

      if (text.includes("FROM mou_stamps")) {
        return { rows: [] };
      }

      return { rows: [] };
    }) as unknown,
  );

  const token = await createJWT({
    user_id: DEMO_USER_ID,
    email: "reviewer@example.com",
    full_name: "Reviewer User",
    role: "admin",
    tenant_id: DEMO_TENANT_ID,
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
  } as unknown);

  const ctx = { params: { id: DEMO_MOU_ID }, state: {} } as unknown;

  const blockedFinalizeReq = new Request(
    `http://localhost/api/mou/${DEMO_MOU_ID}/finalize`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `auth_token=${token}`,
      },
      body: JSON.stringify({ signed_state: { signatories: [] } }),
    },
  );

  const blockedFinalizeRes = await finalizeRoute.handler.POST?.(
    blockedFinalizeReq,
    ctx as unknown,
  );
  assertEquals(blockedFinalizeRes?.status, 400);
  const blockedBody = blockedFinalizeRes
    ? await blockedFinalizeRes.json()
    : null;
  assertStringIncludes(
    blockedBody?.message ?? "",
    "institutional approvers and reviewers have approved",
  );
  assertEquals(blockedBody?.pending_approvals?.[0]?.approval_role, "Reviewer");
  assertEquals(blockedBody?.pending_approvals?.[0]?.approval_status, "Pending");

  const approveReq = new Request(
    `http://localhost/api/mou/${DEMO_MOU_ID}/approve-party`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `auth_token=${token}`,
      },
      body: JSON.stringify({
        party_id: DEMO_PARTY_ID,
        approval_status: "Approved",
      }),
    },
  );

  const approveRes = await approvePartyRoute.handler.POST?.(
    approveReq,
    ctx as unknown,
  );
  assertEquals(approveRes?.status, 200);

  const successFinalizeReq = new Request(
    `http://localhost/api/mou/${DEMO_MOU_ID}/finalize`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `auth_token=${token}`,
      },
      body: JSON.stringify({ signed_state: { signatories: [] } }),
    },
  );

  const successFinalizeRes = await finalizeRoute.handler.POST?.(
    successFinalizeReq,
    ctx as unknown,
  );

  assertEquals(successFinalizeRes?.status, 200);
  const successBody = successFinalizeRes
    ? await successFinalizeRes.json()
    : null;
  assertEquals(successBody?.status, "Active");
  assertExists(successBody?.pqc_hash);
  assertEquals(successBody?.blockchain_tx_hash?.startsWith("0x"), true);
});

Deno.test("MOU finalize succeeds when only participant approval roles are pending", async () => {
  const DEMO_MOU_ID = "mou-participant-approval-flow";
  const DEMO_TENANT_ID = "tenant-participant-approval";
  const DEMO_USER_ID = "user-participant-approval";
  const DEMO_PARTY_ID = 3;

  let mouFinalized = false;

  setMockConnectionOverride(
    ((query: unknown, ...args: unknown[]) => {
      const text = typeof query === "string"
        ? query
        : String((query as Record<string, unknown>).text ?? "");
      const rawParams: unknown[] = typeof query === "object" && query !== null
        ? ((query as Record<string, unknown>).args ?? args) as unknown[]
        : args;
      const _params: unknown[] =
        Array.isArray(rawParams) && rawParams.length === 1 &&
          Array.isArray(rawParams[0])
          ? rawParams[0] as unknown[] as unknown[]
          : rawParams;

      if (text.includes("FROM mou_parties")) {
        return {
          rows: [{
            mou_id: DEMO_MOU_ID,
            party_id: DEMO_PARTY_ID,
            role: "Participant",
            name: "Participant Org",
            address: null,
            type: "Organization",
            verification_status: "verified",
            verification_updated_at: new Date().toISOString(),
            approval_role: "Participant",
            approval_status: "Pending",
            review_comments: null,
            reviewed_at: null,
          }],
        };
      }

      if (text.includes("FROM mous") && text.includes("WHERE")) {
        return {
          rows: [{
            mou_id: DEMO_MOU_ID,
            reference_no: "REF-PARTICIPANT-001",
            title: "Participant Approval MOU",
            description: "A participant approval bypass test",
            start_date: new Date(),
            end_date: new Date(Date.now() + 1000 * 60 * 60 * 24),
            status: "Draft",
            governing_law: "Testland",
            confidentiality_level: "internal",
            ip_terms: "Standard",
            renewal_terms: "None",
            termination_clause: "Standard",
            tenant_id: DEMO_TENANT_ID,
            owning_department_id: "dept-participant",
            created_by: DEMO_USER_ID,
            created_at: new Date(),
            updated_at: new Date(),
            binding_metadata: {},
            is_finalized: mouFinalized,
            signed_state: { parties: [] },
          }],
        };
      }

      if (text.startsWith("SELECT payload_hash")) {
        return { rows: [] };
      }

      if (text.includes("INSERT INTO audit_logs")) {
        return { rows: [] };
      }

      if (text.startsWith("UPDATE mous") && text.includes("is_finalized")) {
        mouFinalized = true;
        return {
          rows: [{
            mou_id: DEMO_MOU_ID,
            is_finalized: true,
            status: "Active",
            signed_state: { parties: [] },
            pqc_hash: "mocked-pqc-hash",
            blockchain_tx_hash: "0xmockedhash",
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
            pqc_hash: "mocked-pqc-hash",
            blockchain_tx_hash: "0xmockedhash",
          }],
        };
      }

      if (text.includes("FROM contacts")) {
        return { rows: [] };
      }

      if (text.includes("FROM tenants")) {
        return { rows: [{ billing_model: "free" }] };
      }

      if (text.includes("FROM mou_stamps")) {
        return { rows: [] };
      }

      return { rows: [] };
    }) as unknown,
  );

  const token = await createJWT({
    user_id: DEMO_USER_ID,
    email: "participant@example.com",
    full_name: "Participant User",
    role: "admin",
    tenant_id: DEMO_TENANT_ID,
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
  } as unknown);

  const ctx = { params: { id: DEMO_MOU_ID }, state: {} } as unknown;

  const finalizeReq = new Request(
    `http://localhost/api/mou/${DEMO_MOU_ID}/finalize`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `auth_token=${token}`,
      },
      body: JSON.stringify({ signed_state: { signatories: [] } }),
    },
  );

  const finalizeRes = await finalizeRoute.handler.POST?.(
    finalizeReq,
    ctx as unknown,
  );
  assertEquals(finalizeRes?.status, 200);
  const finalizeBody = finalizeRes ? await finalizeRes.json() : null;
  assertEquals(finalizeBody?.status, "Active");
  assertExists(finalizeBody?.pqc_hash);
  assertEquals(finalizeBody?.blockchain_tx_hash?.startsWith("0x"), true);
});
