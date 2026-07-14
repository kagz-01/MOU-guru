// routes/signup.tsx
import { Handlers, PageProps } from "$fresh/server.ts";

export const handler: Handlers = {
  GET(_, ctx) {
    return ctx.render();
  },
};

export default function Signup(_props: PageProps) {
  return (
    <div class="min-h-screen bg-background text-foreground flex font-sans selection:bg-primary selection:text-primary-foreground">
      {/* 90/10 Asymmetry: Form Area (90%) */}
      <div class="flex-1 flex flex-col justify-center px-8 md:px-24 py-12 relative animate-fade-in">
        
        {/* Navigation / Header */}
        <div class="absolute top-8 left-8 right-8 flex justify-between items-center border-b-4 border-foreground pb-4">
           <a href="/" class="text-2xl font-serif font-black tracking-tighter hover:text-primary transition-colors">
             M//G
           </a>
           <a href="/login" class="text-xs font-bold uppercase tracking-widest hover:text-primary transition-colors">
             ← Return to Login
           </a>
        </div>

        <div class="w-full max-w-xl mx-auto space-y-12">
          <div>
            <h1 class="text-5xl md:text-6xl font-serif font-black tracking-tighter uppercase leading-none">
              Deploy<br />Framework
            </h1>
            <p class="mt-6 text-xl font-bold text-muted-foreground uppercase tracking-widest">
              Establish a new institutional entity.
            </p>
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
                Institutional Entity Name (Organization)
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
                Operator Designation (Your Name)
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
                Master Cipher (Password)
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
              Initialize Node
            </button>
          </form>
        </div>
      </div>

      {/* 10% Asymmetry: Branding Slab (Desktop Only) */}
      <div class="hidden lg:flex w-32 bg-foreground border-l-8 border-primary items-center justify-center relative overflow-hidden">
        <div class="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-background/10 to-transparent opacity-30" />
        <span class="text-background font-serif font-black text-8xl tracking-tighter rotate-90 whitespace-nowrap opacity-40 pointer-events-none">
          MOU GURU
        </span>
      </div>
    </div>
  );
}
