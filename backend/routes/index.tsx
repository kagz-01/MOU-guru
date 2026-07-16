import { Handlers, PageProps } from "$fresh/server.ts";
import PublicLayout from "../components/PublicLayout.tsx";
import { IconDocument, IconHandshake, IconTarget } from "../components/Icons.tsx";

export const handler: Handlers = {
  GET(_, ctx) {
    return ctx.render();
  },
};

export default function Home(_props: PageProps) {
  return (
    <PublicLayout>
      <div class="relative min-h-screen overflow-hidden bg-background">
        <div class="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] rounded-full bg-primary/10 blur-[120px] pointer-events-none" />
        <div class="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-accent/10 blur-[120px] pointer-events-none" />
        <div class="relative z-10 w-full space-y-32 pb-32 overflow-hidden px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16">
          {/* Cinematic Hero Section */}
          <section class="relative pt-24 md:pt-36" id="platform">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center relative z-10 rounded-[2.5rem] bg-white/5 dark:bg-black/20 backdrop-blur-3xl border border-white/20 dark:border-white/10 p-8 sm:p-12 md:p-16 lg:p-20 shadow-2xl shadow-emerald-900/10">
              {/* Left: Value Proposition */}
              <div class="lg:col-span-7 space-y-10 animate-slide-up">
                <div class="inline-flex items-center gap-3 bg-primary/10 px-5 py-2.5 rounded-full text-[11px] font-bold uppercase tracking-[0.25em] text-primary">
                  <span class="h-2 w-2 rounded-full bg-primary animate-pulse" />
                  Autonomous Protocol Intelligence
                </div>
                <h2 class="text-5xl md:text-6xl font-serif font-black leading-tight tracking-tight">
                  The Autonomous Engine for Institutional Partnerships
                </h2>
                <h3 class="text-2xl font-serif font-bold text-primary italic mb-4">
                  Engineered for Trust. Powered by Autonomy.
                </h3>
                <p class="text-lg font-serif text-muted-foreground leading-relaxed max-w-2xl">
                  Transform static PDFs into living, AI-managed agreements. We
                  bring an autonomous operations center to your legal and
                  partnership teams, ensuring institutional promises are
                  continuously monitored and kept.
                </p>
                <div class="flex flex-col sm:flex-row items-start gap-4 pt-4">
                  <a
                    href="/contact"
                    class="btn rounded-full px-10 py-4"
                  >
                    Book a Demo
                  </a>
                  <a
                    href="/solutions"
                    class="btn-outline rounded-full px-10 py-4"
                  >
                    View Solutions &rarr;
                  </a>
                </div>
              </div>

              {/* Right: Abstract UI Mockup (5 cols) */}
              <div class="lg:col-span-5 relative h-[500px] w-full hidden lg:block perspective-1000">
                <div class="absolute inset-0 bg-primary/20 animate-pulse rounded-full blur-[100px]" />
                <div class="absolute inset-4 glass-card flex flex-col overflow-hidden transform rotate-y-[-10deg] rotate-x-[5deg] hover:rotate-0 transition-transform duration-700 shadow-2xl">
                  <div class="h-14 border-b border-border bg-white/5 dark:bg-black/20 backdrop-blur-md flex items-center px-6 justify-between">
                    <div class="flex gap-2.5">
                      <div class="w-3.5 h-3.5 bg-red-400 rounded-full" />
                      <div class="w-3.5 h-3.5 bg-amber-400 rounded-full" />
                      <div class="w-3.5 h-3.5 bg-emerald-400 rounded-full" />
                    </div>
                    <span class="text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                      Engine Active
                    </span>
                  </div>
                  <div class="flex-1 p-6 space-y-8 relative overflow-hidden">
                    <div class="space-y-2">
                      <div class="h-4 w-1/3 bg-muted-foreground/30" />
                      <div class="text-2xl font-black uppercase tracking-widest">
                        Initializing Protocol...
                      </div>
                    </div>

                    <div class="space-y-4">
                      <div class="h-4 w-full bg-muted overflow-hidden relative">
                        <div class="absolute inset-y-0 left-0 bg-primary/50 animate-[slideRight_2s_ease-in-out_infinite] w-full" />
                      </div>
                      <div class="h-4 w-5/6 bg-muted overflow-hidden relative">
                        <div class="absolute inset-y-0 left-0 bg-primary/40 animate-[slideRight_2s_ease-in-out_infinite_200ms] w-full" />
                      </div>
                      <div class="h-4 w-4/6 bg-muted overflow-hidden relative">
                        <div class="absolute inset-y-0 left-0 bg-primary/30 animate-[slideRight_2s_ease-in-out_infinite_400ms] w-full" />
                      </div>
                    </div>

                    <div class="absolute bottom-8 right-8 w-56 glass-card p-5 shadow-2xl animate-[slideUp_4s_ease-in-out_infinite]">
                      <div class="flex items-center gap-3 mb-3">
                        <div class="h-6 w-6 rounded-full bg-primary/20 flex items-center justify-center">
                          <span class="h-2 w-2 rounded-full bg-primary" />
                        </div>
                        <span class="text-[10px] font-bold text-primary uppercase tracking-widest">
                          Partnership Verified
                        </span>
                      </div>
                      <div class="h-2 w-full bg-foreground/10 rounded-full mb-2" />
                      <div class="h-2 w-2/3 bg-foreground/10 rounded-full" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Pillars Section */}
          <section id="pillars" class="space-y-16 pt-20">
            <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Protocol */}
              <div class="glass-card p-12 hover:-translate-y-2 transition-all duration-500 group">
                <div class="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-8">
                  <IconTarget class="w-8 h-8 text-primary group-hover:scale-110 transition-transform" />
                </div>
                <h3 class="text-3xl font-serif font-black uppercase tracking-wide mb-2 text-foreground">
                  Protocol
                </h3>
                <h4 class="text-sm font-bold uppercase tracking-widest text-primary mb-6">
                  The Autonomous Transformation
                </h4>
                <p class="text-base font-bold leading-relaxed opacity-80 group-hover:opacity-100 text-muted-foreground">
                  We don’t store documents; we activate them. MOU-Guru transforms static legal PDFs into living, breathing protocols. Our proprietary MOU-GAE AI engine continuously monitors deadlines, dependencies, and deliverables without human intervention.
                </p>
              </div>

              {/* Precision */}
              <div class="glass-card p-12 hover:-translate-y-2 transition-all duration-500 group border border-primary/20 bg-primary/5">
                <div class="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mb-8">
                  <IconDocument class="w-8 h-8 text-primary group-hover:scale-110 transition-transform" />
                </div>
                <h3 class="text-3xl font-serif font-black uppercase tracking-wide mb-2 text-foreground">
                  Precision
                </h3>
                <h4 class="text-sm font-bold uppercase tracking-widest text-primary mb-6">
                  Cryptographic Accountability
                </h4>
                <p class="text-base font-bold leading-relaxed opacity-80 group-hover:opacity-100 text-muted-foreground">
                  Ambiguity is the enemy of enterprise partnerships. Every extracted obligation is immutably anchored to the blockchain, providing a mathematically undeniable trail of who promised what, and when it is due. Flawless execution, zero disputes.
                </p>
              </div>

              {/* Partnership */}
              <div class="glass-card p-12 hover:-translate-y-2 transition-all duration-500 group">
                <div class="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-8">
                  <IconHandshake class="w-8 h-8 text-primary group-hover:scale-110 transition-transform" />
                </div>
                <h3 class="text-3xl font-serif font-black uppercase tracking-wide mb-2 text-foreground">
                  Partnership
                </h3>
                <h4 class="text-sm font-bold uppercase tracking-widest text-primary mb-6">
                  The Trust Layer
                </h4>
                <p class="text-base font-bold leading-relaxed opacity-80 group-hover:opacity-100 text-muted-foreground">
                  Whether you are a government entity managing cross-border mandates or a B2B enterprise securing your supply chain, MOU-Guru serves as your ultimate trust layer. We ensure that institutional promises are not just made, but met.
                </p>
              </div>
            </div>
          </section>

          {/* Cross-page connector — directs to About */}
          <section class="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
            <a
              href="/about"
              class="glass-card p-10 group hover:-translate-y-2 transition-transform duration-300 flex flex-col justify-between"
            >
              <div>
                <span class="text-xs font-bold uppercase tracking-widest text-primary">Our Story</span>
                <h3 class="text-2xl font-serif font-black mt-3 mb-4 group-hover:text-primary transition-colors">
                  The Post-SaaS Paradigm Shift
                </h3>
                <p class="text-muted-foreground font-bold leading-relaxed text-sm">
                  Discover why we believe the next generation of enterprise software shouldn’t just store agreements — it should execute them.
                </p>
              </div>
              <span class="text-primary font-bold text-sm mt-8 group-hover:translate-x-2 transition-transform inline-block">
                Read Our Story &rarr;
              </span>
            </a>
            <a
              href="/contact"
              class="glass-card p-10 group hover:-translate-y-2 transition-transform duration-300 border border-primary/20 bg-primary/5 flex flex-col justify-between"
            >
              <div>
                <span class="text-xs font-bold uppercase tracking-widest text-primary">Get in Touch</span>
                <h3 class="text-2xl font-serif font-black mt-3 mb-4 group-hover:text-primary transition-colors">
                  Ready to Deploy?<br />Let’s Talk.
                </h3>
                <p class="text-muted-foreground font-bold leading-relaxed text-sm">
                  Our team specialises in enterprise onboarding for government entities, B2B corporates, and NGOs.
                </p>
              </div>
              <span class="text-primary font-bold text-sm mt-8 group-hover:translate-x-2 transition-transform inline-block">
                Contact Enterprise Sales &rarr;
              </span>
            </a>
          </section>
        </div>
      </div>

    </PublicLayout>
  );
}
