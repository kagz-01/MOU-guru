import { Handlers, PageProps } from "$fresh/server.ts";
import PublicLayout from "../components/PublicLayout.tsx";
import ScrollReveal from "../islands/ScrollReveal.tsx";
import SystemShowcase from "../islands/SystemShowcase.tsx";

export const handler: Handlers = {
  GET(_, ctx) {
    return ctx.render();
  },
};

const metrics = [
  {
    label: "Live MOUs",
    value: "24",
    description: "Tracked in real time",
  },
  {
    label: "AI checks",
    value: "3",
    description: "Risk and deadline alerts",
  },
  {
    label: "Anchored proofs",
    value: "12",
    description: "Immutable hash records",
  },
  {
    label: "Counterparties",
    value: "18",
    description: "Registered partner entities",
  },
];

export default function Home(_props: PageProps) {
  return (
    <PublicLayout>
      <div class="relative min-h-screen overflow-hidden bg-background text-foreground">
        <div class="absolute inset-0 overflow-hidden pointer-events-none">
          <div class="absolute top-[-12%] left-[-10%] h-[60%] w-[60%] rounded-full bg-primary/15 blur-[140px] animate-pulse" />
          <div class="absolute bottom-[-14%] right-[-8%] h-[65%] w-[65%] rounded-full bg-accent/15 blur-[160px] animate-pulse" />
          <div class="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.08),_transparent_45%)]" />
        </div>

        <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16 space-y-20">
          <section class="text-center space-y-6 max-w-4xl mx-auto">
            <ScrollReveal animation="slide-up" class="space-y-6">
              <p class="text-4xl sm:text-5xl md:text-5xl font-serif font-black leading-[1.05] tracking-tight text-foreground max-w-3xl mx-auto">
                Manage contracts that actually move.
              </p>
              <p class="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-8">
                One place for deadlines, approvals, and signatures.
              </p>
            </ScrollReveal>

            <ScrollReveal
              animation="slide-up"
              delay={200}
              class="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4"
            >
              <a
                href="/login"
                id="hero-cta-primary"
                class="btn rounded-full px-8 py-3.5 text-sm font-bold shadow-[0_0_40px_rgba(var(--primary),0.3)] hover:scale-105 transition-transform duration-300"
              >
                Open the workspace
              </a>
              <a
                href="/solutions"
                id="hero-cta-secondary"
                class="btn-outline bg-background/40 backdrop-blur-xl rounded-full px-8 py-3.5 text-sm font-bold hover:bg-background/80 transition-all duration-300"
              >
                See examples
              </a>
            </ScrollReveal>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-8">
              <div class="rounded-[1.75rem] border border-border/50 bg-background/70 p-5 shadow-sm">
                <p class="text-[10px] uppercase tracking-[0.28em] text-muted-foreground mb-2">
                  Track
                </p>
                <p class="font-semibold text-foreground">Deadlines, approvals, and next steps in one timeline</p>
              </div>
              <div class="rounded-[1.75rem] border border-border/50 bg-background/70 p-5 shadow-sm">
                <p class="text-[10px] uppercase tracking-[0.28em] text-muted-foreground mb-2">
                  Review
                </p>
                <p class="font-semibold text-foreground">Partner comments and redlines without email</p>
              </div>
              <div class="rounded-[1.75rem] border border-border/50 bg-background/70 p-5 shadow-sm">
                <p class="text-[10px] uppercase tracking-[0.28em] text-muted-foreground mb-2">
                  Sign
                </p>
                <p class="font-semibold text-foreground">Complete agreements with secure proof</p>
              </div>
            </div>
          </section>

          <section>
            <ScrollReveal animation="fade-in" delay={100}>
              <div class="grid gap-6 lg:grid-cols-[1.2fr_1fr] mt-8">
                <div class="group rounded-[2rem] border border-border/50 bg-background/70 p-6 hover:border-accent/60 hover:bg-foreground/5 transition-colors duration-300 shadow-sm">
                  <p class="text-[10px] uppercase tracking-[0.3em] text-muted-foreground mb-3">
                    Live preview
                  </p>
                  <h2 class="text-3xl font-serif font-black text-foreground mb-4">
                    See the workflow at a glance
                  </h2>
                  <p class="text-sm text-muted-foreground leading-relaxed">
                    Due dates, approvals, and the signed contract, all visible in one place.
                  </p>
                </div>

                <div class="grid gap-4">
                  <div class="rounded-[1.75rem] border border-border/50 bg-background/75 p-5 shadow-sm hover:-translate-y-1 transition-transform duration-300">
                    <p class="text-[10px] uppercase tracking-[0.28em] text-muted-foreground mb-2">
                      Next deadline
                    </p>
                    <p class="text-2xl sm:text-3xl font-serif font-black text-foreground">
                      Delivery in 5 days
                    </p>
                    <p class="mt-2 text-xs text-muted-foreground leading-relaxed">
                      The next milestone is tracked and visible.
                    </p>
                  </div>
                  <div class="rounded-[1.75rem] border border-border/50 bg-background/75 p-5 shadow-sm hover:-translate-y-1 transition-transform duration-300">
                    <p class="text-[10px] uppercase tracking-[0.28em] text-muted-foreground mb-2">
                      Waiting for signoff
                    </p>
                    <p class="text-2xl sm:text-3xl font-serif font-black text-foreground">
                      2 people left
                    </p>
                    <p class="mt-2 text-xs text-muted-foreground leading-relaxed">
                      You see who still needs to approve.
                    </p>
                  </div>
                  <div class="rounded-[1.75rem] border border-border/50 bg-background/75 p-5 shadow-sm hover:-translate-y-1 transition-transform duration-300">
                    <p class="text-[10px] uppercase tracking-[0.28em] text-muted-foreground mb-2">
                      Final proof
                    </p>
                    <p class="text-2xl sm:text-3xl font-serif font-black text-foreground">
                      Signed version saved
                    </p>
                    <p class="mt-2 text-xs text-muted-foreground leading-relaxed">
                      The final agreement is stored and easy to find.
                    </p>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </section>

          <section class="max-w-7xl mx-auto py-12">
            <ScrollReveal animation="slide-up">
              <SystemShowcase />
            </ScrollReveal>
          </section>

          <section class="rounded-[2.5rem] border border-border/40 bg-gradient-to-br from-primary/5 via-transparent to-transparent p-12 text-center shadow-2xl">
            <h2 class="text-4xl font-serif font-black text-foreground mb-4">
              One workspace for every agreement.
            </h2>
            <p class="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed mb-8">
              Track the deal, speed up approvals, and store the signed version in one place.
            </p>
            <div class="flex flex-col sm:flex-row justify-center gap-4">
              <a href="/login" class="btn rounded-full px-10 py-4">
                Open the workspace
              </a>
              <a href="/contact" class="btn-outline rounded-full px-10 py-4">
                Get a demo
              </a>
            </div>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
