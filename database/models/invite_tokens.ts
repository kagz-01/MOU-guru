import { execute, queryObject } from "../connection.ts";

export type InviteChannel = "whatsapp" | "sms" | "email" | "in_app";

export type MOUInvite = {
  invite_id: string;
  mou_id: string;
  party_id: number;
  channel: InviteChannel;
  recipient: string;
  link: string;
  token: string;
  status: "pending" | "sent" | "failed" | "accepted";
  delivery_id?: string | null;
  message?: string | null;
  invited_user_id?: string | null; // populated for in_app invites
  created_at: string;
  updated_at: string;
  expires_at: string | null;
};

const invites = new Map<string, MOUInvite>();

export async function createInviteRecord(
  invite: Omit<MOUInvite, "created_at" | "updated_at">,
) {
  const now = new Date().toISOString();
  const record: MOUInvite = {
    ...invite,
    created_at: now,
    updated_at: now,
  };

  try {
    await execute(
      `INSERT INTO mou_invites (
        invite_id, mou_id, party_id, channel, recipient,
        link, token, status, delivery_id, message, expires_at,
        created_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        record.invite_id,
        record.mou_id,
        record.party_id,
        record.channel,
        record.recipient,
        record.link,
        record.token,
        record.status,
        record.delivery_id,
        record.message,
        record.expires_at,
        record.created_at,
        record.updated_at,
      ],
    );
  } catch (_) {
    // DB may not be available in mock mode; fall back to memory
  }

  invites.set(record.token, record);
  return record;
}

export async function getInviteByToken(token: string) {
  try {
    const rows = await queryObject<MOUInvite>(
      `SELECT invite_id, mou_id, party_id, channel, recipient,
              link, token, status, delivery_id, message, expires_at,
              created_at, updated_at
       FROM mou_invites
       WHERE token = $1`,
      [token],
    );
    if (rows.length > 0) return rows[0];
  } catch (_) {
    // fallback
  }
  return invites.get(token) ?? null;
}

export async function markInviteStatus(
  token: string,
  status: MOUInvite["status"],
  deliveryId?: string | null,
) {
  const existing = await getInviteByToken(token);
  if (!existing) return null;
  const updated: MOUInvite = {
    ...existing,
    status,
    delivery_id: deliveryId ?? existing.delivery_id ?? null,
    updated_at: new Date().toISOString(),
  };

  try {
    await execute(
      `UPDATE mou_invites
       SET status = $1, delivery_id = $2, updated_at = $3
       WHERE token = $4`,
      [updated.status, updated.delivery_id, updated.updated_at, token],
    );
  } catch (_) {
    // ignore DB fallback
  }

  invites.set(token, updated);
  return updated;
}

export async function findInvitesByMou(mouId: string) {
  try {
    const rows = await queryObject<MOUInvite>(
      `SELECT invite_id, mou_id, party_id, channel, recipient,
              link, token, status, delivery_id, message, expires_at,
              created_at, updated_at
       FROM mou_invites
       WHERE mou_id = $1`,
      [mouId],
    );
    return rows;
  } catch (_) {
    // fallback
  }
  return Array.from(invites.values()).filter((invite) =>
    invite.mou_id === mouId
  );
}
