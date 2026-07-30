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

        <div class="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12 pt-28 space-y-20">
          <ScrollReveal animation="slide-up" class="space-y-8">
            <div class="max-w-3xl">
              <p class="text-xs uppercase tracking-[0.35em] text-primary font-semibold mb-3">
                About MOU-Guru
              </p>
              <h1 class="text-5xl md:text-6xl font-serif font-black text-foreground tracking-tight leading-[1.05]">
                Agreements that keep working.
              </h1>
              <p class="mt-6 text-lg md:text-xl text-muted-foreground leading-8 max-w-2xl">
                We turn signed contracts into living workflows so your team never misses a deadline, a review, or the final proof.
              </p>
              <div class="mt-8 flex flex-wrap gap-3">
                <span class="inline-flex items-center gap-2 rounded-full bg-primary/10 border border-primary/15 px-4 py-2 text-xs font-semibold text-foreground/90">
                  <span class="h-2.5 w-2.5 rounded-full bg-primary animate-pulse" />
                  Active deadlines
                </span>
                <span class="inline-flex items-center gap-2 rounded-full bg-background/80 border border-border/10 px-4 py-2 text-xs font-semibold text-foreground/90">
                  <span class="h-2.5 w-2.5 rounded-full bg-accent animate-pulse" />
                  Approval visibility
                </span>
                <span class="inline-flex items-center gap-2 rounded-full bg-background/80 border border-border/10 px-4 py-2 text-xs font-semibold text-foreground/90">
                  <span class="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  Signed proof
                </span>
              </div>
            </div>

            <div class="grid gap-4 sm:grid-cols-3">
              <div class="rounded-[2rem] border border-border/20 bg-background/80 p-6 text-center">
                <p class="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-2">See what’s due</p>
                <p class="text-lg font-semibold text-foreground">Deadlines stay visible.</p>
              </div>
              <div class="rounded-[2rem] border border-border/20 bg-background/80 p-6 text-center">
                <p class="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-2">Track approvals</p>
                <p class="text-lg font-semibold text-foreground">Everyone knows who needs to sign.</p>
              </div>
              <div class="rounded-[2rem] border border-border/20 bg-background/80 p-6 text-center">
                <p class="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-2">Store proof</p>
                <p class="text-lg font-semibold text-foreground">Signed agreements are protected.</p>
              </div>
            </div>
          </ScrollReveal>

          <div class="space-y-24">
            <ScrollReveal animation="slide-right" class="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] items-center">
              <div class="space-y-6">
                <p class="text-xs uppercase tracking-[0.35em] text-primary font-semibold">The gap today</p>
                <h2 class="text-3xl md:text-4xl font-serif font-black text-foreground">
                  Most contracts stop being useful after signing.
                </h2>
                <div class="space-y-4 text-base leading-7 text-muted-foreground">
                  <p>
                    Agreements are filed away, reminders get lost, and the people who must act never see the next step.
                  </p>
                  <p>
                    That gap turns commitments into risk because the contract is no longer a workflow.
                  </p>
                </div>
                <div class="grid gap-3 sm:grid-cols-2">
                  <div class="rounded-2xl border border-border/20 bg-background/70 p-4">
                    <p class="text-sm font-semibold text-foreground">Hidden deadlines</p>
                    <p class="text-sm text-muted-foreground">Due dates are scattered across email, chat, and notes.</p>
                  </div>
                  <div class="rounded-2xl border border-border/20 bg-background/70 p-4">
                    <p class="text-sm font-semibold text-foreground">Split approvals</p>
                    <p class="text-sm text-muted-foreground">Comments and signoff are disconnected from the contract terms.</p>
                  </div>
                </div>
              </div>

              <div class="relative rounded-[2rem] border border-border/10 bg-background/30 p-8 shadow-2xl overflow-hidden">
                <div class="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.08),_transparent_35%)]" />
                <div class="absolute -left-8 top-12 h-20 w-20 rounded-full bg-primary/10 blur-2xl animate-float" />
                <div class="absolute right-8 bottom-16 h-16 w-16 rounded-full bg-accent/10 blur-2xl animate-float" />
                <div class="relative space-y-4">
                  <div class="h-14 rounded-[1.5rem] bg-background/80 border border-border/20" />
                  <div class="h-14 rounded-[1.5rem] bg-background/80 border border-border/20" />
                  <div class="h-14 rounded-[1.5rem] bg-background/80 border border-border/20" />
                  <div class="h-14 rounded-[1.5rem] bg-background/80 border border-border/20" />
                </div>
                <div class="absolute bottom-8 left-8 text-sm uppercase tracking-[0.35em] text-primary font-bold">
                  Lost in the workflow
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal animation="slide-left" class="grid gap-12 lg:grid-cols-[0.95fr_1.05fr] items-center">
              <div class="relative rounded-[2rem] border border-primary/20 bg-primary/5 p-8 shadow-[0_40px_120px_-60px_rgba(16,185,129,0.15)]">
                <div class="relative mx-auto h-60 w-60 animate-float">
                  <div class="absolute inset-0 rounded-full border border-primary/30 animate-spin-slow" />
                  <div class="absolute inset-6 rounded-full border border-accent/30 animate-spin-slow" />
                  <div class="absolute inset-12 rounded-full bg-primary/20 flex items-center justify-center">
                    <span class="text-xs font-black uppercase tracking-[0.35em] text-primary">Engine</span>
                  </div>
                </div>
              </div>

              <div class="space-y-6">
                <p class="text-xs uppercase tracking-[0.35em] text-primary font-semibold">The working contract</p>
                <h2 class="text-3xl md:text-4xl font-serif font-black text-foreground">
                  A contract that watches itself.
                </h2>
                <div class="space-y-4 text-base leading-7 text-muted-foreground">
                  <p>
                    MOU-Guru reads every clause, tracks obligations, and alerts the right people when action is needed.
                  </p>
                  <p>
                    The agreement stays active instead of sitting forgotten.
                  </p>
                </div>
                <div class="grid gap-3 sm:grid-cols-2">
                  <div class="rounded-2xl border border-border/20 bg-background/70 p-4">
                    <p class="text-sm font-semibold text-foreground">Clause search</p>
                    <p class="text-sm text-muted-foreground">Find the right term without opening the whole file.</p>
                  </div>
                  <div class="rounded-2xl border border-border/20 bg-background/70 p-4">
                    <p class="text-sm font-semibold text-foreground">Live alerts</p>
                    <p class="text-sm text-muted-foreground">Get notified when dates arrive or approvals stall.</p>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal animation="slide-up" class="rounded-[2.5rem] border border-border/10 bg-background/30 p-12 md:p-16 text-center shadow-2xl">
              <p class="text-xs uppercase tracking-[0.35em] text-primary font-semibold">Why we exist</p>
              <h2 class="text-3xl md:text-4xl font-serif font-black text-foreground mt-4">
                We make agreements easy to use, not just easy to store.
              </h2>
              <p class="mt-6 text-base md:text-lg text-muted-foreground leading-8 max-w-3xl mx-auto">
                We combine automation, clear workflows, and secure proof so every agreement stays visible, accountable, and ready to act on.
              </p>
              <div class="mt-10 grid gap-4 sm:grid-cols-3">
                <div class="rounded-3xl border border-border/20 bg-background/80 p-6">
                  <p class="text-sm font-semibold text-foreground">Clear</p>
                  <p class="mt-2 text-sm text-muted-foreground">Everyone knows what comes next.</p>
                </div>
                <div class="rounded-3xl border border-border/20 bg-background/80 p-6">
                  <p class="text-sm font-semibold text-foreground">Secure</p>
                  <p class="mt-2 text-sm text-muted-foreground">Every signed version is protected.</p>
                </div>
                <div class="rounded-3xl border border-border/20 bg-background/80 p-6">
                  <p class="text-sm font-semibold text-foreground">Trusted</p>
                  <p class="mt-2 text-sm text-muted-foreground">Built for serious partners and teams.</p>
                </div>
              </div>
            </ScrollReveal>
          </div>

          <ScrollReveal animation="fade-in" delay={200} class="mt-16 rounded-[2.5rem] border border-primary/20 bg-gradient-to-r from-primary/5 to-transparent p-12 flex flex-col md:flex-row items-center justify-between gap-8">
            <div>
              <p class="text-xs uppercase tracking-[0.35em] text-primary font-semibold">What we offer</p>
              <h3 class="text-3xl font-serif font-black text-foreground mt-3">Build stronger partnerships with active agreements.</h3>
              <p class="mt-4 text-sm text-muted-foreground max-w-2xl">
                From government deals to enterprise contracts, we keep signed agreements visible, accountable, and ready to act on.
              </p>
            </div>
            <a href="/solutions" class="btn rounded-full px-12 py-5 shadow-xl shadow-primary/20 animate-pulse">
              View solutions
            </a>
          </ScrollReveal>
        </div>
      </div>
    </PublicLayout>
  );
}
