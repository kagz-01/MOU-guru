import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../islands/AppLayout.tsx";
import { requirePermission } from "../../../utils/guards.ts";
import { getConnection } from "../../../database/connection.ts";
import { User } from "../../../database/models/user.ts";
import InviteForm from "../../islands/InviteForm.tsx";
import TeamManager from "../../islands/TeamManager.tsx";

interface TeamData {
  users: User[];
  tenantName: string;
  currentUserId: string;
  isAdmin: boolean;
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
        currentUserId: (userState as unknown as { id: string }).id || "",
        isAdmin: ["admin", "superadmin"].includes(userState.role),
      });
    } finally {
      conn.release();
    }
  },
};

export default function TeamSettings(props: PageProps<TeamData>) {
  const { users, tenantName, currentUserId, isAdmin } = props.data;
  const user = (props.state as { user?: { name: string; role: string } }).user;

  return (
    <AppLayout active="settings-team" user={user}>
      <div class="p-8 max-w-6xl mx-auto space-y-12 animate-fade-in">
        <header>
          <h1 class="text-4xl md:text-5xl font-serif font-black tracking-tight mb-3">
            Team & Access
          </h1>
          <p class="text-muted-foreground font-mono mt-2">
            Manage personnel for {tenantName}
          </p>
        </header>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main User List */}
          <div class="lg:col-span-2 space-y-6">
            <h2 class="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground pb-4 border-b border-border/20">
              Active Personnel
            </h2>
            <TeamManager
              members={users.map((u) => ({
                user_id: String(u.user_id),
                full_name: u.full_name,
                email: u.email,
                role: u.role,
                is_active: u.is_active,
                created_at: String(u.created_at),
              }))}
              currentUserId={currentUserId}
              isAdmin={isAdmin}
              onMemberUpdated={() => globalThis.location.reload()}
            />
          </div>

          {/* Invite Form */}
          <div>
            <div class="p-8 rounded-[2rem] glass-card border border-border/40 shadow-2xl relative overflow-hidden bg-background/50 backdrop-blur-xl sticky top-8">
              <h2 class="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground pb-4 border-b border-border/20 mb-6">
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
