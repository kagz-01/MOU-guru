// routes/signup.tsx
import { Handlers, PageProps } from "$fresh/server.ts";
import AuthLottie from "../islands/AuthLottie.tsx";

export const handler: Handlers = {
  GET(_, ctx) {
    return ctx.render();
  },
};

export default function Signup(_props: PageProps) {
  return (
    <div class="min-h-screen bg-[radial-gradient(circle_at_top_right,_rgba(15,23,42,0.05),_transparent_40%)] bg-background text-foreground flex font-sans selection:bg-primary selection:text-primary-foreground">
      <div class="flex-1 flex flex-col justify-center px-8 md:px-24 py-12 relative animate-fade-in">
        <div class="absolute top-8 left-8 right-8 flex justify-between items-center border-b-4 border-foreground pb-4">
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
          <div class="flex items-center gap-4">
            <a
              href="/"
              class="text-xs font-bold uppercase tracking-widest hover:text-primary transition-colors"
            >
              Exit
            </a>
            <a
              href="/login"
              class="text-xs font-bold uppercase tracking-widest hover:text-primary transition-colors"
            >
              ← Return to Login
            </a>
          </div>
        </div>

        <div class="w-full max-w-xl mx-auto mt-16">
          <div class="border-4 border-foreground bg-background/95 backdrop-blur p-8 md:p-10 shadow-[10px_10px_0px_0px_rgba(15,23,42,0.12)]">
            <div class="inline-flex items-center gap-3 border-2 border-primary px-4 py-2 text-[10px] font-black uppercase tracking-[0.35em] text-primary">
              <span class="h-2 w-2 rounded-full bg-primary" />
              New Account
            </div>

            <div class="mt-8 space-y-8">
              <div>
                <h1 class="text-5xl md:text-6xl font-serif font-black tracking-tighter uppercase leading-none">
                  Create Your<br />Account
                </h1>
                <p class="mt-6 text-xl font-bold text-muted-foreground uppercase tracking-widest">
                  Set up your organization's workspace.
                </p>
              </div>

              <div class="rounded-[1.5rem] border-2 border-border bg-primary/5 p-4 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
                A secure workspace for managing agreements, tracking
                obligations, and inviting your team.
              </div>

              <form
                method="POST"
                action="/api/auth/signup"
                class="space-y-8"
              >
                <div class="space-y-2 group">
                  <label
                    for="org_name"
                    class="block text-xs font-black uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors"
                  >
                    Organization Name
                  </label>
                  <input
                    type="text"
                    id="org_name"
                    name="org_name"
                    required
                    class="block w-full px-4 py-4 bg-transparent border-4 border-border text-foreground font-bold focus:outline-none focus:border-primary focus:shadow-[8px_8px_0px_0px_var(--tw-shadow-color)] focus:shadow-primary/20 transition-all duration-300"
                    placeholder="Ministry of Education"
                  />
                </div>

                <div class="space-y-2 group">
                  <label
                    for="name"
                    class="block text-xs font-black uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors"
                  >
                    Your Full Name
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    required
                    class="block w-full px-4 py-4 bg-transparent border-4 border-border text-foreground font-bold focus:outline-none focus:border-primary focus:shadow-[8px_8px_0px_0px_var(--tw-shadow-color)] focus:shadow-primary/20 transition-all duration-300"
                    placeholder="Jane Doe"
                  />
                </div>

                <div class="space-y-2 group">
                  <label
                    for="email"
                    class="block text-xs font-black uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors"
                  >
                    Work Email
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
                    Password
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
                  class="w-full bg-primary text-primary-foreground border-4 border-primary hover:bg-transparent hover:text-primary font-black uppercase tracking-widest text-xl px-8 py-6 transition-all duration-300 active:scale-95 shadow-[8px_8px_0px_0px_var(--tw-shadow-color)] shadow-primary/20"
                >
                  Create Account
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Decorative right panel with lottie/image for 'wow' */}
        <div class="hidden lg:flex w-2/5 items-center justify-center pl-12">
          <div class="w-96 h-96">
            <AuthLottie
              src="https://assets9.lottiefiles.com/packages/lf20_jcikwtux.json"
              autoplay
              loop
              class="w-full h-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
