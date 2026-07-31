import { Handlers, PageProps } from "$fresh/server.ts";
import PublicLayout from "../components/PublicLayout.tsx";
import ScrollReveal from "../islands/ScrollReveal.tsx";

export const handler: Handlers = {
  GET(_, ctx) {
    return ctx.render();
  },
};

export default function About(_props: PageProps) {
  return (
    <PublicLayout>
      <div class="relative min-h-screen bg-background pb-20 overflow-hidden">
        <div class="absolute top-0 right-0 w-[560px] h-[560px] bg-primary/5 rounded-full blur-[120px] pointer-events-none translate-x-1/2 -translate-y-1/2" />

        <div class="relative z-10 pt-28 space-y-20">
          <ScrollReveal animation="slide-up" class="space-y-8">
            <div class="max-w-3xl">
              <p class="text-xs uppercase tracking-[0.35em] text-primary font-semibold mb-3">
                About MOU-Guru
              </p>
              <h1 class="text-3xl md:text-4xl font-serif font-black text-foreground tracking-tight leading-[1.06]">
                Contracts that stay active after signing.
              </h1>
              <p class="mt-6 text-base md:text-lg text-muted-foreground leading-8 max-w-2xl">
                We give every agreement a clear path: deadlines, approvals, and
                proof are visible to the right people at the right time.
              </p>
              <div class="mt-6 flex flex-wrap gap-3">
                <span class="inline-flex items-center gap-2 rounded-full bg-primary/10 border border-primary/15 px-3 py-1.5 text-xs font-semibold text-foreground/90">
                  <span class="h-2.5 w-2.5 rounded-full bg-primary" />
                  Active deadlines
                </span>
                <span class="inline-flex items-center gap-2 rounded-full bg-background/80 border border-border/10 px-3 py-1.5 text-xs font-semibold text-foreground/90">
                  <span class="h-2.5 w-2.5 rounded-full bg-accent" />
                  Approval visibility
                </span>
                <span class="inline-flex items-center gap-2 rounded-full bg-background/80 border border-border/10 px-3 py-1.5 text-xs font-semibold text-foreground/90">
                  <span class="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  Signed proof
                </span>
              </div>
            </div>

            <div class="grid gap-4 sm:grid-cols-3">
              <div class="rounded-[2rem] border border-border/20 bg-background/80 p-6 text-center">
                <p class="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-2">
                  What gets done
                </p>
                <p class="text-lg font-semibold text-foreground">
                  Deadlines stay visible.
                </p>
              </div>
              <div class="rounded-[2rem] border border-border/20 bg-background/80 p-6 text-center">
                <p class="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-2">
                  Who acts next
                </p>
                <p class="text-lg font-semibold text-foreground">
                  Approvals are tracked clearly.
                </p>
              </div>
              <div class="rounded-[2rem] border border-border/20 bg-background/80 p-6 text-center">
                <p class="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-2">
                  What is final
                </p>
                <p class="text-lg font-semibold text-foreground">
                  Signed agreements are ready to use.
                </p>
              </div>
            </div>
          </ScrollReveal>

          <div class="space-y-24">
            <ScrollReveal
              animation="slide-right"
              class="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] items-center"
            >
              <div class="space-y-6">
                <p class="text-xs uppercase tracking-[0.35em] text-primary font-semibold">
                  The gap today
                </p>
                <h2 class="text-3xl md:text-4xl font-serif font-black text-foreground">
                  Most agreements go quiet after signing.
                </h2>
                <div class="space-y-4 text-base leading-7 text-muted-foreground">
                  <p>
                    Deadlines disappear into inboxes, approvals stall in chat,
                    and the contract itself stops guiding the work.
                  </p>
                  <p>
                    That gap turns commitments into risk because the agreement
                    is no longer an active workflow.
                  </p>
                </div>
                <div class="grid gap-3 sm:grid-cols-2">
                  <div class="rounded-2xl border border-border/20 bg-background/70 p-4">
                    <p class="text-sm font-semibold text-foreground">
                      Hidden deadlines
                    </p>
                    <p class="text-sm text-muted-foreground">
                      Key dates slip through disconnected systems.
                    </p>
                  </div>
                  <div class="rounded-2xl border border-border/20 bg-background/70 p-4">
                    <p class="text-sm font-semibold text-foreground">
                      Split approvals
                    </p>
                    <p class="text-sm text-muted-foreground">
                      Signoff happens outside the contract context.
                    </p>
                  </div>
                </div>
              </div>

              <div class="relative rounded-[2rem] border border-border/10 bg-background/30 p-8 shadow-2xl overflow-hidden">
                <div class="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.08),_transparent_35%)]" />
                <div class="absolute -left-8 top-12 h-20 w-20 rounded-full bg-primary/10 blur-2xl animate-float" />
                <div class="absolute right-8 bottom-16 h-16 w-16 rounded-full bg-accent/10 blur-2xl animate-float" />
                <div class="relative space-y-3">
                  <div class="h-10 rounded-[1.25rem] bg-background/80 border border-border/20" />
                  <div class="h-10 rounded-[1.25rem] bg-background/80 border border-border/20" />
                  <div class="h-10 rounded-[1.25rem] bg-background/80 border border-border/20" />
                  <div class="h-10 rounded-[1.25rem] bg-background/80 border border-border/20" />
                </div>
                <div class="absolute bottom-8 left-8 text-sm uppercase tracking-[0.35em] text-primary font-bold">
                  Lost in the workflow
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal
              animation="slide-left"
              class="grid gap-12 lg:grid-cols-[0.95fr_1.05fr] items-center"
            >
              <div class="relative rounded-[2rem] border border-primary/20 bg-primary/5 p-8 shadow-[0_40px_120px_-60px_rgba(16,185,129,0.15)]">
                <div class="relative mx-auto h-60 w-60 animate-float">
                  <div class="absolute inset-0 rounded-full border border-primary/30 animate-spin-slow" />
                  <div class="absolute inset-6 rounded-full border border-accent/30 animate-spin-slow" />
                  <div class="absolute inset-12 rounded-full bg-primary/20 flex items-center justify-center">
                    <span class="text-xs font-black uppercase tracking-[0.35em] text-primary">
                      Engine
                    </span>
                  </div>
                </div>
              </div>

              <div class="space-y-6">
                <p class="text-xs uppercase tracking-[0.35em] text-primary font-semibold">
                  The working contract
                </p>
                <h2 class="text-3xl md:text-4xl font-serif font-black text-foreground">
                  A contract that keeps itself on track.
                </h2>
                <div class="space-y-4 text-base leading-7 text-muted-foreground">
                  <p>
                    MOU-Guru reads every clause, tracks obligations, and alerts
                    the right people when action is needed.
                  </p>
                  <p>
                    The agreement stays active and connected instead of getting
                    filed away.
                  </p>
                </div>
                <div class="grid gap-3 sm:grid-cols-2">
                  <div class="rounded-2xl border border-border/20 bg-background/70 p-4">
                    <p class="text-sm font-semibold text-foreground">
                      Clause search
                    </p>
                    <p class="text-sm text-muted-foreground">
                      Find the right term without opening the whole contract.
                    </p>
                  </div>
                  <div class="rounded-2xl border border-border/20 bg-background/70 p-4">
                    <p class="text-sm font-semibold text-foreground">
                      Live alerts
                    </p>
                    <p class="text-sm text-muted-foreground">
                      Receive notices when critical steps stall.
                    </p>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal
              animation="slide-up"
              class="rounded-[2.5rem] border border-border/10 bg-background/30 p-12 md:p-16 text-center shadow-2xl"
            >
              <p class="text-xs uppercase tracking-[0.35em] text-primary font-semibold">
                Why we exist
              </p>
              <h2 class="text-3xl md:text-4xl font-serif font-black text-foreground mt-4">
                We make agreements easy to use, not just easy to store.
              </h2>
              <p class="mt-6 text-base md:text-lg text-muted-foreground leading-8 max-w-3xl mx-auto">
                We combine automation, clear workflows, and secure proof so
                every agreement stays visible, accountable, and ready to act on.
              </p>
              <div class="mt-10 grid gap-4 sm:grid-cols-3">
                <div class="rounded-3xl border border-border/20 bg-background/80 p-6">
                  <p class="text-sm font-semibold text-foreground">Clear</p>
                  <p class="mt-2 text-sm text-muted-foreground">
                    Everyone knows what comes next.
                  </p>
                </div>
                <div class="rounded-3xl border border-border/20 bg-background/80 p-6">
                  <p class="text-sm font-semibold text-foreground">Secure</p>
                  <p class="mt-2 text-sm text-muted-foreground">
                    Every signed version is protected.
                  </p>
                </div>
                <div class="rounded-3xl border border-border/20 bg-background/80 p-6">
                  <p class="text-sm font-semibold text-foreground">Trusted</p>
                  <p class="mt-2 text-sm text-muted-foreground">
                    Built for serious partners and teams.
                  </p>
                </div>
              </div>
            </ScrollReveal>
          </div>

          <ScrollReveal
            animation="fade-in"
            delay={200}
            class="mt-16 rounded-[2.5rem] border border-primary/20 bg-gradient-to-r from-primary/5 to-transparent p-10 flex flex-col md:flex-row items-center justify-between gap-6"
          >
            <div>
              <p class="text-xs uppercase tracking-[0.35em] text-primary font-semibold">
                What we offer
              </p>
              <h3 class="text-2xl md:text-3xl font-serif font-black text-foreground mt-3">
                Make every agreement easy to use after signing.
              </h3>
              <p class="mt-3 text-sm text-muted-foreground max-w-2xl">
                From government deals to enterprise partnerships, MOU-Guru keeps
                signed contracts visible, accountable, and ready to act on.
              </p>
            </div>
            <a
              href="/solutions"
              class="btn rounded-full px-10 py-4 shadow-xl shadow-primary/20"
            >
              Explore solutions
            </a>
          </ScrollReveal>
        </div>
      </div>
    </PublicLayout>
  );
}
