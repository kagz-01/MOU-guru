import { Handlers, PageProps } from "$fresh/server.ts";
import PublicLayout from "../components/PublicLayout.tsx";
import ScrollReveal from "../islands/ScrollReveal.tsx";
import SystemShowcase from "../islands/SystemShowcase.tsx";

export const handler: Handlers = {
  GET(_, ctx) {
    return ctx.render();
  },
};

export default function Home(_props: PageProps) {
  return (
    <PublicLayout>
      <div class="relative min-h-screen overflow-hidden bg-background">
        <div class="absolute top-[-20%] left-[-10%] w-[80%] h-[80%] rounded-full bg-primary/10 blur-[150px] pointer-events-none" />
        <div class="absolute bottom-[-20%] right-[-10%] w-[80%] h-[80%] rounded-full bg-accent/10 blur-[150px] pointer-events-none" />

        <div class="relative z-10 w-full pb-32 px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 space-y-32">
          {/* 1. Cinematic Hero Section (Side-by-side, 80vh) */}
          <section
            class="relative pt-32 pb-16 min-h-[80vh] flex items-center"
            id="platform"
          >
            <div class="w-full grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              {/* Left Column: Text & CTA */}
              <ScrollReveal
                animation="slide-right"
                delay={100}
                class="space-y-8 flex flex-col items-start text-left z-20"
              >
                <div class="inline-flex items-center gap-3 bg-primary/10 border border-primary/20 px-6 py-2.5 rounded-full text-[10px] md:text-xs font-bold uppercase tracking-[0.25em] text-primary shadow-sm">
                  <span class="h-2 w-2 rounded-full bg-primary animate-pulse shadow-[0_0_10px_var(--primary)]" />
                  Autonomous Protocol Intelligence
                </div>

                <h1 class="text-5xl md:text-6xl lg:text-7xl font-serif font-black leading-[1.1] tracking-tight text-foreground">
                  Transform static agreements into{" "}
                  <span class="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">
                    living protocols.
                  </span>
                </h1>

                <p class="text-xl md:text-2xl font-serif text-muted-foreground leading-relaxed max-w-xl font-medium">
                  We bring an autonomous operations center to your institutional
                  partnerships.
                </p>

                <div class="flex flex-col sm:flex-row items-center gap-6 pt-4">
                  <a
                    href="/contact"
                    class="btn rounded-full px-10 py-4 text-sm shadow-[0_0_20px_var(--primary)]"
                  >
                    Initialize Protocol
                  </a>
                  <a
                    href="/solutions"
                    class="group flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors"
                  >
                    Explore Architecture
                    <svg
                      class="w-4 h-4 group-hover:translate-x-1 transition-transform"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M14 5l7 7m0 0l-7 7m7-7H3"
                      />
                    </svg>
                  </a>
                </div>
              </ScrollReveal>

              {/* Right Column: New Hero Animation (Holographic Core) */}
              <ScrollReveal
                animation="slide-left"
                delay={300}
                class="relative flex justify-center items-center h-[400px] lg:h-[500px] w-full z-10"
              >
                <div class="absolute inset-0 bg-primary/10 rounded-full blur-[120px] animate-pulse" />
                <div class="relative w-72 h-72 lg:w-96 lg:h-96 flex items-center justify-center">
                  {/* Outer Orbit */}
                  <div class="absolute inset-0 border border-primary/20 rounded-full border-dashed animate-[spin_20s_linear_infinite]" />
                  {/* Middle Orbit (Tilted) */}
                  <div
                    class="absolute inset-4 border-2 border-accent/30 rounded-full animate-[spin_15s_linear_infinite_reverse]"
                    style={{ transform: "rotateX(60deg) rotateY(20deg)" }}
                  />
                  {/* Inner Orbit */}
                  <div
                    class="absolute inset-12 border border-emerald-500/40 rounded-full border-dotted animate-[spin_10s_linear_infinite]"
                    style={{ transform: "rotateX(20deg) rotateY(60deg)" }}
                  />

                  {/* Center Core Element */}
                  <div class="relative w-24 h-24 bg-primary/20 backdrop-blur-xl border border-primary/50 rounded-full flex items-center justify-center shadow-[0_0_50px_var(--primary)]">
                    <div class="w-12 h-12 bg-primary rounded-full animate-pulse shadow-[0_0_20px_var(--primary)]" />
                  </div>

                  {/* Orbiting Nodes */}
                  <div class="absolute top-0 left-1/2 -translate-x-1/2 w-4 h-4 bg-accent rounded-full shadow-[0_0_10px_var(--accent)] animate-[bounce_2s_ease-in-out_infinite]" />
                  <div class="absolute bottom-10 right-10 w-3 h-3 bg-emerald-400 rounded-full shadow-[0_0_10px_rgba(52,211,153,0.8)] animate-[ping_3s_ease-in-out_infinite]" />
                </div>
              </ScrollReveal>
            </div>
          </section>

          {/* 2. System Showcase (MOU-GAE + Pillars) */}
          <ScrollReveal animation="slide-up">
            <SystemShowcase />
          </ScrollReveal>

          {/* Cross-page connector */}
          <section class="pt-16">
            <ScrollReveal animation="slide-up">
              <div class="glass-card p-12 md:p-16 rounded-[2.5rem] text-center max-w-4xl mx-auto space-y-8 bg-gradient-to-b from-primary/5 to-transparent border-primary/20">
                <h3 class="text-3xl md:text-4xl font-serif font-black">
                  Ready to deploy the post-SaaS paradigm?
                </h3>
                <p class="text-lg text-muted-foreground font-bold max-w-2xl mx-auto">
                  Discover why we believe the next generation of enterprise
                  software shouldn’t just store agreements — it should execute
                  them.
                </p>
                <div class="flex justify-center pt-4">
                  <a href="/solutions" class="btn rounded-full px-10 py-4">
                    Explore Solutions
                  </a>
                </div>
              </div>
            </ScrollReveal>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
