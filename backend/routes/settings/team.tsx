import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../components/AppLayout.tsx";
import { requirePermission } from "../../../utils/guards.ts";
import { getConnection } from "../../../database/connection.ts";
import { User } from "../../../database/models/user.ts";
import InviteForm from "../../islands/InviteForm.tsx";

interface TeamData {
  users: User[];
  tenantName: string;
}

interface UserState {
  user: {
    role: string;
    tenant_id: string;
  };
}

export const handler: Handlers<TeamData> = {
  async GET(_req, ctx) {
    const userState = (ctx.state as unknown as UserState).user;

    // Only admins can access team settings
    const forbidden = requirePermission(userState, "users:invite");
    if (forbidden) return forbidden;

    const conn = await getConnection();
    try {
      // Get all users in this tenant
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

export default function TeamSettings(props: PageProps<TeamData>) {
  const { users, tenantName } = props.data;
  const user = (props.state as { user?: { name: string; role: string } }).user;

  return (
    <AppLayout active="team" user={user}>
      <div class="p-8 max-w-6xl mx-auto space-y-12 animate-fade-in">
        <header>
          <h1 class="text-4xl font-serif font-black uppercase tracking-tighter">
            Team & Access
          </h1>
          <p class="text-muted-foreground font-mono mt-2">
            Manage personnel for {tenantName}
          </p>
        </header>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main User List */}
          <div class="lg:col-span-2 space-y-6">
            <h2 class="text-xl font-bold uppercase tracking-widest border-b border-border pb-2">
              Active Personnel
            </h2>
            <div class="space-y-4">
              {users.map((u) => (
                <div class="p-4 border border-border bg-foreground/20 flex items-center justify-between">
                  <div>
                    <h3 class="font-bold">{u.full_name}</h3>
                    <p class="text-sm text-muted-foreground">{u.email}</p>
                  </div>
                  <div class="flex items-center space-x-4">
                    <span class="px-2 py-1 bg-primary/10 text-primary text-xs font-mono uppercase">
                      {u.role}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Invite Form */}
          <div>
            <div class="border border-border p-6 sticky top-8 bg-background/50 backdrop-blur-sm">
              <h2 class="text-xl font-bold uppercase tracking-widest mb-6">
                Provision Access
              </h2>
              <InviteForm />
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
