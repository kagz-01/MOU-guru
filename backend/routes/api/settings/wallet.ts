import { Handlers } from "$fresh/server.ts";
import {
  addTokens,
  getRecentTransactions,
  getWalletBalance,
} from "../../../../database/models/wallet.ts";

export const handler: Handlers = {
  async GET(_req, ctx) {
    try {
      const tenantId = ctx.state.tenant_id as string;
      if (!tenantId) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
        });
      }

      const balance = await getWalletBalance(tenantId);
      const transactions = await getRecentTransactions(tenantId, 10);

      return new Response(
        JSON.stringify({ balance, transactions }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("[Wallet API GET]", err);
      return new Response(
        JSON.stringify({ error: "Failed to fetch wallet state" }),
        { status: 500 },
      );
    }
  },

  async POST(req, ctx) {
    try {
      const tenantId = ctx.state.tenant_id as string;
      if (!tenantId) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
        });
      }

      const body = await req.json().catch(() => ({}));
      const amount = Number(body.amount);
      if (isNaN(amount) || amount <= 0) {
        return new Response(
          JSON.stringify({ error: "Valid amount required" }),
          { status: 400 },
        );
      }

      // Simulate a purchase top-up
      const newBalance = await addTokens(tenantId, amount, "Wallet Top-up");

      return new Response(
        JSON.stringify({ success: true, balance: newBalance }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("[Wallet API POST]", err);
      return new Response(
        JSON.stringify({ error: "Failed to process top-up" }),
        { status: 500 },
      );
    }
  },
};
