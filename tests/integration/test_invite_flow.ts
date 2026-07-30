// @ts-nocheck: mock test bypass
import {
  assertEquals,
  assertExists,
} from "https://deno.land/std@0.201.0/testing/asserts.ts";
import { setMockConnectionOverride } from "../../database/connection.ts";
import { createJWT } from "../../utils/auth.ts";
import * as inviteRoute from "../../backend/routes/api/mou/[id]/invite.ts";

Deno.env.set("MOCK_DB", "true");
Deno.env.set("DEFAULT_SMS_ADAPTER", "mock_delivery");
Deno.env.set("DEFAULT_WHATSAPP_ADAPTER", "mock_delivery");

Deno.test("invite flow creates and sends a party invite", async () => {
  const DEMO_MOU_ID = "mou-1";
  const parties = [{
    mou_id: DEMO_MOU_ID,
    party_id: 1,
    role: "Owner",
    name: "Org A",
    address: null,
    type: null,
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
            reference_no: "REF-INV-001",
            title: "Invite Test MOU",
            description: "Test invite MOU",
            start_date: new Date(),
            end_date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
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

      if (text.startsWith("INSERT INTO mou_invites")) {
        return { rows: [], rowCount: 1 };
      }

      return { rows: [] };
    }) as unknown,
  );

  const demoUser = {
    user_id: "demo-user",
    email: "admin@example.com",
    full_name: "Demo User",
    role: "admin",
    tenant_id: "tenant-1",
  } as unknown;

  const token = await createJWT(demoUser);
  const ctx = { params: { id: DEMO_MOU_ID } } as unknown;

  const req = new Request(`http://localhost/api/mou/${DEMO_MOU_ID}/invite`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: `auth_token=${token}`,
    },
    body: JSON.stringify({ party_id: 1, channel: "sms" }),
  });

  const res = await inviteRoute.handler.POST?.(req, ctx as unknown);
  assertEquals(res?.status, 201);
  const body = res ? await res.json() : null;
  assertExists(body?.invite);
  assertEquals(body?.invite?.status, "sent");
});

Deno.test("invite flow creates and sends a WhatsApp party invite", async () => {
  const DEMO_MOU_ID = "mou-1";
  const parties = [{
    mou_id: DEMO_MOU_ID,
    party_id: 1,
    role: "Owner",
    name: "Org A",
    address: null,
    type: null,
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
            reference_no: "REF-INV-001",
            title: "Invite Test MOU",
            description: "Test invite MOU",
            start_date: new Date(),
            end_date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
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

      if (text.startsWith("INSERT INTO mou_invites")) {
        return { rows: [], rowCount: 1 };
      }

      return { rows: [] };
    }) as unknown,
  );

  const demoUser = {
    user_id: "demo-user",
    email: "admin@example.com",
    full_name: "Demo User",
    role: "admin",
    tenant_id: "tenant-1",
  } as unknown;

  const token = await createJWT(demoUser);
  const ctx = { params: { id: DEMO_MOU_ID } } as unknown;

  const req = new Request(`http://localhost/api/mou/${DEMO_MOU_ID}/invite`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: `auth_token=${token}`,
    },
    body: JSON.stringify({ party_id: 1, channel: "whatsapp" }),
  });

  const res = await inviteRoute.handler.POST?.(req, ctx as unknown);
  assertEquals(res?.status, 201);
  const body = res ? await res.json() : null;
  assertExists(body?.invite);
  assertEquals(body?.invite?.status, "sent");
});
