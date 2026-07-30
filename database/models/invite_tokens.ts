import { execute, queryObject } from "../connection.ts";

export type InviteChannel =
  | "whatsapp"
  | "sms"
  | "email"
  | "in_app"
  | "copy_link";
export type DeliveryStatus = "sent" | "delivered" | "read" | "failed" | null;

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
  wa_message_id?: string | null; // Meta API message ID for webhook correlation
  delivery_status?: DeliveryStatus; // 'sent' | 'delivered' | 'read' | 'failed'
  message?: string | null;
  invited_user_id?: string | null;
  created_at: string;
  updated_at: string;
  expires_at: string | null;
};

const invites = new Map<string, MOUInvite>();

export async function createInviteRecord(
  invite: Omit<MOUInvite, "created_at" | "updated_at">,
) {
  const now = new Date().toISOString();
  const record: MOUInvite = { ...invite, created_at: now, updated_at: now };

  try {
    await execute(
      `INSERT INTO mou_invites (
        invite_id, mou_id, party_id, channel, recipient,
        link, token, status, delivery_id, wa_message_id,
        delivery_status, message, expires_at, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
      [
        record.invite_id,
        record.mou_id,
        record.party_id,
        record.channel,
        record.recipient,
        record.link,
        record.token,
        record.status,
        record.delivery_id ?? null,
        record.wa_message_id ?? null,
        record.delivery_status ?? null,
        record.message ?? null,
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

export async function getInviteByToken(
  token: string,
): Promise<MOUInvite | null> {
  try {
    const rows = await queryObject<MOUInvite>(
      `SELECT invite_id, mou_id, party_id, channel, recipient,
              link, token, status, delivery_id, wa_message_id,
              delivery_status, message, expires_at, created_at, updated_at
       FROM mou_invites WHERE token = $1`,
      [token],
    );
    if (rows.length > 0) return rows[0];
  } catch (_) {
    // fallback
  }
  return invites.get(token) ?? null;
}

export async function getInviteByWaMessageId(
  waMessageId: string,
): Promise<MOUInvite | null> {
  try {
    const rows = await queryObject<MOUInvite>(
      `SELECT * FROM mou_invites WHERE wa_message_id = $1 LIMIT 1`,
      [waMessageId],
    );
    if (rows.length > 0) return rows[0];
  } catch (_) {
    // fallback
  }
  for (const inv of invites.values()) {
    if (inv.wa_message_id === waMessageId) return inv;
  }
  return null;
}

export async function markInviteStatus(
  token: string,
  status: MOUInvite["status"],
  deliveryId?: string | null,
  waMessageId?: string | null,
) {
  const existing = await getInviteByToken(token);
  if (!existing) return null;
  const updated: MOUInvite = {
    ...existing,
    status,
    delivery_id: deliveryId ?? existing.delivery_id ?? null,
    wa_message_id: waMessageId ?? existing.wa_message_id ?? null,
    updated_at: new Date().toISOString(),
  };

  try {
    await execute(
      `UPDATE mou_invites
       SET status = $1, delivery_id = $2, wa_message_id = $3, updated_at = $4
       WHERE token = $5`,
      [
        updated.status,
        updated.delivery_id,
        updated.wa_message_id,
        updated.updated_at,
        token,
      ],
    );
  } catch (_) {
    // ignore
  }

  invites.set(token, updated);
  return updated;
}

export async function updateDeliveryStatus(
  waMessageId: string,
  deliveryStatus: DeliveryStatus,
) {
  try {
    await execute(
      `UPDATE mou_invites
       SET delivery_status = $1, updated_at = $2
       WHERE wa_message_id = $3`,
      [deliveryStatus, new Date().toISOString(), waMessageId],
    );
  } catch (_) {
    // ignore
  }
  // Also update in-memory map
  for (const [token, inv] of invites.entries()) {
    if (inv.wa_message_id === waMessageId) {
      invites.set(token, { ...inv, delivery_status: deliveryStatus });
      break;
    }
  }
}

export async function findInvitesByMou(mouId: string): Promise<MOUInvite[]> {
  try {
    const rows = await queryObject<MOUInvite>(
      `SELECT invite_id, mou_id, party_id, channel, recipient,
              link, token, status, delivery_id, wa_message_id,
              delivery_status, message, expires_at, created_at, updated_at
       FROM mou_invites WHERE mou_id = $1 ORDER BY created_at DESC`,
      [mouId],
    );
    return rows;
  } catch (_) {
    // fallback
  }
  return Array.from(invites.values()).filter((inv) => inv.mou_id === mouId);
}
