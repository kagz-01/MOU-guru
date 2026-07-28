import { Handlers } from "$fresh/server.ts";
import { queryObject } from "../../../../database/connection.ts";
import {
  markPaymentComplete,
  markPaymentFailed,
} from "../../../../database/models/mpesa_payment.ts";
import { addTokens } from "../../../../database/models/wallet.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const body = await req.json();
      console.log("[M-Pesa Callback Received]:", JSON.stringify(body, null, 2));

      const callbackData = body?.Body?.stkCallback;
      const checkoutId = callbackData?.CheckoutRequestID;

      if (!callbackData || !checkoutId) {
        return new Response("Invalid callback structure", { status: 400 });
      }

      const existing = await import(
        "../../../../database/models/mpesa_payment.ts"
      ).then((m) => m.getPaymentByCheckoutId(checkoutId));
      const isTerminal = existing?.status &&
        ["Completed", "Failed", "Cancelled"].includes(existing.status);
      if (isTerminal) {
        return new Response(
          JSON.stringify({
            ResultCode: 0,
            ResultDesc: "Duplicate callback ignored",
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      const resultCode = callbackData.ResultCode;
      const resultDesc = callbackData.ResultDesc;

      let mpesaReceiptNumber = null;

      if (resultCode === 0 && callbackData.CallbackMetadata) {
        // Payment successful
        const metaItems = callbackData.CallbackMetadata.Item;
        const receiptItem = metaItems.find((
          item: { Name: string; Value: string },
        ) => item.Name === "MpesaReceiptNumber");
        if (receiptItem) {
          mpesaReceiptNumber = receiptItem.Value;
        }

        // 1. Update MOU payment if it exists
        const mouPayment = await markPaymentComplete(
          checkoutId,
          mpesaReceiptNumber,
          resultDesc,
        );
        if (mouPayment) {
          console.log(
            `[Payment] MOU ${mouPayment.mou_id} payment completed: ${mouPayment.amount} KES via ${mpesaReceiptNumber}`,
          );
        }

        // 2. Update subscription billing if it exists (existing logic)
        const status = "Completed";

        const txRes = await queryObject<
          { tenant_id: string; target_tier: string }
        >(
          `
          UPDATE billing_transactions 
          SET status = $1, mpesa_receipt_number = $2, result_desc = $3, updated_at = NOW()
          WHERE checkout_request_id = $4
          RETURNING tenant_id, target_tier
        `,
          [status, mpesaReceiptNumber, resultDesc, checkoutId],
        );

        if (txRes.length > 0) {
          const tx = txRes[0];
          await queryObject(
            `
            UPDATE tenants
            SET subscription_tier = $1, updated_at = NOW()
            WHERE tenant_id = $2
          `,
            [tx.target_tier, tx.tenant_id],
          );
          console.log(
            `[Billing] Tenant ${tx.tenant_id} upgraded to ${tx.target_tier} via M-Pesa ${mpesaReceiptNumber}`,
          );
        }

        // 3. Handle wallet top-up if it exists
        const walletRes = await queryObject<
          { tenant_id: string; amount: number }
        >(
          `
          UPDATE wallet_topup_transactions
          SET status = 'completed', mpesa_receipt_number = $1, result_desc = $2, completed_at = NOW()
          WHERE checkout_request_id = $3 AND status = 'pending'
          RETURNING tenant_id, amount
        `,
          [mpesaReceiptNumber, resultDesc, checkoutId],
        );

        if (walletRes.length > 0) {
          const wx = walletRes[0];
          await addTokens(
            wx.tenant_id,
            wx.amount,
            `M-Pesa Top-up (${mpesaReceiptNumber})`,
          );
          console.log(
            `[Wallet] Tenant ${wx.tenant_id} topped up ${wx.amount} tokens via ${mpesaReceiptNumber}`,
          );
        }
      } else {
        // Payment failed - update MOU payment, subscription billing, and wallet top-up
        await markPaymentFailed(checkoutId, resultDesc);

        await queryObject(
          `
          UPDATE billing_transactions 
          SET status = 'Failed', result_desc = $1, updated_at = NOW()
          WHERE checkout_request_id = $2
        `,
          [resultDesc, checkoutId],
        );

        // Mark failed wallet top-up
        await queryObject(
          `
          UPDATE wallet_topup_transactions
          SET status = 'failed', result_desc = $1, updated_at = NOW()
          WHERE checkout_request_id = $2 AND status = 'pending'
        `,
          [resultDesc, checkoutId],
        );

        console.log(`[Payment] Transaction failed: ${resultDesc}`);
      }

      return new Response(
        JSON.stringify({
          ResultCode: 0,
          ResultDesc: "Accepted",
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      );
    } catch (e) {
      console.error("[M-Pesa Webhook Error]:", e);
      return new Response("Server error", { status: 500 });
    }
  },
};
