import { Handlers } from "$fresh/server.ts";
import { pool } from "../../../../database/connection.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const body = await req.json();
      console.log("[M-Pesa Callback Received]:", JSON.stringify(body, null, 2));
      
      const callbackData = body?.Body?.stkCallback;

      if (!callbackData) {
        return new Response("Invalid callback structure", { status: 400 });
      }

      const checkoutId = callbackData.CheckoutRequestID;
      const resultCode = callbackData.ResultCode;
      const resultDesc = callbackData.ResultDesc;
      
      let mpesaReceiptNumber = null;

      if (resultCode === 0 && callbackData.CallbackMetadata) {
        // Payment successful
        const metaItems = callbackData.CallbackMetadata.Item;
        const receiptItem = metaItems.find((item: any) => item.Name === "MpesaReceiptNumber");
        if (receiptItem) {
          mpesaReceiptNumber = receiptItem.Value;
        }
        
        const status = "Completed";
        
        // Update transaction and fetch tenant_id
        const txRes = await pool.queryObject<{tenant_id: string, target_tier: string}>(`
          UPDATE billing_transactions 
          SET status = $1, mpesa_receipt_number = $2, result_desc = $3, updated_at = NOW()
          WHERE checkout_request_id = $4
          RETURNING tenant_id, target_tier
        `, [status, mpesaReceiptNumber, resultDesc, checkoutId]);

        if (txRes.rows.length > 0) {
          const tx = txRes.rows[0];
          // Upgrade tenant subscription tier
          await pool.queryObject(`
            UPDATE tenants
            SET subscription_tier = $1, updated_at = NOW()
            WHERE tenant_id = $2
          `, [tx.target_tier, tx.tenant_id]);
          console.log(`[Billing] Tenant ${tx.tenant_id} upgraded to ${tx.target_tier} via M-Pesa ${mpesaReceiptNumber}`);
        }
      } else {
        // Payment failed or cancelled
        await pool.queryObject(`
          UPDATE billing_transactions 
          SET status = 'Failed', result_desc = $1, updated_at = NOW()
          WHERE checkout_request_id = $2
        `, [resultDesc, checkoutId]);
        console.log(`[Billing] Payment failed: ${resultDesc}`);
      }

      // Safaricom expects a success response to acknowledge receipt
      return new Response(JSON.stringify({
        ResultCode: 0,
        ResultDesc: "Accepted"
      }), { 
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
      
    } catch (e) {
      console.error("[M-Pesa Webhook Error]:", e);
      return new Response("Server error", { status: 500 });
    }
  }
};
