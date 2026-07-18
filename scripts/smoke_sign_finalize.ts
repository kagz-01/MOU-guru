// scripts/smoke_sign_finalize.ts
import { setMockConnectionOverride } from "../database/connection.ts";
import * as signRoute from "../backend/routes/api/mou/[id]/sign.ts";
import * as finalizeRoute from "../backend/routes/api/mou/[id]/finalize.ts";
import { createJWT } from "../utils/auth.ts";

// Minimal demo data
const DEMO_MOU_ID = "mou-1";
let currentSignedState: any = { parties: [] };

setMockConnectionOverride(async (query: any, ...args: any[]) => {
  const text = typeof query === "string" ? query : query?.text ?? "";
  // console.log("Mock SQL:", text, args);

  // Return MOU row for getAccessibleMOUById
  if (text.includes("FROM mous m") && text.includes("mou_id = $1")) {
    return {
      rows: [{
        mou_id: DEMO_MOU_ID,
        reference_no: "REF-001",
        title: "Demo MOU",
        description: "Demo description",
        start_date: new Date(),
        end_date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 365),
        status: "Draft",
        governing_law: "Testland",
        confidentiality_level: "internal",
        ip_terms: "Standard",
        renewal_terms: "None",
        termination_clause: "Standard",
        tenant_id: args[1] || "tenant-1",
        owning_department_id: "dept-1",
        created_by: "system",
        created_at: new Date(),
        updated_at: new Date(),
        binding_metadata: { description: true, ip_terms: true },
        is_finalized: false,
        signed_state: currentSignedState,
      }],
    };
  }

  if (text.includes("FROM mou_parties")) {
    return {
      rows: [
        { mou_id: DEMO_MOU_ID, party_id: 1, role: "Owner", name: "Org A", address: null, type: null },
        { mou_id: DEMO_MOU_ID, party_id: 2, role: "Counterparty", name: "Org B", address: null, type: null },
      ],
    };
  }

  if (text.includes("FROM contacts")) {
    return { rows: [{ contact_id: 10, party_id: 1, fullname: "Demo User", position: null, email: "demo@example.com", phone: null }] };
  }

  if (text.includes("SELECT signed_state FROM mous WHERE mou_id")) {
    return { rows: [{ signed_state: currentSignedState }] };
  }

  if (text.startsWith("UPDATE mous") && text.includes("signed_state")) {
    // args: [signedState, mouId]
    const signedStateArg = args[0];
    currentSignedState = signedStateArg;
    return { rows: [{ ...currentSignedState, mou_id: DEMO_MOU_ID }] };
  }

  if (text.startsWith("UPDATE mous") && text.includes("is_finalized")) {
    // finalizeMOU returning updated record
    const pqcHash = args[1];
    const signedStateArg = args[2];
    currentSignedState = signedStateArg || currentSignedState;
    return { rows: [{ mou_id: DEMO_MOU_ID, is_finalized: true, pqc_hash: pqcHash, signed_state: currentSignedState }] };
  }

  if (text.includes("SELECT payload_hash")) {
    return { rows: [] };
  }

  if (text.includes("INSERT INTO audit_logs")) {
    return { rows: [] };
  }

  if (text.includes("SELECT *\n      FROM audit_logs")) {
    return {
      rows: [
        {
          audit_id: "audit-1",
          mou_id: DEMO_MOU_ID,
          user_id: "demo-user",
          action: "FINALIZE",
          entity_type: "mou",
          entity_id: DEMO_MOU_ID,
          old_values: null,
          new_values: { seal: { algorithm: "SHA-256", payload_hash: "deadbeef", sealed_at: new Date().toISOString() } },
          ip_address: null,
          user_agent: null,
          created_at: new Date(),
          payload_hash: "deadbeef",
          previous_hash: null,
        },
      ],
    };
  }

  // Default empty
  return { rows: [] };
});

async function run() {
  // Create a demo user and token
  const demoUser = {
    user_id: "demo-user",
    email: "demo@example.com",
    full_name: "Demo User",
    role: "signatory",
    tenant_id: "tenant-1",
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
  } as any;

  const token = await createJWT(demoUser as any);
  console.log("Token created.");

  // Simulate signing clause 'description' by party 1
  const signReq = new Request(`http://localhost/api/mou/${DEMO_MOU_ID}/sign`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie: `auth_token=${token}` },
    body: JSON.stringify({ party_id: 1, signer_name: "Demo User", clause: "description" }),
  });

  const signCtx = { params: { id: DEMO_MOU_ID }, state: {} } as any;
  const signRes = await signRoute.handler.POST?.(signReq, signCtx);
  console.log("Sign response status:", signRes?.status);
  const signBody = signRes ? await signRes.text() : "no response";
  console.log("Sign response body:", signBody);

  // Simulate signing clause 'ip_terms' by party 2
  const signReq2 = new Request(`http://localhost/api/mou/${DEMO_MOU_ID}/sign`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie: `auth_token=${token}` },
    body: JSON.stringify({ party_id: 2, signer_name: "Other User", clause: "ip_terms" }),
  });
  // For party 2, mockContact should return party_id 2; adjust mock to return contact for email? Simpler: call sign as same demo user but party_id 2; contact check enforces contact.party_id === partyId - our getContactByEmail returns party_id 1, so sign for party 2 will be rejected. To avoid, call finalize with currentSignedState containing both signatures.

  // For simplicity, perform another sign for party 1 for ip_terms
  const signReq3 = new Request(`http://localhost/api/mou/${DEMO_MOU_ID}/sign`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie: `auth_token=${token}` },
    body: JSON.stringify({ party_id: 1, signer_name: "Demo User", clause: "ip_terms" }),
  });
  const signRes3 = await signRoute.handler.POST?.(signReq3, signCtx);
  console.log("Sign response 3 status:", signRes3?.status);
  const signBody3 = signRes3 ? await signRes3.text() : "no response";
  console.log("Sign response 3 body:", signBody3);

  // Now finalize
  // Build signatories from currentSignedState
  const signatories = (currentSignedState?.parties ?? []).map((p: any) => ({ party_id: p.party_id, party: { party_id: p.party_id, name: p.name, role: p.role }, signer_name: p.signer_name, clause: p.clause, signed_at: p.signed_at }));

  const finalizeReq = new Request(`http://localhost/api/mou/${DEMO_MOU_ID}/finalize`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie: `auth_token=${token}` },
    body: JSON.stringify({ signed_state: { signatories } }),
  });
  const finalizeCtx = { params: { id: DEMO_MOU_ID }, state: {} } as any;
  const finalizeRes = await finalizeRoute.handler.POST?.(finalizeReq, finalizeCtx);
  console.log("Finalize status:", finalizeRes?.status);
  const finalizeBody = finalizeRes ? await finalizeRes.text() : "no response";
  console.log("Finalize body:", finalizeBody);
}

run().catch((err) => {
  console.error("Smoke test error:", err);
  Deno.exit(1);
});
