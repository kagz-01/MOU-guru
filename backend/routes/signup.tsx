import { Handlers, PageProps } from "$fresh/server.ts";

export const handler: Handlers = {
  GET(req, ctx) {
    const url = new URL(req.url);
    const redirect = url.searchParams.get("redirect") || "";
    return ctx.render({ redirect });
  },
};

import ScrollReveal from "../islands/ScrollReveal.tsx";

export default function Signup({ data }: PageProps<{ redirect?: string }>) {
  const { redirect } = data || {};

  return (
    <div class="min-h-screen bg-background text-foreground flex font-sans selection:bg-primary selection:text-primary-foreground relative overflow-hidden">
      {/* Background glow */}
      <div class="absolute top-0 left-0 w-[600px] h-[600px] bg-primary/10 rounded-full blur-[150px] pointer-events-none -translate-x-1/3 -translate-y-1/3" />
      <div class="absolute bottom-0 right-0 w-[600px] h-[600px] bg-primary/10 rounded-full blur-[150px] pointer-events-none translate-x-1/3 translate-y-1/3" />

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
                href={redirect
                  ? `/login?redirect=${encodeURIComponent(redirect)}`
                  : "/login"}
                class="text-xs font-bold uppercase tracking-widest text-primary hover:text-primary/80 transition-colors"
              >
                &larr; Return to Login
              </a>
            </div>
          </div>

          <div class="w-full max-w-md mx-auto my-auto pb-12">
            <ScrollReveal animation="slide-up">
              <div class="glass-card p-10 shadow-2xl border border-primary/20 bg-primary/5 rounded-[2.5rem]">
                <div class="inline-flex items-center gap-3 border border-primary/30 bg-primary/10 px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-[0.25em] text-primary mb-8">
                  New Account
                </div>

                <div class="space-y-6 mb-10">
                  <h1 class="text-4xl md:text-5xl font-serif font-black tracking-tight leading-none text-foreground">
                    Create Your<br />Account
                  </h1>
                  <p class="text-sm font-bold text-muted-foreground uppercase tracking-widest leading-relaxed">
                    Set up your organization's secure workspace for managing
                    agreements and tracking obligations.
                  </p>
                </div>

                <form
                  method="POST"
                  action="/api/auth/signup"
                  class="space-y-6"
                >
                  {redirect && (
                    <input type="hidden" name="redirect" value={redirect} />
                  )}
                  <div class="space-y-2">
                    <label
                      for="org_name"
                      class="block text-xs font-bold uppercase tracking-widest text-muted-foreground"
                    >
                      Organization Name
                    </label>
                    <input
                      type="text"
                      id="org_name"
                      name="org_name"
                      required
                      class="block w-full px-4 py-4 bg-background/50 border border-border rounded-xl text-foreground font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all shadow-inner"
                      placeholder="Ministry of Education"
                    />
                  </div>

                  <div class="space-y-2">
                    <label
                      for="organization_type"
                      class="block text-xs font-bold uppercase tracking-widest text-muted-foreground"
                    >
                      Organization Type
                    </label>
                    <div class="relative">
                      <select
                        id="organization_type"
                        name="organization_type"
                        required
                        class="block w-full px-4 py-4 bg-background/50 border border-border rounded-xl text-foreground font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all shadow-inner appearance-none"
                      >
                        <option value="" disabled selected>
                          Select Organization Type
                        </option>
                        <option value="government">
                          Government / Public Sector
                        </option>
                        <option value="university">
                          University / Academic
                        </option>
                        <option value="corporate">
                          Corporate / Enterprise
                        </option>
                        <option value="ngo">NGO / Non-Profit</option>
                      </select>
                      <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-muted-foreground">
                        <svg
                          class="h-4 w-4"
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
                  </div>

                  <div class="space-y-2">
                    <label
                      for="name"
                      class="block text-xs font-bold uppercase tracking-widest text-muted-foreground"
                    >
                      Your Full Name
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      required
                      class="block w-full px-4 py-4 bg-background/50 border border-border rounded-xl text-foreground font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all shadow-inner"
                      placeholder="Jane Doe"
                    />
                  </div>

                  <div class="space-y-2">
                    <label
                      for="email"
                      class="block text-xs font-bold uppercase tracking-widest text-muted-foreground"
                    >
                      Work Email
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
                    Initialize Workspace
                  </button>
                </form>
              </div>
            </ScrollReveal>
          </div>
        </div>

        {/* Right Decorative Area */}
        <div class="hidden lg:flex flex-1 items-center justify-center p-12 relative border-l border-border/5 bg-gradient-to-bl from-primary/5 to-transparent">
          <div class="absolute inset-0 bg-[url('/noise.png')] opacity-20 mix-blend-overlay pointer-events-none" />

          <ScrollReveal
            animation="scale-up"
            class="w-full max-w-lg aspect-square relative flex items-center justify-center"
          >
            <div class="absolute inset-0 border border-primary/20 rounded-full animate-[spin_40s_linear_infinite]" />
            <div class="absolute inset-8 border border-primary/20 rounded-full animate-[spin_25s_linear_infinite_reverse]" />
            <div class="absolute inset-16 bg-primary/5 backdrop-blur-3xl rounded-full border border-primary/30 shadow-[0_0_80px_hsl(var(--primary)/0.2)] animate-pulse flex items-center justify-center">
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
                      d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                    />
                  </svg>
                </div>
                <div class="text-xs font-bold uppercase tracking-[0.25em] text-primary">
                  New Node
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
