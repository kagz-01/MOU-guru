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
  const { users, tenantName: _tenantName, currentUserId, isAdmin } = props.data;
  const user = (props.state as { user?: { name: string; role: string } }).user;

  return (
    <AppLayout active="settings-team" user={user}>
      <div class="bg-background text-foreground p-4 md:p-8 relative">
        <div class="relative z-10 max-w-6xl mx-auto space-y-10 pb-20">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Main User List (30%) */}
            <div class="lg:col-span-4 space-y-6">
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

            {/* Right Column: Invite Form & Future Functionalities (70%) */}
            <div class="lg:col-span-8 space-y-8 sticky top-24">
              {/* Invite Form */}
              <div class="p-8 rounded-[2rem] glass-card border border-border/40 shadow-2xl relative overflow-hidden bg-background/50 backdrop-blur-xl">
                <h2 class="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground pb-4 border-b border-border/20 mb-6">
                  Provision Access
                </h2>
                <InviteForm />
              </div>

              {/* Placeholder for future functionality (e.g., Security, SSO, Roles) */}
              <div class="p-8 rounded-[2rem] border border-border/20 border-dashed bg-background/20 flex flex-col items-center justify-center text-center space-y-4">
                <div class="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-2">
                  <svg
                    class="w-6 h-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                </div>
                <h3 class="text-foreground font-bold font-serif text-lg tracking-tight">
                  Security & SSO
                </h3>
                <p class="text-sm text-muted-foreground max-w-[250px]">
                  Configure SAML/SSO and advanced security policies for your
                  team.
                </p>
                <button
                  type="button"
                  class="px-4 py-2 mt-2 text-xs font-bold uppercase tracking-widest text-primary bg-primary/10 rounded-lg hover:bg-primary/20 transition-colors"
                >
                  Coming Soon
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
