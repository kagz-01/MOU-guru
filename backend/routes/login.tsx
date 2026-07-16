// routes/login.tsx
import { Handlers, PageProps } from "$fresh/server.ts";
import { authenticateUser, createJWT } from "../../utils/auth.ts";

type LoginData = {
  error?: string;
};

export const handler: Handlers<LoginData> = {
  GET(_, ctx) {
    return ctx.render({});
  },

  async POST(req, ctx) {
    const form = await req.formData();
    const email = form.get("email")?.toString() || "";
    const password = form.get("password")?.toString() || "";

    const user = await authenticateUser(email, password);

    if (!user) {
      return ctx.render({ error: "Invalid email or password" });
    }

    // Create a JWT token
    const token = await createJWT(user);

    // Set the token as a cookie
    const headers = new Headers();
    headers.set("Location", "/dashboard");
    headers.set(
      "Set-Cookie",
      `auth_token=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400`,
    );

    return new Response("", {
      status: 303,
      headers,
    });
  },
};

export default function Login({ data }: PageProps<LoginData>) {
  const { error } = data;

  return (
    <div class="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(15,23,42,0.05),_transparent_40%)] bg-background text-foreground flex font-sans selection:bg-primary selection:text-primary-foreground">
      <div class="flex-1 flex flex-col justify-center px-8 md:px-24 py-12 relative animate-fade-in">
        <div class="absolute top-8 left-8 right-8 flex justify-between items-center border-b-4 border-foreground pb-4">
          <a
            href="/"
            class="text-2xl font-serif font-black tracking-tighter hover:text-primary transition-colors"
          >
            M//G
          </a>
          <a
            href="/signup"
            class="text-xs font-bold uppercase tracking-widest hover:text-primary transition-colors"
          >
            Create Account →
          </a>
        </div>

        <div class="w-full max-w-xl mx-auto mt-16">
          <div class="border-4 border-foreground bg-background/95 backdrop-blur p-8 md:p-10 shadow-[10px_10px_0px_0px_rgba(15,23,42,0.12)]">
            <div class="inline-flex items-center gap-3 border-2 border-primary px-4 py-2 text-[10px] font-black uppercase tracking-[0.35em] text-primary">
              <span class="h-2 w-2 rounded-full bg-primary" />
              Secure Command Access
            </div>

            <div class="mt-8 space-y-8">
              <div>
                <h1 class="text-5xl md:text-6xl font-serif font-black tracking-tighter uppercase leading-none">
                  Command<br />Authentication
                </h1>
                <p class="mt-6 text-xl font-bold text-muted-foreground uppercase tracking-widest">
                  Access the Protocol Registry.
                </p>
              </div>

              {error && (
                <div class="bg-red-500/10 border-4 border-red-500 text-red-500 px-6 py-4 font-bold uppercase tracking-widest text-sm">
                  [SYSTEM ERROR] {error}
                </div>
              )}

              <div class="rounded-[1.5rem] border-2 border-border bg-foreground/5 p-4 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
                Your session unlocks AI review, signatory workflows, and live
                operational controls.
              </div>

              <form method="POST" class="space-y-8">
                <div class="space-y-2 group">
                  <label
                    for="email"
                    class="block text-xs font-black uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors"
                  >
                    Operator Email
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    required
                    class="block w-full px-4 py-4 bg-transparent border-4 border-border text-foreground font-bold focus:outline-none focus:border-primary focus:shadow-[8px_8px_0px_0px_var(--tw-shadow-color)] focus:shadow-primary/20 transition-all duration-300"
                    placeholder="protocol@institution.edu"
                  />
                </div>

                <div class="space-y-2 group">
                  <label
                    for="password"
                    class="block text-xs font-black uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors"
                  >
                    Access Cipher
                  </label>
                  <input
                    type="password"
                    id="password"
                    name="password"
                    required
                    class="block w-full px-4 py-4 bg-transparent border-4 border-border text-foreground font-bold focus:outline-none focus:border-primary focus:shadow-[8px_8px_0px_0px_var(--tw-shadow-color)] focus:shadow-primary/20 transition-all duration-300"
                    placeholder="••••••••••••"
                  />
                </div>

                <button
                  type="submit"
                  class="w-full bg-foreground text-background border-4 border-foreground hover:bg-transparent hover:text-foreground font-black uppercase tracking-widest text-xl px-8 py-6 transition-all duration-300 active:scale-95 shadow-[8px_8px_0px_0px_var(--tw-shadow-color)] shadow-foreground/20"
                >
                  Initialize Session
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      <div class="hidden lg:flex w-32 bg-primary border-l-8 border-foreground items-center justify-center relative overflow-hidden">
        <div class="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-background/20 to-transparent opacity-50" />
        <span class="text-primary-foreground font-serif font-black text-8xl tracking-tighter rotate-90 whitespace-nowrap opacity-20 pointer-events-none">
          MOU GURU
        </span>
      </div>
    </div>
  );
}
