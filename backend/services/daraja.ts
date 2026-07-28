/**
 * Daraja M-Pesa Integration Service
 *
 * Implements DarajaAdapter pattern for STK Push and Queries.
 * Provides fallback mock responses for sandbox environments and
 * circuit-breaker resilience for Live Safaricom API calls.
 */

import { withRetry } from "../../utils/circuit_breaker.ts";
import { createLogger } from "../../utils/logger.ts";

const log = createLogger("DarajaService");

const DARAJA_CONSUMER_KEY = Deno.env.get("DARAJA_CONSUMER_KEY") || "";
const DARAJA_CONSUMER_SECRET = Deno.env.get("DARAJA_CONSUMER_SECRET") || "";
const DARAJA_SHORTCODE = Deno.env.get("DARAJA_SHORTCODE") || "174379";
const DARAJA_PASSKEY = Deno.env.get("DARAJA_PASSKEY") || "";
const BASE_URL = Deno.env.get("DARAJA_BASE_URL") ||
  "https://sandbox.safaricom.co.ke";

export interface StkPushResult {
  CheckoutRequestID: string;
  ResponseCode: string;
  ResponseDescription: string;
  MerchantRequestID: string;
  errorMessage?: string;
}

export interface DarajaAdapter {
  initiateStkPush(
    phoneNumber: string,
    amount: number,
    accountReference: string,
    description: string,
  ): Promise<StkPushResult>;

  stkPushQuery(checkoutRequestId: string): Promise<Record<string, unknown>>;
}

/**
 * Mock Adapter for deterministic sandbox environments
 */
export const MockDarajaAdapter: DarajaAdapter = {
  initiateStkPush(phoneNumber, amount, _accountReference, _description) {
    log.info(
      `[Mock Daraja] Initiating STK push to ${phoneNumber} for ${amount} KES`,
    );
    return Promise.resolve({
      CheckoutRequestID: `MOCK_CHECKOUT_${
        crypto.randomUUID().toString().slice(0, 12)
      }`,
      ResponseCode: "0",
      ResponseDescription: "Success. Fake sandbox response.",
      MerchantRequestID: `MOCK_MERCHANT_${
        crypto.randomUUID().toString().slice(0, 12)
      }`,
    });
  },

  stkPushQuery(checkoutRequestId) {
    log.info(`[Mock Daraja] Querying STK push ${checkoutRequestId}`);
    return Promise.resolve({
      ResponseCode: "0",
      ResponseDescription:
        "The service request has been accepted successsfully",
      ResultCode: "0",
      ResultDesc: "The service request is processed successfully.",
      CheckoutRequestID: checkoutRequestId,
      MerchantRequestID: "MOCK_MERCHANT",
    });
  },
};

/**
 * Live Adapter connecting to Safaricom Daraja API
 */
export const LiveDarajaAdapter: DarajaAdapter = {
  async initiateStkPush(phoneNumber, amount, accountReference, description) {
    const token = await getAccessTokenWithRetry();
    const { timestamp, password } = generateDarajaAuth();

    const appBase = Deno.env.get("APP_BASE") || "http://localhost:8000";
    const callbackUrl = `${appBase}/api/billing/mpesa-callback`;

    const payload = {
      BusinessShortCode: DARAJA_SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: Math.round(amount),
      PartyA: phoneNumber,
      PartyB: DARAJA_SHORTCODE,
      PhoneNumber: phoneNumber,
      CallBackURL: callbackUrl,
      AccountReference: accountReference.substring(0, 12), // Max 12 chars allowed
      TransactionDesc: description.substring(0, 13), // Max 13 chars allowed
    };

    return await withRetry(async () => {
      const response = await fetch(
        `${BASE_URL}/mpesa/stkpush/v1/processrequest`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`STK Push failed: ${errText}`);
      }
      return response.json();
    }, { serviceName: "Daraja-STKPush", maxRetries: 3, baseDelayMs: 2000 });
  },

  async stkPushQuery(checkoutRequestId) {
    const token = await getAccessTokenWithRetry();
    const { timestamp, password } = generateDarajaAuth();

    const payload = {
      BusinessShortCode: DARAJA_SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId,
    };

    return await withRetry(async () => {
      const response = await fetch(`${BASE_URL}/mpesa/stkpushquery/v1/query`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`STK Push Query failed: ${errText}`);
      }
      return response.json();
    }, { serviceName: "Daraja-STKQuery", maxRetries: 3, baseDelayMs: 2000 });
  },
};

// ---- Internal Helpers ----

function generateDarajaAuth() {
  const date = new Date();
  const timestamp = date.getFullYear().toString() +
    (date.getMonth() + 1).toString().padStart(2, "0") +
    date.getDate().toString().padStart(2, "0") +
    date.getHours().toString().padStart(2, "0") +
    date.getMinutes().toString().padStart(2, "0") +
    date.getSeconds().toString().padStart(2, "0");

  const password = btoa(`${DARAJA_SHORTCODE}${DARAJA_PASSKEY}${timestamp}`);
  return { timestamp, password };
}

async function getAccessTokenWithRetry(): Promise<string> {
  return await withRetry(async () => {
    const credentials = btoa(
      `${DARAJA_CONSUMER_KEY}:${DARAJA_CONSUMER_SECRET}`,
    );
    const response = await fetch(
      `${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`,
      { headers: { Authorization: `Basic ${credentials}` } },
    );

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Failed to get Daraja access token: ${text}`);
    }

    const data = await response.json();
    return data.access_token;
  }, { serviceName: "Daraja-Auth", maxRetries: 3, baseDelayMs: 1500 });
}

// Export the active service based on environment
export const darajaService: DarajaAdapter =
  Deno.env.get("MOCK_DB") === "true" || !DARAJA_CONSUMER_KEY
    ? MockDarajaAdapter
    : LiveDarajaAdapter;

// For backward compatibility while refactoring
export const initiateStkPush = darajaService.initiateStkPush.bind(
  darajaService,
);
