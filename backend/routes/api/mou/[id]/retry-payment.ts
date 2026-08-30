/**
 * POST /api/mou/[id]/retry-payment
 *
 * Retry a failed M-Pesa payment.
 * Refunds the original deduction and re-initiates payment.
 *
 * Payload:
 * {
 *   payment_id: string,
 *   phone_number?: string  // optional, uses original if not provided
 * }
 */

import { Handlers } from "$fresh/server.ts";
import { authenticateRequest } from "../../../../../utils/auth_helpers.ts";
import { getAccessibleMOUById } from "../../../../../database/models/mou.ts";
import { queryObject } from "../../../../../database/connection.ts";
import { addTokens } from "../../../../../database/models/wallet.ts";
import { createPaymentRecord } from "../../../../../database/models/mpesa_payment.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    try {
      const decoded = await authenticateRequest(req);
      if (!decoded) {
        return new Response(
          JSON.stringify({ error: "Missing or invalid authorization" }),
          { status: 401 },
        );
      }

      const tenantId = decoded.tenant_id;
      if (!tenantId) {
        return new Response(
          JSON.stringify({ error: "Tenant context missing" }),
          { status: 403 },
        );
      }

      const mouId = ctx?.params?.id;
      if (!mouId) {
        return new Response(JSON.stringify({ error: "MOU ID required" }), {
          status: 400,
        });
      }

      // Verify MOU access
      const mou = await getAccessibleMOUById(mouId, tenantId);
      if (!mou) {
        return new Response(
          JSON.stringify({ error: "MOU not found or access denied" }),
          { status: 404 },
        );
      }

      const body = await req.json();
      const { payment_id, phone_number } = body;

      if (!payment_id) {
        return new Response(
          JSON.stringify({ error: "payment_id is required" }),
          { status: 400 },
        );
      }

      // Find the failed payment
      const payments = await queryObject<{
        payment_id: string;
        party_id: string;
        amount: number;
        phone_number: string;
        status: string;
        tokens_deducted: number;
        payment_type: string;
      }>(
        `SELECT payment_id, party_id, amount, phone_number, status,
                (metadata->>'tokens_deducted')::int as tokens_deducted,
                payment_type
         FROM mou_payments
         WHERE payment_id = $1 AND mou_id = $2`,
        [payment_id, mouId],
      );

      const payment = payments[0];
      if (!payment) {
        return new Response(
          JSON.stringify({ error: "Payment not found" }),
          { status: 404 },
        );
      }

      if (payment.status !== "Failed") {
        return new Response(
          JSON.stringify({ error: `Payment is ${payment.status}, not Failed` }),
          { status: 400 },
        );
      }

      // Refund the original token deduction
      if (payment.tokens_deducted && payment.tokens_deducted > 0) {
        try {
          await addTokens(
            tenantId,
            payment.tokens_deducted,
            `Refund for failed payment ${payment_id}`,
          );
        } catch (err) {
          console.error("Failed to refund tokens:", err);
          return new Response(
            JSON.stringify({ error: "Failed to refund tokens" }),
            { status: 500 },
          );
        }
      }

      // Mark original payment as Refunded
      await queryObject(
        `UPDATE mou_payments SET status = 'Refunded', updated_at = CURRENT_TIMESTAMP WHERE payment_id = $1`,
        [payment_id],
      );

      // Create new payment record
      const newCheckoutId = `retry-${crypto.randomUUID()}`;
      const newPayment = await createPaymentRecord(
        mouId,
        Number(payment.party_id),
        tenantId,
        payment.amount,
        phone_number || payment.phone_number,
        newCheckoutId,
        payment.payment_type || "pay_per_document",
        {
          retry_of: payment_id,
          tokens_deducted: payment.tokens_deducted,
        },
      );

      // Deduct tokens again
      const tokensRequired = payment.tokens_deducted || Math.max(1, Math.ceil(payment.amount / 100));
      const { deductTokens: deduct } = await import("../../../../../database/models/wallet.ts");
      let newBalance = 0;
      try {
        newBalance = await deduct(
          tenantId,
          tokensRequired,
          `Retry payment for MOU ${mouId}`,
        );
      } catch (err) {
        return new Response(
          JSON.stringify({ error: "Insufficient tokens for retry" }),
          { status: 402 },
        );
      }

      console.log(
        `[Payment Retry] Retried payment ${payment_id} → ${newCheckoutId}. Deducted ${tokensRequired} tokens.`,
      );

      return new Response(
        JSON.stringify({
          success: true,
          message: "Payment retried successfully",
          original_payment_id: payment_id,
          new_checkout_request_id: newCheckoutId,
          new_balance: newBalance,
        }),
        { status: 200 },
      );
    } catch (e) {
      console.error("[Retry Payment Error]:", e);
      return new Response(
        JSON.stringify({ error: "Internal server error" }),
        { status: 500 },
      );
    }
  },
};
