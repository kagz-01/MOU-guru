import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../islands/AppLayout.tsx";
import { getUserById, updateUser } from "../../../database/models/user.ts";
import { SUPPORTED_AUTH_LANGS } from "../../utils/auth_locale.ts";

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
      <div class="p-8 max-w-4xl mx-auto">
        <h1 class="text-2xl font-bold mb-4">Personal Settings</h1>
        <form method="POST" class="space-y-6">
          <div>
            <label class="block text-xs font-bold mb-2">
              Preferred Language
            </label>
            <select
              name="preferred_language"
              defaultValue={userRecord?.preferred_language || ""}
              class="w-full p-3 border rounded-xl"
            >
              <option value="">Use Tenant Default</option>
              {SUPPORTED_AUTH_LANGS.map((l) => (
                <option value={l.code}>{l.label}</option>
              ))}
            </select>
          </div>

          <div>
            <button
              type="submit"
              class="btn bg-primary text-primary-foreground px-4 py-2 rounded-xl"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
