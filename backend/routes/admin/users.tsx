import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../components/AppLayout.tsx";
import { requirePermission } from "../../../utils/guards.ts";
import { getConnection } from "../../../database/connection.ts";
import { User } from "../../../database/models/user.ts";

interface AdminUsersData {
  users: User[];
  tenantName: string;
}

interface UserState {
  user: {
    role: string;
    tenant_id: string;
    name: string;
  };
}

export const handler: Handlers<AdminUsersData> = {
  async GET(_req, ctx) {
    const userState = (ctx.state as unknown as UserState).user;

    const forbidden = requirePermission(userState, "users:read");
    if (forbidden) return forbidden;

    const conn = await getConnection();
    try {
      const usersResult = await conn.queryObject<User>`
        SELECT * FROM app_users
        WHERE tenant_id = ${userState.tenant_id}
        ORDER BY created_at DESC
      `;

      const tenantResult = await conn.queryObject<{ name: string }>`
        SELECT name FROM tenants WHERE tenant_id = ${userState.tenant_id}
      `;

      return ctx.render({
        users: usersResult.rows,
        tenantName: tenantResult.rows[0]?.name || "Organization",
      });
    } finally {
      conn.release();
    }
  },
};

export default function AdminUsersPage(props: PageProps<AdminUsersData>) {
  const { users, tenantName } = props.data;
  const user = (props.state as { user?: { name: string; role: string } }).user;

  return (
    <AppLayout active="users" user={user}>
      <div class="p-8 max-w-6xl mx-auto space-y-8 animate-fade-in">
        <header>
          <h1 class="text-4xl font-serif font-black uppercase tracking-tighter">
            Manage Users
          </h1>
          <p class="text-muted-foreground font-mono mt-2">
            Overview of personnel in {tenantName}
          </p>
        </header>

        <div class="border border-border rounded-2xl overflow-hidden">
          <div class="px-6 py-4 border-b border-border bg-background/70">
            <h2 class="text-lg font-bold uppercase tracking-widest">
              Active Personnel
            </h2>
          </div>

          <div class="divide-y divide-border">
            {users.map((u) => (
              <div class="px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <div>
                  <h3 class="font-bold">{u.full_name}</h3>
                  <p class="text-sm text-muted-foreground">{u.email}</p>
                </div>
                <div class="flex items-center gap-3">
                  <span class="px-2 py-1 bg-primary/10 text-primary text-xs font-mono uppercase">
                    {u.role}
                  </span>
                  <span class="text-sm text-muted-foreground">
                    {u.is_active ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>
            ))}
            {users.length === 0 && (
              <div class="px-6 py-8 text-sm text-muted-foreground">
                No users found for this tenant yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
