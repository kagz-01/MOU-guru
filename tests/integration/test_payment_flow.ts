// @ts-nocheck: mock test bypass
/**
 * Integration Test: Payment Flow
 *
 * Tests the complete M-PESA payment initiation and callback handling flow.
 */

import {
  assertEquals,
  assertExists,
} from "https://deno.land/std@0.201.0/testing/asserts.ts";
import {
  MockQueryResult,
  setMockConnectionOverride,
} from "../../database/connection.ts";
import { createJWT } from "../../utils/auth.ts";
import * as _paymentRoute from "../../backend/routes/api/mou/[id]/pay.ts";

Deno.env.set("MOCK_DB", "true");

Deno.test("payment flow initiates M-Pesa STK Push and records transaction", async () => {
  const DEMO_MOU_ID = "mou-payment-test";
  const DEMO_PARTY_ID = 2;
  const DEMO_TENANT_ID = "tenant-payment-test";
  const DEMO_USER_ID = "user-payment-test";

  const token = await createJWT({
    user_id: DEMO_USER_ID,
    email: "user-payment-test@example.com",
    full_name: "Payment Test User",
    role: "admin",
    tenant_id: DEMO_TENANT_ID,
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
  });

  setMockConnectionOverride(<T>(query: unknown) => {
    const text = typeof query === "string"
      ? query
      : (query as Record<string, unknown>).text as string ?? "";

    if (text.includes("FROM mous") && text.includes("WHERE")) {
      return Promise.resolve({
        rows: [{
          mou_id: DEMO_MOU_ID,
          tenant_id: DEMO_TENANT_ID,
          title: "Payment Test MOU",
          created_by: DEMO_USER_ID,
        }],
      } as unknown as MockQueryResult<T>);
    }

    if (text.includes("FROM mou_parties")) {
      return Promise.resolve({
        rows: [{
          party_id: DEMO_PARTY_ID,
          mou_id: DEMO_MOU_ID,
          role: "Buyer",
          name: "Test Buyer Org",
        }],
      } as unknown as MockQueryResult<T>);
    }

    if (text.includes("INSERT INTO mou_payments")) {
      // Mock successful payment record creation
      return Promise.resolve({
        rows: [{
          payment_id: "pay-test123",
          mou_id: DEMO_MOU_ID,
          party_id: DEMO_PARTY_ID,
          tenant_id: DEMO_TENANT_ID,
          amount: 199,
          phone_number: "+254712345678",
          checkout_request_id: "WS_CO_11121504150410310738",
          status: "Pending",
          payment_type: "pay_per_document",
          created_at: new Date(),
          updated_at: new Date(),
        }],
      } as unknown as MockQueryResult<T>);
    }

    return Promise.resolve({ rows: [] } as unknown as MockQueryResult<T>);
  });

  // Test payload
  const paymentPayload = {
    party_id: DEMO_PARTY_ID,
    amount: 199,
    phone_number: "+254712345678",
    payment_type: "pay_per_document",
  };

  // Create mock request
  const mockReq = new Request(
    `http://localhost:8000/api/mou/${DEMO_MOU_ID}/pay`,
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(paymentPayload),
    },
  );

  // Call payment handler
  const response = await (handler as unknown as {
    GET?: (...args: unknown[]) => unknown;
    POST?: (...args: unknown[]) => unknown;
  }).POST(mockReq, {
    params: { id: DEMO_MOU_ID },
  });

  // Verify response
  assertEquals(response.status, 201);

  const responseBody = await response.json();
  assertEquals(responseBody.success, true);
  assertExists(responseBody.checkout_request_id);
  assertEquals(
    responseBody.message,
    "Payment initiated. Please check your phone for M-Pesa PIN prompt.",
  );

  console.log(
    `✓ Payment flow test passed - Checkout ID: ${responseBody.checkout_request_id}`,
  );
});

Deno.test("payment route rejects unauthorized requests", async () => {
  const DEMO_MOU_ID = "mou-payment-unauth";

  const mockReq = new Request(
    `http://localhost:8000/api/mou/${DEMO_MOU_ID}/pay`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        party_id: 1,
        amount: 199,
        phone_number: "+254712345678",
      }),
    },
  );

  const response = await (handler as unknown as {
    GET?: (...args: unknown[]) => unknown;
    POST?: (...args: unknown[]) => unknown;
  }).POST(mockReq, {} as unknown);
  assertEquals(response.status, 401);

  const responseBody = await response.json();
  assertEquals(responseBody.error, "Missing or invalid authorization");
  console.log("✓ Unauthorized payment request correctly rejected");
});

Deno.test("payment route validates required fields", async () => {
  const DEMO_MOU_ID = "mou-payment-validation";
  const DEMO_TENANT_ID = "tenant-payment-test";
  const DEMO_USER_ID = "user-payment-test";

  const token = await createJWT({
    user_id: DEMO_USER_ID,
    email: "user-payment-validation@example.com",
    full_name: "Payment Validation User",
    role: "admin",
    tenant_id: DEMO_TENANT_ID,
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
  });

  setMockConnectionOverride(<T>(query: unknown) => {
    const text = typeof query === "string"
      ? query
      : (query as Record<string, unknown>).text as string ?? "";

    if (text.includes("FROM mous")) {
      return Promise.resolve({
        rows: [{
          mou_id: DEMO_MOU_ID,
          tenant_id: DEMO_TENANT_ID,
          title: "Validation Test MOU",
          created_by: DEMO_USER_ID,
        }],
      } as unknown as MockQueryResult<T>);
    }

    return Promise.resolve({ rows: [] } as unknown as MockQueryResult<T>);
  });

  // Missing amount
  const mockReq = new Request(
    `http://localhost:8000/api/mou/${DEMO_MOU_ID}/pay`,
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        party_id: 1,
        phone_number: "+254712345678",
        // amount missing
      }),
    },
  );

  const response = await (handler as unknown as {
    GET?: (...args: unknown[]) => unknown;
    POST?: (...args: unknown[]) => unknown;
  }).POST(mockReq, {
    params: { id: DEMO_MOU_ID },
  });
  assertEquals(response.status, 400);

  const responseBody = await response.json();
  assertEquals(
    responseBody.error,
    "Missing required fields: party_id, amount, phone_number",
  );

  console.log("✓ Payment validation correctly rejects incomplete payload");
});
