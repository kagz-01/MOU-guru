// backend/routes/api/users/search.ts
// Secure user search endpoint for in-app party invitation
import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../utils/auth.ts";
import { getConnection } from "../../../../database/connection.ts";

type UserSearchResult = {
  user_id: string;
  full_name: string;
  email: string;
  initials: string;
};

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

export const handler: Handlers = {
  async GET(req, _ctx) {
    // Auth check
    const cookies = req.headers.get("cookie") || "";
    const token = cookies.match(/auth_token=([^;]+)/)?.[1] ?? null;
    if (!token) {
      return new Response(JSON.stringify({ message: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    let _currentUser: { user_id: string; tenant_id?: string } | null = null;
    try {
      _currentUser = await verifyJWT(token) as {
        user_id: string;
        tenant_id?: string;
      };
    } catch (_) {
      return new Response(JSON.stringify({ message: "Invalid session" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const url = new URL(req.url);
    const q = url.searchParams.get("q")?.trim() ?? "";
    if (q.length < 2) {
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    try {
      const conn = await getConnection();
      try {
        const result = await conn.queryObject<{
          user_id: string;
          full_name: string;
          email: string;
        }>(
          `SELECT user_id, full_name, email
           FROM app_users
           WHERE is_active = true
             AND (LOWER(email) LIKE $1 OR LOWER(full_name) LIKE $1)
           ORDER BY full_name
           LIMIT 10`,
          [`%${q.toLowerCase()}%`],
        );

        const results: UserSearchResult[] = result.rows.map((u) => ({
          user_id: u.user_id,
          full_name: u.full_name,
          email: u.email,
          initials: getInitials(u.full_name),
        }));

        return new Response(JSON.stringify(results), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      } finally {
        conn.release();
      }
    } catch (_) {
      // Return empty list on DB error — don't expose internals
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
  },
};
