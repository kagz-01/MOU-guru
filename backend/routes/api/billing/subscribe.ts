import { Handlers } from "$fresh/server.ts";
import { initiateStkPush } from "../../../services/daraja.ts";
import { queryObject } from "../../../../database/connection.ts";

export const handler: Handlers = {
  async POST(req, _ctx) {
    try {
      const body = await req.json();
      const { phone, tier, tenantId } = body;

      if (!phone || !tier) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Phone and tier are required",
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      // Use provided tenantId or a fallback UUID for local testing
      const tid = tenantId || "00000000-0000-0000-0000-000000000000";

      const amount = tier === "pro" ? 4999 : 14999;

      // Ensure phone format is 254XXXXXXXXX
      let formattedPhone = phone.replace(/\+/g, "").replace(/\s/g, "");
      if (formattedPhone.startsWith("0")) {
        formattedPhone = "254" + formattedPhone.slice(1);
      } else if (!formattedPhone.startsWith("254")) {
        // Fallback or validation error
        return new Response(
          JSON.stringify({
            success: false,
            error:
              "Please enter a valid Kenyan phone number starting with 07, 01 or 254",
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      const response = await initiateStkPush(
        formattedPhone,
        amount,
        `Upgrade-${tier}`,
        `Subscription upgrade - ${tier === "pro" ? "Pro Tier" : "Free Tier"}`,
      );
      const checkoutId = response.CheckoutRequestID;
      const merchantId = response.MerchantRequestID;

      // Save pending transaction to db
      // Using mock DB bypass logic if necessary, but assuming Cockroach is active
      await queryObject(
        `
        INSERT INTO billing_transactions 
        (tenant_id, checkout_request_id, merchant_request_id, phone_number, amount, target_tier)
        VALUES ($1, $2, $3, $4, $5, $6)
      `,
        [tid, checkoutId, merchantId, formattedPhone, amount, tier],
      );

      return new Response(
        JSON.stringify({
          success: true,
          message: "Check your phone for the M-Pesa PIN prompt.",
          checkoutRequestId: checkoutId,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      );
    } catch (e) {
      console.error("[Billing API Error]:", e);
      return new Response(
        JSON.stringify({
          success: false,
          error: typeof e === "object" && e && "message" in e
            ? (e as Error).message
            : "Failed to initiate payment",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        },
      );
    }
  },
};
