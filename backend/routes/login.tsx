// routes/login.tsx
import { Handlers, PageProps } from "$fresh/server.ts";
import { authenticateUser, createJWT } from "../../utils/auth.ts";

type LoginData = {
  error?: string;
  redirect?: string;
};

export const handler: Handlers<LoginData> = {
  GET(req, ctx) {
    const url = new URL(req.url);
    const redirect = url.searchParams.get("redirect") || "";
    return ctx.render({ redirect });
  },

  async POST(req, ctx) {
    const form = await req.formData();
    const email = form.get("email")?.toString() || "";
    const password = form.get("password")?.toString() || "";

    const user = await authenticateUser(email, password);

    if (!user) {
      const redirect = form.get("redirect")?.toString() || "";
      return ctx.render({ error: "Invalid email or password", redirect });
    }

    // Create a JWT token
    const token = await createJWT(user);

    // Redirect to ?redirect param if present (e.g. from an invite link), else dashboard
    const redirectTo = form.get("redirect")?.toString() || "/dashboard";
    const safeRedirect = redirectTo.startsWith("/") ? redirectTo : "/dashboard";

    const headers = new Headers();
    headers.set("Location", safeRedirect);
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

import ScrollReveal from "../islands/ScrollReveal.tsx";

export default function Login({ data }: PageProps<LoginData>) {
  const { error, redirect } = data;

  return (
    <div class="min-h-screen bg-background text-foreground flex font-sans selection:bg-primary selection:text-primary-foreground relative overflow-hidden">
      {/* Background glow */}
      <div class="absolute top-0 right-0 w-[600px] h-[600px] bg-primary/10 rounded-full blur-[150px] pointer-events-none translate-x-1/3 -translate-y-1/3" />
      <div class="absolute bottom-0 left-0 w-[600px] h-[600px] bg-accent/10 rounded-full blur-[150px] pointer-events-none -translate-x-1/3 translate-y-1/3" />

      <div class="w-full flex">
        {/* Left Form Area */}
        <div class="flex-1 flex flex-col px-8 md:px-24 py-12 relative z-10">
          <div class="flex justify-between items-center mb-16">
            <a
              href="/"
              class="flex items-center gap-3 hover:opacity-80 transition-opacity"
            >
              <img
                src="/logo.png"
                alt="MOU-Guru"
                class="h-10 w-10 object-contain"
              />
              <span class="text-lg font-serif font-black tracking-tighter">
                MOU Guru
              </span>
            </a>
            <div class="flex items-center gap-6">
              <a
                href="/"
                class="text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors"
              >
                Exit
              </a>
              <a
                href="/signup"
                class="text-xs font-bold uppercase tracking-widest text-primary hover:text-primary/80 transition-colors"
              >
                Create Account &rarr;
              </a>
            </div>
          </div>

          <div class="w-full max-w-md mx-auto my-auto">
            <ScrollReveal animation="slide-up">
              <div class="glass-card p-10 shadow-2xl border border-primary/20 bg-primary/5 rounded-[2.5rem]">
                <div class="inline-flex items-center gap-3 border border-primary/30 bg-primary/10 px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-[0.25em] text-primary mb-8">
                  Welcome Back
                </div>

                <div class="space-y-6 mb-10">
                  <h1 class="text-4xl md:text-5xl font-serif font-black tracking-tight leading-none text-foreground">
                    Sign In
                  </h1>
                  <p class="text-sm font-bold text-muted-foreground uppercase tracking-widest">
                    Access your protocol intelligence dashboard.
                  </p>
                </div>

                {error && (
                  <div class="bg-red-500/10 border border-red-500/30 text-red-500 px-6 py-4 rounded-xl font-bold text-sm mb-8">
                    {error}
                  </div>
                )}

                <form method="POST" class="space-y-6">
                  {redirect && (
                    <input type="hidden" name="redirect" value={redirect} />
                  )}
                  <div class="space-y-2">
                    <label
                      for="email"
                      class="block text-xs font-bold uppercase tracking-widest text-muted-foreground"
                    >
                      Email Address
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      required
                      class="block w-full px-4 py-4 bg-background/50 border border-border rounded-xl text-foreground font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all shadow-inner"
                      placeholder="protocol@institution.edu"
                    />
                  </div>

                  <div class="space-y-2">
                    <label
                      for="password"
                      class="block text-xs font-bold uppercase tracking-widest text-muted-foreground"
                    >
                      Password
                    </label>
                    <input
                      type="password"
                      id="password"
                      name="password"
                      required
                      class="block w-full px-4 py-4 bg-background/50 border border-border rounded-xl text-foreground font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all shadow-inner"
                      placeholder="••••••••••••"
                    />
                  </div>

                  <button
                    type="submit"
                    class="btn rounded-full w-full py-4 mt-4 shadow-lg shadow-primary/20"
                  >
                    Authenticate
                  </button>
                </form>
              </div>
            </ScrollReveal>
          </div>
        </div>

        {/* Right Decorative Area */}
        <div class="hidden lg:flex flex-1 items-center justify-center p-12 relative border-l border-border/5 bg-gradient-to-br from-primary/5 to-transparent">
          <div class="absolute inset-0 bg-[url('/noise.png')] opacity-20 mix-blend-overlay pointer-events-none" />

          <ScrollReveal
            animation="scale-up"
            class="w-full max-w-lg aspect-square relative flex items-center justify-center"
          >
            <div class="absolute inset-0 border border-primary/20 rounded-full animate-[spin_30s_linear_infinite]" />
            <div class="absolute inset-8 border border-accent/20 rounded-full animate-[spin_20s_linear_infinite_reverse]" />
            <div class="absolute inset-16 bg-primary/5 backdrop-blur-3xl rounded-full border border-primary/30 shadow-[0_0_80px_var(--primary)] animate-pulse flex items-center justify-center">
              <div class="text-center space-y-4">
                <div class="w-16 h-16 mx-auto rounded-2xl bg-primary/20 flex items-center justify-center">
                  <svg
                    class="w-8 h-8 text-primary"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                </div>
                <div class="text-xs font-bold uppercase tracking-[0.25em] text-primary">
                  Secure Portal
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </div>
  );
}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
