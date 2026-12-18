import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../islands/AppLayout.tsx";
import { getUserById, updateUser } from "../../../database/models/user.ts";
import { SUPPORTED_AUTH_LANGS } from "../../utils/auth_locale.ts";
import PasskeyManager from "../../islands/PasskeyManager.tsx";

interface UserSettingsData {
  userRecord: Awaited<ReturnType<typeof getUserById>> | null;
  error?: string;
  success?: boolean;
}

export const handler: Handlers<UserSettingsData> = {
  async GET(_req, ctx) {
    const userState = ctx.state.user as { id: string; tenant_id: string };
    const userRecord = await getUserById(userState.id, userState.tenant_id);
    return ctx.render({ userRecord });
  },

  async POST(req, ctx) {
    const userState = ctx.state.user as { id: string; tenant_id: string };
    const form = await req.formData();
    try {
      const preferred_language = form.get("preferred_language")?.toString() ||
        undefined;
      if (preferred_language) {
        await updateUser(userState.id, { preferred_language });
      } else {
        // clear preference
        await updateUser(userState.id, {
          preferred_language: null as unknown as undefined,
        });
      }
      // set cookie so next SSR reflects change for unauthenticated flows
      const headers = new Headers();
      headers.set("Location", "/settings/user");
      headers.set(
        "Set-Cookie",
        `lang=${preferred_language || ""}; Path=/; Max-Age=31536000`,
      );
      return new Response("", { status: 303, headers });
    } catch (err) {
      return ctx.render({
        userRecord: null,
        error: err instanceof Error ? err.message : "Failed",
      });
    }
  },
};

export default function UserSettings(
  { data, state }: PageProps<UserSettingsData>,
) {
  const userRecord = data.userRecord;
  const rawUser = state.user as { name?: string; role?: string } | undefined;
  const user = rawUser
    ? { name: rawUser.name || "", role: rawUser.role || "" }
    : undefined;

  return (
    <AppLayout active="settings-user" user={user}>
      <div class="bg-background text-foreground p-4 md:p-8 relative">
        <div class="relative z-10 max-w-4xl mx-auto space-y-10 pb-20">
          <header class="border-b border-border/30 pb-8">
            <p class="text-sm uppercase tracking-[0.35em] text-primary font-bold mb-3">
              My Settings
            </p>
            <h1 class="text-3xl sm:text-4xl font-serif font-black tracking-tight text-foreground">
              My Profile
            </h1>
            <p class="text-muted-foreground text-base mt-3 leading-relaxed">
              Manage your personal details and workspace preferences.
            </p>
          </header>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div class="md:col-span-1">
              <h2 class="text-lg font-serif font-bold text-foreground mb-2">
                Profile Information
              </h2>
              <p class="text-sm text-muted-foreground">
                Your personal identity within the workspace. Some fields are
                managed by administrators.
              </p>
            </div>

            <div class="md:col-span-2 space-y-6 glass-card p-6 md:p-8">
              <div class="flex items-center gap-6 mb-8">
                <div class="w-20 h-20 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary text-3xl font-serif font-black uppercase shadow-inner">
                  {userRecord?.full_name ? userRecord.full_name.charAt(0) : "U"}
                </div>
                <div>
                  <h3 class="text-xl font-bold text-foreground">
                    {userRecord?.full_name || "User"}
                  </h3>
                  <p class="text-muted-foreground text-sm font-mono mt-1">
                    {userRecord?.email || "—"}
                  </p>
                  <div class="mt-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-primary/20 bg-primary/10 text-primary">
                    {userRecord?.role || "Member"}
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-1 gap-6">
                <div>
                  <label class="block text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">
                    Full Name
                  </label>
                  <input
                    type="text"
                    disabled
                    value={userRecord?.full_name || ""}
                    class="w-full bg-white/[0.02] border border-border/40 rounded-xl px-4 py-3 text-sm text-foreground/50 font-medium cursor-not-allowed"
                  />
                  <p class="text-[10px] text-muted-foreground mt-2">
                    To change your name, contact your workspace administrator.
                  </p>
                </div>

                <div>
                  <label class="block text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    disabled
                    value={userRecord?.email || ""}
                    class="w-full bg-white/[0.02] border border-border/40 rounded-xl px-4 py-3 text-sm text-foreground/50 font-medium cursor-not-allowed"
                  />
                </div>
              </div>
            </div>
          </div>

          <div class="border-t border-border/30 pt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div class="md:col-span-1">
              <h2 class="text-lg font-serif font-bold text-foreground mb-2">
                Preferences
              </h2>
              <p class="text-sm text-muted-foreground">
                Customize your localized experience and default settings.
              </p>
            </div>

            <div class="md:col-span-2">
              <form method="POST" class="glass-card p-6 md:p-8 space-y-6">
                <div>
                  <label class="block text-xs font-bold uppercase tracking-widest text-foreground mb-3">
                    Preferred Language
                  </label>
                  <div class="relative">
                    <select
                      name="preferred_language"
                      defaultValue={userRecord?.preferred_language || ""}
                      class="w-full appearance-none bg-background/50 border border-border/40 rounded-xl px-4 py-3.5 text-sm font-medium focus:ring-2 focus:ring-primary focus:border-primary transition-all pr-10"
                    >
                      <option value="">Use Tenant Default (English)</option>
                      {SUPPORTED_AUTH_LANGS.map((l) => (
                        <option value={l.code}>{l.label}</option>
                      ))}
                    </select>
                    <div class="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none text-muted-foreground">
                      <svg
                        class="w-4 h-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </div>
                  </div>
                  <p class="text-xs text-muted-foreground mt-2">
                    This determines the language used for UI elements, AI
                    synthesis, and system notifications.
                  </p>
                </div>

                <div class="sticky bottom-0 z-20 -mx-6 px-6 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex justify-end border-t border-border/20 bg-background/95 backdrop-blur-xl md:static md:mx-0 md:px-0 md:py-0 md:pb-0 md:border-0 md:bg-transparent md:backdrop-blur-none">
                  <button
                    type="submit"
                    class="btn-primary w-full md:w-auto rounded-xl md:rounded-full px-8 py-3 text-xs font-bold uppercase tracking-widest shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all"
                  >
                    Save Preferences
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div class="border-t border-border/30 pt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div class="md:col-span-1">
              <h2 class="text-lg font-serif font-bold text-foreground mb-2">
                Passkeys
              </h2>
              <p class="text-sm text-muted-foreground">
                Sign in with biometrics, security keys, or device PIN — no
                password needed.
              </p>
            </div>

            <div class="md:col-span-2 glass-card p-6 md:p-8">
              <PasskeyManager />
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
