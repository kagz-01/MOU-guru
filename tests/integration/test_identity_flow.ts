// @ts-nocheck: mock test bypass
import {
  assertEquals,
  assertExists,
  assertStringIncludes,
} from "https://deno.land/std@0.201.0/testing/asserts.ts";
import { setMockConnectionOverride } from "../../database/connection.ts";
import { createJWT } from "../../utils/auth.ts";
import * as verifyPartyRoute from "../../backend/routes/api/mou/[id]/verify-party.ts";
import * as identityVerifyRoute from "../../backend/routes/api/identity/verify.ts";
import * as refreshRoute from "../../backend/routes/api/mou/[id]/refresh.ts";
import * as signRoute from "../../backend/routes/api/mou/[id]/sign.ts";
import * as finalizeRoute from "../../backend/routes/api/mou/[id]/finalize.ts";

Deno.env.set("MOCK_DB", "true");

Deno.test({
  name: "identity verification flow enforces verification before signing",
  async fn() {
    const DEMO_MOU_ID = "mou-1";
    const parties = [
      {
        mou_id: DEMO_MOU_ID,
        party_id: 1,
        role: "Owner",
        name: "Org A",
        address: null,
        type: null,
        verification_status: "unverified",
        verification_updated_at: "",
      },
      {
        mou_id: DEMO_MOU_ID,
        party_id: 2,
        role: "Counterparty",
        name: "Org B",
        address: null,
        type: null,
        verification_status: "unverified",
        verification_updated_at: "",
      },
    ];

    let currentSignedState = { parties: [] };
    const contactByEmail: Record<string, unknown> = {
      "demo@example.com": {
        contact_id: 10,
        party_id: 1,
        fullname: "Demo User",
        position: null,
        email: "demo@example.com",
        phone: null,
      },
      "other@example.com": {
        contact_id: 20,
        party_id: 2,
        fullname: "Other User",
        position: null,
        email: "other@example.com",
        phone: null,
      },
    };

    // @ts-ignore: mock connection
    setMockConnectionOverride(
      ((query: unknown, ...args: unknown[]) => {
        const text = typeof query === "string"
          ? query
          : String((query as Record<string, unknown>).text ?? "");
        const params: unknown[] = typeof query === "object" && query !== null
          ? ((query as Record<string, unknown>).args ?? args) as unknown[]
          : args;

        if (text.includes("FROM mou_parties")) {
          return { rows: parties };
        }

        if (text.includes("FROM contacts")) {
          const email = params[0];
          return {
            rows: contactByEmail[email as string]
              ? [contactByEmail[email as string]]
              : [],
          };
        }

        if (text.includes("FROM mous m") || text.includes("FROM mous WHERE")) {
          return {
            rows: [
              {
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
                binding_metadata: { description: true },
                is_finalized: false,
                signed_state: currentSignedState,
              },
            ],
          };
        }

        if (text.includes("SELECT signed_state FROM mous WHERE mou_id")) {
          return { rows: [{ signed_state: currentSignedState }] };
        }

        if (
          text.includes("UPDATE mou_parties") &&
          text.includes("verification_status")
        ) {
          const newStatus = params[0] as string;
          const mouId = String(params[2]);
          const partyId = Number(params[3]);
          const row = parties.find((p) =>
            p.mou_id === mouId && p.party_id === partyId
          );
          if (row) {
            row.verification_status = newStatus;
            row.verification_updated_at = new Date().toISOString();
          }
          return { rows: [] as unknown[], rowCount: 1 };
        }

        if (text.startsWith("UPDATE mous SET signed_state")) {
          currentSignedState = params[0] as { parties: never[] };
          return { rows: [], rowCount: 1 };
        }

        if (text.startsWith("UPDATE mous") && text.includes("is_finalized")) {
          currentSignedState = params[2] as { parties: never[] };
          return {
            rows: [{
              mou_id: DEMO_MOU_ID,
              is_finalized: true,
              pqc_hash: params[1],
              signed_state: currentSignedState,
            }],
            rowCount: 1,
          };
        }

        if (
          text.includes("SELECT payload_hash") ||
          text.includes("INSERT INTO audit_logs")
        ) {
          return { rows: [] };
        }

        return { rows: [] };
      }) as unknown,
    );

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
    const token = await createJWT(demoUser as unknown);
    const ctx = { params: { id: DEMO_MOU_ID }, state: {} } as unknown;

    const verifyReq = new Request(
      `http://localhost/api/mou/${DEMO_MOU_ID}/verify-party`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `auth_token=${token}`,
        },
        body: JSON.stringify({ party_id: 1, method: "otp" }),
      },
    );
    const verifyRes = await verifyPartyRoute.handler.POST?.(
      verifyReq,
      ctx as unknown,
    );
    assertEquals(verifyRes?.status, 201);
    const verifyBody = verifyRes ? await verifyRes.json() : null;
    assertExists(verifyBody?.verification_id);

    const preSignReq = new Request(
      `http://localhost/api/mou/${DEMO_MOU_ID}/sign`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `auth_token=${token}`,
        },
        body: JSON.stringify({
          party_id: 1,
          signer_name: "Demo User",
          clause: "description",
        }),
      },
    );
    const preSignRes = await signRoute.handler.POST?.(
      preSignReq,
      ctx as unknown,
    );
    assertEquals(preSignRes?.status, 400);
    const preSignBody = preSignRes ? await preSignRes.json() : null;
    assertStringIncludes(preSignBody?.message ?? "", "verified before signing");

    const otpReq = new Request("http://localhost/api/identity/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        verification_id: verifyBody?.verification_id,
        otp: "123456",
      }),
    });
    const otpRes = await identityVerifyRoute.handler.POST?.(
      otpReq,
      {} as unknown,
    );
    assertEquals(otpRes?.status, 200);
    const otpBody = otpRes ? await otpRes.json() : null;
    assertEquals(otpBody?.status, "verified");

    const refreshReq = new Request(
      `http://localhost/api/mou/${DEMO_MOU_ID}/refresh`,
      {
        method: "GET",
        headers: { cookie: `auth_token=${token}` },
      },
    );
    const refreshRes = await refreshRoute.handler.GET?.(
      refreshReq,
      ctx as unknown,
    );
    assertEquals(refreshRes?.status, 200);
    const refreshBody = refreshRes ? await refreshRes.json() : null;
    assertEquals(refreshBody?.parties?.[0]?.verification_status, "verified");

    const signReq = new Request(
      `http://localhost/api/mou/${DEMO_MOU_ID}/sign`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `auth_token=${token}`,
        },
        body: JSON.stringify({
          party_id: 1,
          signer_name: "Demo User",
          clause: "description",
        }),
      },
    );
    const signRes = await signRoute.handler.POST?.(signReq, ctx as unknown);
    assertEquals(signRes?.status, 200);
    const signBody = signRes ? await signRes.json() : null;
    assertEquals(signBody?.signed_state?.parties?.[0]?.party_id, "1");

    const finalizeReq = new Request(
      `http://localhost/api/mou/${DEMO_MOU_ID}/finalize`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `auth_token=${token}`,
        },
        body: JSON.stringify({
          signed_state: {
            signatories: [
              {
                party_id: "1",
                party: { party_id: "1", name: "Org A", role: "Owner" },
                signer_name: "Demo User",
                clause: "description",
                signed_at: new Date().toISOString(),
              },
            ],
          },
        }),
      },
    );
    const finalizeRes = await finalizeRoute.handler.POST?.(
      finalizeReq,
      ctx as unknown,
    );
    assertEquals(finalizeRes?.status, 200);
    const finalizeBody = finalizeRes ? await finalizeRes.json() : null;
    assertEquals(finalizeBody?.status, "Active");
    assertEquals(finalizeBody?.pqc_hash?.length > 0, true);
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "identity verification flow initiates and verifies WhatsApp OTP",
  async fn() {
    Deno.env.set("MOCK_DB", "true");
    Deno.env.set("DEFAULT_WHATSAPP_ADAPTER", "mock_delivery");
    Deno.env.set("DEFAULT_SMS_ADAPTER", "mock_delivery");

    const DEMO_MOU_ID = "mou-1";
    const parties = [{
      mou_id: DEMO_MOU_ID,
      party_id: 1,
      role: "Owner",
      name: "Org A",
      address: null,
      type: null,
      verification_status: "unverified",
      verification_updated_at: "",
    }];
    const contactsByParty: Record<number, Record<string, unknown>[]> = {
      1: [{
        contact_id: 10,
        party_id: 1,
        fullname: "Demo User",
        position: null,
        email: "demo@example.com",
        phone: "+254712345678",
      }],
    };

    // @ts-ignore: mock connection
    setMockConnectionOverride(
      ((query: unknown, ...args: unknown[]) => {
        const text = typeof query === "string"
          ? query
          : String((query as Record<string, unknown>).text ?? "");
        const params: unknown[] = typeof query === "object" && query !== null
          ? ((query as Record<string, unknown>).args ?? args) as unknown[]
          : args;

        if (text.includes("FROM mou_parties")) {
          return { rows: parties };
        }

        if (text.includes("FROM contacts")) {
          const partyId = Number(params[0]);
          return { rows: contactsByParty[partyId] ?? [] };
        }

        if (text.includes("FROM mous") && text.includes("WHERE")) {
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
              tenant_id: "tenant-1",
              owning_department_id: "dept-1",
              created_by: "system",
              created_at: new Date(),
              updated_at: new Date(),
              binding_metadata: { description: true },
              is_finalized: false,
              signed_state: { parties: [] },
            }],
          };
        }

        if (text.startsWith("INSERT INTO verification_records")) {
          return { rows: [], rowCount: 1 };
        }

        if (
          text.includes("SELECT payload_hash") ||
          text.includes("INSERT INTO audit_logs")
        ) {
          return { rows: [] };
        }

        return { rows: [] };
      }) as unknown,
    );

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
    const token = await createJWT(demoUser as unknown);
    const ctx = { params: { id: DEMO_MOU_ID }, state: {} } as unknown;

    const verifyReq = new Request(
      `http://localhost/api/mou/${DEMO_MOU_ID}/verify-party`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `auth_token=${token}`,
        },
        body: JSON.stringify({ party_id: 1, method: "whatsapp" }),
      },
    );
    const verifyRes = await verifyPartyRoute.handler.POST?.(
      verifyReq,
      ctx as unknown,
    );
    assertEquals(verifyRes?.status, 201);
    const verifyBody = verifyRes ? await verifyRes.json() : null;
    assertExists(verifyBody?.verification_id);

    const otpReq = new Request("http://localhost/api/identity/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        verification_id: verifyBody?.verification_id,
        otp: "123456",
      }),
    });
    const otpRes = await identityVerifyRoute.handler.POST?.(
      otpReq,
      {} as unknown,
    );
    assertEquals(otpRes?.status, 200);
    const otpBody = otpRes ? await otpRes.json() : null;
    assertEquals(otpBody?.status, "verified");
  },
  sanitizeResources: false,
  sanitizeOps: false,
});
