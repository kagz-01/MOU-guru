import { Handlers } from "$fresh/server.ts";
import AuthLayout from "../components/AuthLayout.tsx";
import {
  AUTH_COPY,
  type AuthLang,
  DEFAULT_AUTH_LANG,
  getAuthLangFromCookie,
  SUPPORTED_AUTH_LANGS,
} from "../utils/auth_locale.ts";
import {
  findValidToken,
  markTokenUsed,
} from "../../database/models/password_reset.ts";
import { updateUser } from "../../database/models/user.ts";
import { hashPassword } from "../../utils/auth.ts";

export const handler: Handlers = {
  async GET(req, ctx) {
    const url = new URL(req.url);
    const token = url.searchParams.get("token") || "";
    const headerLang = req.headers.get("x-user-lang") ||
      req.headers.get("x-tenant-lang") || req.headers.get("x-cookie-lang") ||
      req.headers.get("x-default-lang");
    const currentLang =
      headerLang && SUPPORTED_AUTH_LANGS.some((l) => l.code === headerLang)
        ? (headerLang as AuthLang)
        : getAuthLangFromCookie(req.headers.get("cookie"));

    return ctx.render({ token, currentLang });
  },

  async POST(req, ctx) {
    const form = await req.formData();
    const token = (form.get("token") || "").toString();
    const password = (form.get("password") || "").toString();

    if (!token || !password) {
      return new Response("Missing token or password", { status: 400 });
    }

    const record = await findValidToken(token);
    if (!record) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired token" }),
        { status: 400 },
      );
    }

    const password_hash = await hashPassword(password);
    await updateUser(record.user_id, { password_hash });
    await markTokenUsed(record.id);

    return new Response(null, {
      status: 303,
      headers: { Location: "/login?reset=1" },
    });
  },
};

export default function Reset({ data }: any) {
  const currentLang: AuthLang = data.currentLang ?? DEFAULT_AUTH_LANG;
  const copy = AUTH_COPY[currentLang];
  const token = data.token || "";

  return (
    <AuthLayout title={copy.backToLogin} subtitle={copy.forgotPassword}>
      <div class="glass-card p-8 md:p-10 shadow-2xl border border-primary/20 bg-background rounded-[2.5rem] relative">
        <form method="POST" class="space-y-4">
          <input type="hidden" name="token" value={token} />
          <div>
            <label class="text-xs font-bold uppercase text-muted-foreground">
              {copy.passwordLabel}
            </label>
            <input
              type="password"
              name="password"
              required
              class="block w-full px-4 py-3 bg-background border border-border rounded-xl"
            />
          </div>
          <button class="btn rounded-xl w-full py-3 bg-foreground text-background font-bold">
            Set new password
          </button>
        </form>
      </div>
    </AuthLayout>
  );
}
