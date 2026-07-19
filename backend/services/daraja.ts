/**
 * Daraja M-Pesa Integration Service
 *
 * Handles STK Push (Lipa na M-Pesa Online) initiation for subscription upgrades.
 */

const DARAJA_CONSUMER_KEY = Deno.env.get("DARAJA_CONSUMER_KEY") || "";
const DARAJA_CONSUMER_SECRET = Deno.env.get("DARAJA_CONSUMER_SECRET") || "";
const DARAJA_SHORTCODE = Deno.env.get("DARAJA_SHORTCODE") || "174379";
const DARAJA_PASSKEY = Deno.env.get("DARAJA_PASSKEY") || "";
const BASE_URL = "https://sandbox.safaricom.co.ke";

async function getAccessToken(): Promise<string> {
  const credentials = btoa(`${DARAJA_CONSUMER_KEY}:${DARAJA_CONSUMER_SECRET}`);
  const response = await fetch(
    `${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`,
    {
      headers: {
        Authorization: `Basic ${credentials}`,
      },
    },
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Failed to get Daraja access token: ${text}`);
  }

  const data = await response.json();
  return data.access_token;
}

export async function initiateStkPush(
  phoneNumber: string,
  amount: number,
  accountReference: string,
) {
  if (Deno.env.get("MOCK_DB") === "true") {
    return {
      CheckoutRequestID: `MOCK_CHECKOUT_${
        crypto.randomUUID().toString().slice(0, 12)
      }`,
      ResponseCode: "0",
      ResponseDescription: "Success. Fake sandbox response.",
      MerchantRequestID: `MOCK_MERCHANT_${
        crypto.randomUUID().toString().slice(0, 12)
      }`,
    };
  }

  const token = await getAccessToken();

  // Daraja expects timestamp in YYYYMMDDHHmmss format
  const date = new Date();
  const timestamp = date.getFullYear().toString() +
    (date.getMonth() + 1).toString().padStart(2, "0") +
    date.getDate().toString().padStart(2, "0") +
    date.getHours().toString().padStart(2, "0") +
    date.getMinutes().toString().padStart(2, "0") +
    date.getSeconds().toString().padStart(2, "0");

  const password = btoa(`${DARAJA_SHORTCODE}${DARAJA_PASSKEY}${timestamp}`);

  // In production, this must be a public HTTPS URL.
  // For local development, this needs to be an ngrok URL to receive Safaricom webhooks.
  const appBase = Deno.env.get("APP_BASE") || "http://localhost:8000";
  const callbackUrl = `${appBase}/api/billing/mpesa-callback`;

  const payload = {
    BusinessShortCode: DARAJA_SHORTCODE,
    Password: password,
    Timestamp: timestamp,
    TransactionType: "CustomerPayBillOnline",
    Amount: amount,
    PartyA: phoneNumber,
    PartyB: DARAJA_SHORTCODE,
    PhoneNumber: phoneNumber,
    CallBackURL: callbackUrl,
    AccountReference: accountReference,
    TransactionDesc: "MOU-Guru Subscription Upgrade",
  };

  const response = await fetch(`${BASE_URL}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Daraja API Error: ${err}`);
  }

  return response.json();
}
