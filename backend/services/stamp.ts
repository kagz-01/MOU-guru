/**
 * Stamp Service for E-CSP / KRA Compliance
 *
 * Handles e-stamp registration, verification, and KRA duty calculations.
 * Supports manual registration and optional integration with external stamp providers.
 */

export interface StampProvider {
  name: string;
  registerStamp(
    reference: string,
    mouData: Record<string, unknown>,
  ): Promise<{ success: boolean; stampId?: string; error?: string }>;
  verifyStamp(
    stampId: string,
  ): Promise<{ verified: boolean; metadata?: Record<string, unknown> }>;
}

// Mock KRA stamp provider for sandbox/testing
export const MockKRAStampProvider: StampProvider = {
  name: "mock_kra",
  async registerStamp(reference: string, mouData: Record<string, unknown>) {
    console.log(`[Mock KRA Stamp] Registering stamp: ${reference}`);
    console.log(`[Mock KRA Stamp] MOU Data:`, mouData);
    return {
      success: true,
      stampId: `KRA-${reference}-${Date.now()}`,
    };
  },
  async verifyStamp(stampId: string) {
    console.log(`[Mock KRA Stamp] Verifying stamp: ${stampId}`);
    return {
      verified: true,
      metadata: {
        verifiedAt: new Date().toISOString(),
        verificationMethod: "mock_kra",
        riskLevel: "low",
      },
    };
  },
};

// Placeholder for real KRA integration (future)
export const KRAStampProvider: StampProvider = {
  name: "kra_live",
  async registerStamp(reference: string, mouData: Record<string, unknown>) {
    // TODO: Implement real KRA API integration
    // Would call KRA e-stamp API with credentials
    console.warn(
      "[KRA Live Stamp] Real KRA integration not yet implemented. Using mock.",
    );
    return await MockKRAStampProvider.registerStamp(reference, mouData);
  },
  async verifyStamp(stampId: string) {
    // TODO: Implement real KRA verification
    console.warn(
      "[KRA Live Stamp] Real KRA verification not yet implemented. Using mock.",
    );
    return await MockKRAStampProvider.verifyStamp(stampId);
  },
};

// Registry of available providers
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
 * Calculate KRA stamp duty based on MOU value
 * Reference: KRA Stamp Duty Act
 */
export function calculateStampDuty(mouValue: number): number {
  // Simplified KRA stamp duty calculation
  // Actual rates vary by agreement type and value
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
  // Most commercial MOUs in Kenya require stamp duty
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
  if (value !== undefined && value < 10000) return false; // Below minimum

  return true;
}

/**
 * Format stamp reference for display (e.g., KRA receipt number)
 */
export function formatStampReference(reference: string): string {
  // Ensure consistent formatting for display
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
