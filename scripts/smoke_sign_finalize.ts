// @ts-nocheck: mock test bypass
// scripts/smoke_sign_finalize.ts
import { setMockConnectionOverride } from "../database/connection.ts";
import * as signRoute from "../backend/routes/api/mou/[id]/sign.ts";
import * as refreshRoute from "../backend/routes/api/mou/[id]/refresh.ts";
import * as finalizeRoute from "../backend/routes/api/mou/[id]/finalize.ts";
import { createJWT } from "../utils/auth.ts";

// Minimal demo data
const DEMO_MOU_ID = "mou-1";
let currentSignedState: Record<string, unknown> = { parties: [] };

setMockConnectionOverride(
  ((query: unknown, ...args: unknown[]) => {
    let text = "";
    let params: unknown[] = [];
    if (typeof query === "string") {
      text = query;
      params = (args[0] ?? []) as unknown[];
    } else if (query && typeof query === "object") {
      text = String((query as Record<string, unknown>).text ?? "");
      params = ((query as Record<string, unknown>).args ?? []) as unknown[];
    }
    // console.log("Mock SQL:", text, params);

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
          tenant_id: params[1] || "tenant-1",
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
          {
            mou_id: DEMO_MOU_ID,
            party_id: 1,
            role: "Owner",
            name: "Org A",
            address: null,
            type: null,
          },
          {
            mou_id: DEMO_MOU_ID,
            party_id: 2,
            role: "Counterparty",
            name: "Org B",
            address: null,
            type: null,
          },
        ],
      };
    }

    if (text.includes("FROM contacts")) {
      const email = params[0];
      if (email === "demo@example.com") {
        return {
          rows: [{
            contact_id: 10,
            party_id: 1,
            fullname: "Demo User",
            position: null,
            email: "demo@example.com",
            phone: null,
          }],
        };
      }
      if (email === "other@example.com") {
        return {
          rows: [{
            contact_id: 20,
            party_id: 2,
            fullname: "Other User",
            position: null,
            email: "other@example.com",
            phone: null,
          }],
        };
      }
      return { rows: [] };
    }

    if (text.includes("SELECT signed_state FROM mous WHERE mou_id")) {
      return { rows: [{ signed_state: currentSignedState }] };
    }

    if (text.startsWith("UPDATE mous") && text.includes("signed_state")) {
      // args: [signedState, mouId]
      const signedStateArg = params[0];
      console.log("DEBUG update signed_state args:", signedStateArg);
      currentSignedState = signedStateArg as Record<string, unknown>;
      return { rows: [{ ...currentSignedState, mou_id: DEMO_MOU_ID }] };
    }

    if (text.startsWith("UPDATE mous") && text.includes("is_finalized")) {
      // finalizeMOU returning updated record
      const pqcHash = args[1];
      const signedStateArg = args[2];
      currentSignedState = (signedStateArg || currentSignedState) as Record<
        string,
        unknown
      >;
      return {
        rows: [{
          mou_id: DEMO_MOU_ID,
          is_finalized: true,
          pqc_hash: pqcHash,
          signed_state: currentSignedState,
        }],
      };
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
            new_values: {
              seal: {
                algorithm: "SHA-256",
                payload_hash: "deadbeef",
                sealed_at: new Date().toISOString(),
              },
            },
            ip_address: null,
            user_agent: null,
            created_at: new Date(),
            payload_hash: "deadbeef",
            previous_hash: null,
          },
        ],
      };
    }

    return { rows: [] };
  }) as unknown,
);

export async function run() {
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
  } as unknown;

  const token1 = await createJWT(demoUser as unknown);
  const demoUser2 = {
    user_id: "demo-user-2",
    email: "other@example.com",
    full_name: "Other User",
    role: "signatory",
    tenant_id: "tenant-1",
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
  } as unknown;
  const token2 = await createJWT(demoUser2 as unknown);
  console.log("Tokens created for two signing parties.");

  const signCtx = { params: { id: DEMO_MOU_ID }, state: {} } as unknown;

  const signRequests = [
    {
      token: token1,
      party_id: 1,
      signer_name: "Demo User",
      clause: "description",
    },
    {
      token: token1,
      party_id: 1,
      signer_name: "Demo User",
      clause: "ip_terms",
    },
    {
      token: token2,
      party_id: 2,
      signer_name: "Other User",
      clause: "description",
    },
    {
      token: token2,
      party_id: 2,
      signer_name: "Other User",
      clause: "ip_terms",
    },
  ];

  for (const { token, party_id, signer_name, clause } of signRequests) {
    const signReq = new Request(
      `http://localhost/api/mou/${DEMO_MOU_ID}/sign`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `auth_token=${token}`,
        },
        body: JSON.stringify({ party_id, signer_name, clause }),
      },
    );
    // @ts-ignore: mock ctx for testing
    const signRes = await signRoute.handler.POST?.(signReq, signCtx);
    console.log(`Sign ${party_id}:${clause} status:`, signRes?.status);
    console.log(
      "Sign response body:",
      signRes ? await signRes.text() : "no response",
    );
  }

  // Fetch refreshed MOU state and party mapping before finalization
  const refreshReq = new Request(
    `http://localhost/api/mou/${DEMO_MOU_ID}/refresh`,
    {
      method: "GET",
      headers: { cookie: `auth_token=${token1}` },
    },
  );
  const refreshRes = await refreshRoute.handler.GET?.(
    refreshReq,
    // @ts-ignore: mock ctx for testing
    signCtx as unknown,
  );
  const refreshBody = refreshRes ? await refreshRes.text() : "no response";
  console.log("Refresh status:", refreshRes?.status);
  console.log("Refresh body:", refreshBody);

  // Now finalize
  // Build signatories from currentSignedState
  const signatories =
    ((currentSignedState as Record<string, unknown>)?.parties ?? []).map((
      p: Record<string, unknown>,
    ) => ({
      party_id: p.party_id,
      party: { party_id: p.party_id, name: p.name, role: p.role },
      signer_name: p.signer_name,
      clause: p.clause,
      signed_at: p.signed_at,
    }));

  const finalizeReq = new Request(
    `http://localhost/api/mou/${DEMO_MOU_ID}/finalize`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `auth_token=${token1}`,
      },
      body: JSON.stringify({ signed_state: { signatories } }),
    },
  );
  const finalizeCtx = { params: { id: DEMO_MOU_ID }, state: {} } as unknown;
  const finalizeRes = await finalizeRoute.handler.POST?.(
    finalizeReq,
    // @ts-ignore: mock ctx for testing
    finalizeCtx,
  );
  console.log("Finalize status:", finalizeRes?.status);
  const finalizeBody = finalizeRes ? await finalizeRes.text() : "no response";
  console.log("Finalize body:", finalizeBody);
}

if (import.meta.main) {
  run().catch((err) => {
    console.error("Smoke test error:", err);
    Deno.exit(1);
  });
}
