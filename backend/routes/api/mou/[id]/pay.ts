/**
 * POST /api/mou/[id]/pay
 *
 * Initiate a Daraja M-PESA STK Push payment for MOU.
 * Supports pay-per-document billing and premium feature purchases.
 *
 * Payload:
 * {
 *   party_id: number,
 *   amount: number,
 *   phone_number: string,
 *   payment_type?: "pay_per_document" | "premium_feature" | "rush_processing",
 *   metadata?: { [key: string]: any }
 * }
 *
 * Response:
 * {
 *   success: boolean,
 *   checkout_request_id?: string,
 *   message?: string,
 *   error?: string
 * }
 */

import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { getAccessibleMOUById } from "../../../../../database/models/mou.ts";
import { getPartiesByMOU } from "../../../../../database/models/mou_parties.ts";
import {
  createPaymentRecord,
} from "../../../../../database/models/mpesa_payment.ts";
import { deductTokens } from "../../../../../database/models/wallet.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    try {
      // 1. Verify JWT from Authorization header or auth_token cookie
      const authHeader = req.headers.get("Authorization");
      let token: string | null = null;
      if (authHeader?.startsWith("Bearer ")) {
        token = authHeader.substring(7);
      } else {
        const cookies = req.headers.get("cookie") || "";
        const tokenMatch = cookies.match(/auth_token=([^;]+)/);
        token = tokenMatch ? tokenMatch[1] : null;
      }

      if (!token) {
        return new Response(
          JSON.stringify({ error: "Missing or invalid authorization" }),
          { status: 401 },
        );
      }

      const decoded = await verifyJWT(token);
      if (!decoded) {
        return new Response(JSON.stringify({ error: "Invalid token" }), {
          status: 401,
        });
      }

      const tenantId = decoded.tenant_id;
      if (!tenantId) {
        return new Response(
          JSON.stringify({ error: "Tenant context missing" }),
          {
            status: 403,
          },
        );
      }

      const mouId = ctx?.params?.id || (() => {
        const url = new URL(req.url);
        const parts = url.pathname.split("/");
        const idIndex = parts.findIndex((part) => part === "mou") + 2;
        return parts[idIndex] || null;
      })();

      if (!mouId) {
        return new Response(JSON.stringify({ error: "MOU ID required" }), {
          status: 400,
        });
      }

      // 3. Verify MOU access
      const mou = await getAccessibleMOUById(mouId, tenantId);
      if (!mou) {
        return new Response(
          JSON.stringify({ error: "MOU not found or access denied" }),
          { status: 404 },
        );
      }

      // 4. Parse payload
      const body = await req.json();
      const { party_id, amount, phone_number, payment_type, metadata } = body;

      if (!party_id || !amount || !phone_number) {
        return new Response(
          JSON.stringify({
            error: "Missing required fields: party_id, amount, phone_number",
          }),
          { status: 400 },
        );
      }

      if (amount <= 0) {
        return new Response(
          JSON.stringify({ error: "Amount must be greater than 0" }),
          { status: 400 },
        );
      }

      // 5. Verify party exists in this MOU
      const parties = await getPartiesByMOU(mouId);
      const party = parties.find((p: { party_id?: number | string }) =>
        p.party_id === party_id
      );
      if (!party) {
        return new Response(
          JSON.stringify({ error: "Party not found in this MOU" }),
          { status: 404 },
        );
      }

      // 6. Deduct Tokens from Wallet
      // 1 Token = 100 KES.
      const tokensRequired = Math.max(1, Math.ceil(amount / 100));
      const descPrefix = payment_type === "premium_feature"
        ? "Premium: "
        : "Fee: ";
      const description = `${descPrefix}${
        mou.title || mouId
      } (Party ${party_id})`;

      let newBalance = 0;
      try {
        newBalance = await deductTokens(tenantId, tokensRequired, description);
      } catch (err: unknown) {
        const msg = err instanceof Error
          ? err.message
          : "Insufficient tokens or wallet error";
        return new Response(
          JSON.stringify({ error: msg }),
          { status: 402 },
        );
      }

      // Generate a mock checkout ID for compatibility with the payment table
      const checkoutRequestId = `wallet-${crypto.randomUUID()}`;

      // 7. Record payment transaction (store tokens converted back to KES conceptually or just the amount)
      const payment = await createPaymentRecord(
        mouId,
        party_id,
        tenantId,
        amount, // Storing original fiat amount for history
        phone_number,
        checkoutRequestId,
        payment_type || "pay_per_document",
        {
          ...metadata,
          tokens_deducted: tokensRequired,
          wallet_balance: newBalance,
        },
      );

      if (!payment) {
        return new Response(
          JSON.stringify({
            error: "Payment deducted but recording failed",
            checkout_request_id: checkoutRequestId,
          }),
          { status: 502 },
        );
      }

      console.log(
        `[Payment] Deducted ${tokensRequired} token(s) for MOU ${mouId}, Party ${party_id}. New balance: ${newBalance}`,
      );

      return new Response(
        JSON.stringify({
          success: true,
          checkout_request_id: payment.checkout_request_id,
          new_balance: newBalance,
          message: `Payment successful! Deducted ${tokensRequired} Token(s).`,
        }),
        { status: 201 },
      );
    } catch (e) {
      console.error("[Payment Route Error]:", e);
      return new Response(
        JSON.stringify({ error: "Internal server error" }),
        { status: 500 },
      );
    }
  },
};
