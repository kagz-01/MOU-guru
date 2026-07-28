import { Handlers } from "$fresh/server.ts";
import { initiateStkPush } from "../../../services/daraja.ts";
import { queryObject } from "../../../../database/connection.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    try {
      const tenantId = (ctx.state as Record<string, unknown>)
        .tenant_id as string;
      if (!tenantId) {
        return new Response(
          JSON.stringify({ success: false, error: "Unauthorized" }),
          { status: 401, headers: { "Content-Type": "application/json" } },
        );
      }

      const body = await req.json();
      const { phone, amount } = body;

      if (!phone || !amount || typeof amount !== "number" || amount <= 0) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Phone and valid amount are required",
          }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      if (amount < 100) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Minimum top-up is KES 100",
          }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      // Format phone to 254XXXXXXXXX
      let formattedPhone = phone.replace(/\+/g, "").replace(/\s/g, "");
      if (formattedPhone.startsWith("0")) {
        formattedPhone = "254" + formattedPhone.slice(1);
      } else if (!formattedPhone.startsWith("254")) {
        return new Response(
          JSON.stringify({
            success: false,
            error:
              "Please enter a valid Kenyan phone number starting with 07, 01 or 254",
          }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      // Initiate M-Pesa STK Push
      const response = await initiateStkPush(
        formattedPhone,
        amount,
        `WALLET-${tenantId.slice(0, 8)}`,
        `Wallet Top-up: ${amount} tokens`,
      );

      const checkoutId = response.CheckoutRequestID;
      const merchantId = response.MerchantRequestID;

      // Record the pending wallet top-up transaction
      await queryObject(
        `INSERT INTO wallet_topup_transactions 
         (tenant_id, checkout_request_id, merchant_request_id, phone_number, amount, status)
         VALUES ($1, $2, $3, $4, $5, 'pending')`,
        [tenantId, checkoutId, merchantId, formattedPhone, amount],
      );

      return new Response(
        JSON.stringify({
          success: true,
          message: "Check your phone for the M-Pesa PIN prompt.",
          checkoutRequestId: checkoutId,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    } catch (e) {
      console.error("[Wallet Top-up API Error]:", e);
      return new Response(
        JSON.stringify({
          success: false,
          error: typeof e === "object" && e && "message" in e
            ? (e as Error).message
            : "Failed to initiate payment",
        }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};
