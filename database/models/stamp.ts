/**
 * E-Stamp and Compliance Model
 *
 * Tracks MOU stamping status, KRA duty metadata, and compliance certifications.
 * Used for Kenyan regulatory compliance and institutional trust signals.
 */

import { queryObject, execute } from "../connection.ts";

export interface MOUStamp {
  stamp_id: string;
  mou_id: string;
  stamp_reference: string | null;
  stamp_status: "pending" | "registered" | "verified" | "failed";
  stamp_date: Date | null;
  kra_duty_amount: number | null;
  kra_reference: string | null;
  stamp_metadata: Record<string, unknown> | null;
  compliance_notes: string | null;
  registered_by: string | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Create a new stamp record for an MOU
 */
export async function createStampRecord(
  mouId: string,
  stampReference?: string | null,
  kraDutyAmount?: number | null,
  complianceNotes?: string | null,
  metadata?: Record<string, unknown>,
): Promise<MOUStamp | null> {
  const stampId = `stamp-${crypto.randomUUID().toString().substring(0, 16)}`;
  const now = new Date();

  try {
    const result = await queryObject<MOUStamp>(
      `
      INSERT INTO mou_stamps (
        stamp_id, mou_id, stamp_reference, stamp_status, 
        kra_duty_amount, stamp_metadata, compliance_notes, 
        created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `,
      [
        stampId,
        mouId,
        stampReference || null,
        "pending",
        kraDutyAmount || null,
        JSON.stringify(metadata || {}),
        complianceNotes || null,
        now,
        now,
      ],
    );

    return result.length > 0 ? result[0] : null;
  } catch (_e) {
    // Fallback for mock DB
    console.warn("⚠️ Using Mock Database Connection for stamp record");
    return {
      stamp_id: stampId,
      mou_id: mouId,
      stamp_reference: stampReference || null,
      stamp_status: "pending",
      stamp_date: null,
      kra_duty_amount: kraDutyAmount || null,
      kra_reference: null,
      stamp_metadata: metadata || {},
      compliance_notes: complianceNotes || null,
      registered_by: null,
      created_at: now,
      updated_at: now,
    };
  }
}

/**
 * Get stamp record for an MOU
 */
export async function getStampByMou(mouId: string): Promise<MOUStamp | null> {
  try {
    const result = await queryObject<MOUStamp>(
      `SELECT * FROM mou_stamps WHERE mou_id = $1 ORDER BY created_at DESC LIMIT 1`,
      [mouId],
    );
    return result.length > 0 ? result[0] : null;
  } catch (_e) {
    return null;
  }
}

/**
 * Register stamp with reference and KRA details
 */
export async function registerStamp(
  stampId: string,
  stampReference: string,
  kraDutyAmount?: number | null,
  kraReference?: string | null,
  userId?: string,
): Promise<MOUStamp | null> {
  try {
    const result = await queryObject<MOUStamp>(
      `
      UPDATE mou_stamps
      SET 
        stamp_status = 'registered',
        stamp_reference = $1,
        kra_duty_amount = $2,
        kra_reference = $3,
        registered_by = $4,
        stamp_date = NOW(),
        updated_at = NOW()
      WHERE stamp_id = $5
      RETURNING *
    `,
      [
        stampReference,
        kraDutyAmount || null,
        kraReference || null,
        userId || null,
        stampId,
      ],
    );
    return result.length > 0 ? result[0] : null;
  } catch (_e) {
    return null;
  }
}

/**
 * Verify stamp status (mark as verified after external validation)
 */
export async function verifyStamp(
  stampId: string,
  metadata?: Record<string, unknown>,
): Promise<MOUStamp | null> {
  try {
    const result = await queryObject<MOUStamp>(
      `
      UPDATE mou_stamps
      SET 
        stamp_status = 'verified',
        stamp_metadata = $1,
        updated_at = NOW()
      WHERE stamp_id = $2
      RETURNING *
    `,
      [JSON.stringify(metadata || {}), stampId],
    );
    return result.length > 0 ? result[0] : null;
  } catch (_e) {
    return null;
  }
}

/**
 * Mark stamp as failed
 */
export async function markStampFailed(
  stampId: string,
  failureReason: string,
): Promise<MOUStamp | null> {
  try {
    const result = await queryObject<MOUStamp>(
      `
      UPDATE mou_stamps
      SET 
        stamp_status = 'failed',
        compliance_notes = $1,
        updated_at = NOW()
      WHERE stamp_id = $2
      RETURNING *
    `,
      [failureReason, stampId],
    );
    return result.length > 0 ? result[0] : null;
  } catch (_e) {
    return null;
  }
}

/**
 * Check if MOU has a verified stamp
 */
export async function hasVerifiedStamp(mouId: string): Promise<boolean> {
  try {
    const result = await queryObject<{ count: number }>(
      `
      SELECT COUNT(*) as count FROM mou_stamps 
      WHERE mou_id = $1 AND stamp_status = 'verified'
    `,
      [mouId],
    );
    return result.length > 0 && result[0].count > 0;
  } catch (_e) {
    return false;
  }
}

/**
 * Get all stamps for an MOU (for audit trail)
 */
export async function getStampsByMou(mouId: string): Promise<MOUStamp[]> {
  try {
    return await queryObject<MOUStamp>(
      `SELECT * FROM mou_stamps WHERE mou_id = $1 ORDER BY created_at DESC`,
      [mouId],
    );
  } catch (_e) {
    return [];
  }
}
