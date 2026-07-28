// db/models/contact.ts
import { getConnection } from "../connection.ts";

export type Contact = {
  contact_id: string;
  party_id: string;
  name: string;
  title: string | null;
  email: string | null;
  phone: string | null;
  is_primary: boolean;
};

export async function getContactsByParty(partyId: string): Promise<Contact[]> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<Contact>(
      `SELECT * FROM contacts WHERE party_id = $1 ORDER BY fullname`,
      [partyId],
    );
    return result.rows;
  } finally {
    conn.release();
  }
}

export async function getPrimaryContactByParty(
  partyId: string,
): Promise<Contact | null> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<Contact>(
      `SELECT * FROM contacts WHERE party_id = $1 ORDER BY is_primary DESC NULLS LAST LIMIT 1`,
      [partyId],
    );
    return result.rows[0] || null;
  } finally {
    conn.release();
  }
}

export async function getContactByEmail(
  email: string,
): Promise<Contact | null> {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject<Contact>(
      `SELECT * FROM contacts WHERE LOWER(email) = LOWER($1) LIMIT 1`,
      [email],
    );
    return result.rows[0] || null;
  } finally {
    conn.release();
  }
}

export async function createContact(contact: Omit<Contact, "contact_id">) {
  const conn = await getConnection();
  try {
    const result = await conn.queryObject(
      `INSERT INTO contacts (party_id, name, title, email, phone, is_primary) VALUES ($1, $2, $3, $4, $5, $6) RETURNING contact_id`,
      [
        contact.party_id,
        contact.name,
        contact.title,
        contact.email,
        contact.phone,
        contact.is_primary,
      ],
    );
    return (result.rows[0] as { contact_id: string }).contact_id;
  } finally {
    conn.release();
  }
}
