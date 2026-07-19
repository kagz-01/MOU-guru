/**
 * Payment Gating Utilities
 *
 * Helper functions to check payment requirements and gating for MOU operations.
 */

import { checkMouPaymentStatus } from "../database/models/mpesa_payment.ts";
import { queryObject } from "../database/connection.ts";

export interface PaymentGateResult {
  allowed: boolean;
  reason?: string;
  paymentRequired: boolean;
  isPaid: boolean;
}

/**
 * Check if an MOU operation (sign, finalize, download) requires payment
 */
export async function checkPaymentGate(
  mouId: string,
  tenantId: string,
  operation: "sign" | "finalize" | "download" = "finalize",
): Promise<PaymentGateResult> {
  try {
    const status = await checkMouPaymentStatus(mouId, tenantId);

    // If payment not required, always allow
    if (!status.requiresPayment) {
      return {
        allowed: true,
        paymentRequired: false,
        isPaid: true,
      };
    }

    // If payment required but not yet paid
    if (status.requiresPayment && !status.isPaid) {
      return {
        allowed: false,
        reason: `Payment of ${
          getOperationPrice(operation)
        } KES is required to ${operation} this MOU.`,
        paymentRequired: true,
        isPaid: false,
      };
    }

    // Payment required and paid - allow
    return {
      allowed: true,
      paymentRequired: true,
      isPaid: true,
    };
  } catch (_) {
    // Default to allowing on error (fail open)
    return {
      allowed: true,
      paymentRequired: false,
      isPaid: true,
    };
  }
}

/**
 * Get the standard price for an operation
 */
export function getOperationPrice(
  operation: "sign" | "finalize" | "download",
): number {
  const prices: Record<string, number> = {
    sign: 99, // KES
    finalize: 199, // KES
    download: 49, // KES
  };
  return prices[operation] || 199;
}

/**
 * Check if a tenant has pay-per-document billing enabled
 */
export async function isTenantPayPerDoc(tenantId: string): Promise<boolean> {
  try {
    const result = await queryObject<{ billing_model: string }>(
      `SELECT billing_model FROM tenants WHERE tenant_id = $1`,
      [tenantId],
    );
    return result.length > 0 && result[0].billing_model === "pay_per_document";
  } catch (_) {
    return false;
  }
}

/**
 * Get tenant billing configuration
 */
export async function getTenantBillingConfig(tenantId: string) {
  try {
    const result = await queryObject<{
      tenant_id: string;
      billing_model: string;
      subscription_tier: string;
    }>(
      `SELECT tenant_id, billing_model, subscription_tier FROM tenants WHERE tenant_id = $1`,
      [tenantId],
    );
    return result.length > 0 ? result[0] : {
      tenant_id: tenantId,
      billing_model: "free",
      subscription_tier: "community",
    };
  } catch (_) {
    return {
      tenant_id: tenantId,
      billing_model: "free",
      subscription_tier: "community",
    };
  }
}

/**
 * Determine if a specific operation requires payment for this tenant
 */
export async function operationRequiresPayment(
  tenantId: string,
  operation: "sign" | "finalize" | "download",
): Promise<boolean> {
  const config = await getTenantBillingConfig(tenantId);

  // If tenant has premium subscription, no payment required per-document
  if (
    config.subscription_tier === "premium" ||
    config.subscription_tier === "enterprise"
  ) {
    return false;
  }

  // Only finalize and download require payment in pay-per-doc model
  if (config.billing_model === "pay_per_document") {
    return operation === "finalize" || operation === "download";
  }

  return false;
}
