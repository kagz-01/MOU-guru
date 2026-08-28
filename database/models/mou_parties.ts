// db/models/mou_parties.ts
import { getConnection } from "../connection.ts";

export type MOU_Party = {
  mou_id: number;
  party_id: number;
  role: string;
};

export type MOUPartyDetail = {
  mou_id: number;
  party_id: number;
  role: string;
  name: string;
  address: string | null;
  type: string | null;
  verification_status?: string;
  verification_updated_at?: string;
  approval_role?: string;
  approval_status?: "Pending" | "Approved" | "Rejected" | "Not Required";
  review_comments?: string | null;
  reviewed_at?: string | null;
};

export async function getPartiesByMOU(mouId: string | number) {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
      SELECT mp.mou_id, mp.party_id, mp.role,
             mp.verification_status, mp.verification_updated_at,
             mp.approval_role, mp.approval_status, mp.review_comments, mp.reviewed_at,
             p.name, p.address, p.type
      FROM mou_parties mp
      JOIN parties p ON mp.party_id = p.party_id
      WHERE mp.mou_id = $1
      ORDER BY p.name ASC
      `,
      [mouId],
    );
    return result.rows as MOUPartyDetail[];
  } finally {
    conn.release();
  }
}

export async function getPartiesByMOUWithVerification(mouId: string | number) {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `
          SELECT mp.mou_id, mp.party_id, COALESCE(mp.party_role, mp.role) AS role,
                 p.name, p.address, p.type,
                 mp.verification_status, mp.verification_updated_at,
                 mp.approval_role, mp.approval_status, mp.review_comments, mp.reviewed_at
          FROM mou_parties mp
          JOIN parties p ON mp.party_id = p.party_id
          WHERE mp.mou_id = $1
          ORDER BY p.name ASC
          `,
      [mouId],
    );
    return result
      .rows as (MOUPartyDetail & {
        verification_status?: string;
        verification_updated_at?: string;
      })[];
  } finally {
    conn.release();
  }
}

export async function setPartyVerificationStatus(
  mouId: string | number,
  partyId: number | string,
  status: string,
  provider?: string,
) {
  const conn = await getConnection();
  try {
    await conn.queryObject(
      `UPDATE mou_parties
       SET verification_status = $1,
           verification_provider = $2,
           verification_updated_at = CURRENT_TIMESTAMP
       WHERE mou_id = $3 AND party_id = $4`,
      [status, provider ?? null, mouId, partyId],
    );
    return true;
  } finally {
    conn.release();
  }
}

export async function setPartyApprovalStatus(
  mouId: string | number,
  partyId: number | string,
  approvalStatus: "Pending" | "Approved" | "Rejected" | "Not Required",
  reviewComments: string | null,
) {
  const conn = await getConnection();
  try {
    await conn.queryObject(
      `UPDATE mou_parties SET approval_status = $1, review_comments = $2, reviewed_at = CURRENT_TIMESTAMP WHERE mou_id = $3 AND party_id = $4`,
      [approvalStatus, reviewComments, mouId, partyId],
    );
    return true;
  } finally {
    conn.release();
  }
}

export async function addPartyToMOU(
  mouId: number | string,
  partyId: number | string,
  role: string,
  approvalRole: string = "Participant",
) {
  const conn = await getConnection();
  try {
    await conn.queryObject(
      `INSERT INTO mou_parties (mou_id, party_id, role, approval_role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (mou_id, party_id) DO UPDATE SET role = EXCLUDED.role, approval_role = EXCLUDED.approval_role`,
      [String(mouId), String(partyId), role, approvalRole],
    );
    return true;
  } finally {
    conn.release();
  }
}

export async function removePartyFromMOU(mouId: number | string, partyId: number | string) {
  const conn = await getConnection();
  try {
    await conn.queryObject(
      "DELETE FROM mou_parties WHERE mou_id = $1 AND party_id = $2",
      [String(mouId), String(partyId)],
    );
    return true;
  } finally {
    conn.release();
  }
}
