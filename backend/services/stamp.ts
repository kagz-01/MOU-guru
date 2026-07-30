/**
 * Stamp Service for E-CSP / KRA Compliance
 *
 * Handles e-stamp registration, verification, and KRA duty calculations.
 * Supports mock (development) and KRA Live (production) providers.
 */

export interface StampProvider {
  name: string;
  registerStamp(
    reference: string,
    mouData: Record<string, unknown>,
  ): Promise<
    {
      success: boolean;
      stampId?: string;
      receiptNumber?: string;
      error?: string;
    }
  >;
  verifyStamp(
    stampId: string,
  ): Promise<
    { verified: boolean; metadata?: Record<string, unknown>; error?: string }
  >;
}

// ── Mock KRA Stamp Provider (Development / Sandbox) ──
export const MockKRAStampProvider: StampProvider = {
  name: "mock_kra",
  async registerStamp(reference: string, mouData: Record<string, unknown>) {
    await Promise.resolve(); // Satisfy require-await
    console.log(`[Mock KRA Stamp] Registering stamp: ${reference}`);
    console.log(`[Mock KRA Stamp] MOU Data:`, mouData);

    // Simulate KRA receipt number format: A1234567890
    const receiptNumber = `A${Date.now().toString().slice(-9)}`;

    return {
      success: true,
      stampId: `KRA-${reference}-${Date.now()}`,
      receiptNumber,
    };
  },
  async verifyStamp(stampId: string) {
    await Promise.resolve(); // Satisfy require-await
    console.log(`[Mock KRA Stamp] Verifying stamp: ${stampId}`);
    return {
      verified: true,
      metadata: {
        verifiedAt: new Date().toISOString(),
        verificationMethod: "mock_kra",
        riskLevel: "low",
        receiptNumber: `A${Date.now().toString().slice(-9)}`,
        dutyPaid: true,
        jurisdiction: "Kenya",
      },
    };
  },
};

// ── KRA Live Stamp Provider (Production) ──
// Integrates with KRA e-Stamp API (simulated - replace with real endpoints)
export const KRAStampProvider: StampProvider = {
  name: "kra_live",

  async registerStamp(reference: string, mouData: Record<string, unknown>) {
    const kraApiUrl = Deno.env.get("KRA_API_URL");
    const kraApiKey = Deno.env.get("KRA_API_KEY");

    if (!kraApiUrl || !kraApiKey) {
      console.warn(
        "[KRA Live] Missing KRA_API_URL or KRA_API_KEY, falling back to mock",
      );
      return await MockKRAStampProvider.registerStamp(reference, mouData);
    }

    try {
      const response = await fetch(`${kraApiUrl}/api/v1/stamp/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${kraApiKey}`,
          "X-KRA-Client": "MOU-Guru",
        },
        body: JSON.stringify({
          reference_no: reference,
          agreement_type: mouData.type || "mou",
          parties: mouData.parties || [],
          value: mouData.value || 0,
          jurisdiction: mouData.jurisdiction || "Kenya",
          effective_date: mouData.start_date,
          expiry_date: mouData.end_date,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error(
          `[KRA Live] Registration failed: ${response.status} - ${errText}`,
        );
        return { success: false, error: `KRA API error: ${response.status}` };
      }

      const data = await response.json();
      return {
        success: true,
        stampId: data.stamp_id || data.id,
        receiptNumber: data.receipt_number,
      };
    } catch (err) {
      console.error("[KRA Live] Registration error:", err);
      return {
        success: false,
        error: err instanceof Error ? err.message : "Network error",
      };
    }
  },

  async verifyStamp(stampId: string) {
    const kraApiUrl = Deno.env.get("KRA_API_URL");
    const kraApiKey = Deno.env.get("KRA_API_KEY");

    if (!kraApiUrl || !kraApiKey) {
      console.warn("[KRA Live] Missing credentials, falling back to mock");
      return await MockKRAStampProvider.verifyStamp(stampId);
    }

    try {
      const response = await fetch(
        `${kraApiUrl}/api/v1/stamp/verify/${stampId}`,
        {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${kraApiKey}`,
            "X-KRA-Client": "MOU-Guru",
          },
        },
      );

      if (!response.ok) {
        return {
          verified: false,
          error: `Verification failed: ${response.status}`,
        };
      }

      const data = await response.json();
      return {
        verified: data.valid === true,
        metadata: {
          verifiedAt: new Date().toISOString(),
          verificationMethod: "kra_live",
          receiptNumber: data.receipt_number,
          dutyPaid: data.duty_paid,
          jurisdiction: data.jurisdiction || "Kenya",
          riskLevel: data.risk_level || "low",
        },
      };
    } catch (err) {
      console.error("[KRA Live] Verification error:", err);
      return {
        verified: false,
        error: err instanceof Error ? err.message : "Network error",
      };
    }
  },
};

// ── Provider Registry ──
const stampProviders = new Map<string, StampProvider>();

export function registerStampProvider(provider: StampProvider) {
  stampProviders.set(provider.name, provider);
}

export function listStampProviders(): string[] {
  return Array.from(stampProviders.keys());
}

export function getStampProvider(name: string): StampProvider | undefined {
  return stampProviders.get(name);
}

// Register default providers
registerStampProvider(MockKRAStampProvider);
registerStampProvider(KRAStampProvider);

/**
 * Get the active stamp provider based on tenant settings
 */
export async function getActiveStampProvider(
  tenantId?: string,
): Promise<StampProvider> {
  if (tenantId) {
    try {
      const { getSetting } = await import(
        "../../../database/models/tenant_setting.ts"
      );
      const providerName = await getSetting(
        tenantId,
        "compliance",
        "eStampProvider",
      );
      if (providerName && typeof providerName === "string") {
        const provider = getStampProvider(
          providerName === "kra" ? "kra_live" : "mock_kra",
        );
        if (provider) return provider;
      }
    } catch {
      // Fall through to default
    }
  }
  return MockKRAStampProvider;
}

/**
 * Calculate KRA stamp duty based on MOU value
 * Reference: Kenya Stamp Duty Act
 */
export function calculateStampDuty(mouValue: number): number {
  if (mouValue <= 10000) return 100; // Minimum stamp duty
  if (mouValue <= 100000) return Math.ceil(mouValue * 0.001); // 0.1%
  if (mouValue <= 1000000) return Math.ceil(mouValue * 0.0005); // 0.05%
  return Math.ceil(mouValue * 0.00025); // 0.025% for amounts > 1M
}

/**
 * Determine if MOU requires e-stamp based on type and jurisdiction
 */
export function requiresStamp(
  mouType: string,
  jurisdiction: string = "Kenya",
  value?: number,
): boolean {
  const stampableTypes = [
    "partnership",
    "service-level",
    "supply-chain",
    "research-collaboration",
    "licensing",
    "investment",
  ];

  if (jurisdiction !== "Kenya") return false;
  if (!stampableTypes.includes(mouType.toLowerCase())) return false;
  if (value !== undefined && value < 10000) return false;

  return true;
}

/**
 * Format stamp reference for display
 */
export function formatStampReference(reference: string): string {
  return reference.toUpperCase().replace(/\s+/g, "");
}

/**
 * Generate compliance metadata for a stamped MOU
 */
export function generateComplianceMetadata(
  stampReference: string,
  kraDutyPaid: number,
  jurisdiction: string = "Kenya",
): Record<string, unknown> {
  return {
    stampReference: formatStampReference(stampReference),
    kraDutyPaid,
    jurisdiction,
    stampedAt: new Date().toISOString(),
    governmentReady: true,
    complianceLevel: "institutional",
  };
}
