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
    label: "Live Agreements",
    value: "24",
    description: "Protocols currently tracked",
  },
  {
    label: "AI Alerts",
    value: "3",
    description: "Credibility or execution gaps",
  },
  {
    label: "On-chain Anchors",
    value: "12",
    description: "Verified hashes on Polygon",
  },
  {
    label: "Partner Entities",
    value: "18",
    description: "Registered counterparties",
  },
];

const steps = [
  {
    title: "Capture the commitment",
    description:
      "Import or draft an MOU, then let the engine extract obligations, dates, and governance clauses automatically.",
    accent: "Extracted obligations become live tracking signals.",
  },
  {
    title: "Monitor execution",
    description:
      "The platform continuously evaluates partner credibility, deadlines, and legal risk so you don’t miss action items.",
    accent: "AI reviews scope, obligations and compliance in real time.",
  },
  {
    title: "Anchor trust",
    description:
      "Finalize the agreement with a cryptographically sealed audit trail and optionally anchor the result on-chain for external verification.",
    accent: "Every finalized protocol gets a tamper-proof seal.",
  },
];

export default function Home(_props: PageProps) {
  return (
    <PublicLayout>
      <div class="relative min-h-screen overflow-hidden bg-background text-foreground">
        <div class="absolute top-[-18%] left-[-15%] w-[80%] h-[80%] rounded-full bg-primary/10 blur-[150px] pointer-events-none" />
        <div class="absolute bottom-[-18%] right-[-15%] w-[80%] h-[80%] rounded-full bg-accent/10 blur-[150px] pointer-events-none" />

        <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16 space-y-24">
          <section class="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-12 items-center">
            <ScrollReveal animation="slide-right" class="space-y-8">
              <div class="inline-flex items-center gap-3 bg-primary/10 border border-primary/20 px-5 py-2 rounded-full text-[11px] uppercase tracking-[0.3em] font-bold text-primary shadow-sm">
                <span class="h-2.5 w-2.5 rounded-full bg-primary animate-pulse" />
                Live protocol operations
              </div>

              <div class="space-y-6">
                <h1 class="text-5xl md:text-6xl font-serif font-black leading-tight tracking-tight">
                  Bring your agreements to life with autonomous trust and
                  execution.
                </h1>
                <p class="max-w-2xl text-xl md:text-2xl text-muted-foreground leading-relaxed">
                  MOU-Guru turns legal commitments into an active operations
                  center that tracks performance, highlights risk, and seals
                  outcomes with blockchain-grade certainty.
                </p>
              </div>

              <div class="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <a
                  href="/login"
                  class="btn rounded-full px-10 py-4 font-semibold"
                >
                  Access the Portal
                </a>
                <a
                  href="/solutions"
                  class="text-sm font-bold uppercase tracking-[0.3em] text-muted-foreground hover:text-foreground transition-colors"
                >
                  Explore demonstration
                </a>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4">
                {metrics.map((metric) => (
                  <div
                    key={metric.label}
                    class="rounded-3xl border border-border/50 bg-foreground/5 p-5 shadow-sm"
                  >
                    <p class="text-sm uppercase tracking-[0.3em] text-muted-foreground mb-3">
                      {metric.label}
                    </p>
                    <p class="text-4xl font-serif font-black text-foreground">
                      {metric.value}
                    </p>
                    <p class="mt-3 text-xs text-muted-foreground leading-relaxed">
                      {metric.description}
                    </p>
                  </div>
                ))}
              </div>
            </ScrollReveal>

            <ScrollReveal animation="slide-left" class="grid gap-6">
              <div class="relative rounded-[2rem] bg-[radial-gradient(circle_at_top_left,_rgba(79,70,229,0.18),_transparent_40%)] p-8 border border-primary/10 overflow-hidden shadow-2xl">
                <div class="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-accent/20 blur-3xl" />
                <div class="flex items-center justify-between gap-4 mb-8">
                  <div>
                    <p class="text-sm uppercase tracking-[0.35em] text-accent font-bold">
                      Live preview
                    </p>
                    <h2 class="text-3xl font-black text-foreground mt-3">
                      Protocol intelligence window
                    </h2>
                  </div>
                  <span class="inline-flex items-center gap-2 rounded-full bg-foreground/10 px-3 py-2 text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
                    Auto-updating
                  </span>
                </div>
                <div class="space-y-4">
                  <div class="rounded-3xl bg-background border border-border/50 p-4">
                    <div class="flex items-center justify-between text-xs uppercase tracking-[0.3em] text-muted-foreground mb-3">
                      <span>CLAUSE SCANNING</span>
                      <span>98.4% confidence</span>
                    </div>
                    <p class="text-sm leading-relaxed text-foreground">
                      “The supplier agrees to deliver the kit by Q3 2026.
                      Failure to comply triggers a 5% performance penalty.”
                    </p>
                  </div>
                  <div class="grid grid-cols-2 gap-4">
                    <div class="rounded-3xl bg-background/95 border border-border/50 p-4">
                      <p class="text-[10px] uppercase tracking-[0.28em] text-muted-foreground">
                        Anchor
                      </p>
                      <p class="mt-3 font-bold text-foreground">Polygon Amoy</p>
                      <p class="text-xs text-muted-foreground mt-2">
                        Verified hash, timestamped and immutable.
                      </p>
                    </div>
                    <div class="rounded-3xl bg-background/95 border border-border/50 p-4">
                      <p class="text-[10px] uppercase tracking-[0.28em] text-muted-foreground">
                        Partner risk
                      </p>
                      <p class="mt-3 font-bold text-foreground">
                        3 reviews due
                      </p>
                      <p class="text-xs text-muted-foreground mt-2">
                        Agent alerts for credibility gaps and legal exposure.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-1 gap-4">
                <div class="rounded-[2rem] bg-foreground/5 border border-border/40 p-6 shadow-sm">
                  <p class="text-[10px] uppercase tracking-[0.35em] text-muted-foreground mb-3">
                    Show, don't tell
                  </p>
                  <h3 class="text-2xl font-semibold text-foreground mb-3">
                    Actionable outcomes, not slogans
                  </h3>
                  <p class="text-sm text-muted-foreground leading-relaxed">
                    Every screen is built around what the user needs next: who
                    must approve, which obligation is late, and whether the
                    agreement is already anchored on-chain.
                  </p>
                </div>
                <div class="rounded-[2rem] bg-foreground/5 border border-border/40 p-6 shadow-sm">
                  <p class="text-[10px] uppercase tracking-[0.35em] text-muted-foreground mb-3">
                    Designed for operations
                  </p>
                  <h3 class="text-2xl font-semibold text-foreground mb-3">
                    From dashboards to partner settings
                  </h3>
                  <p class="text-sm text-muted-foreground leading-relaxed">
                    The platform is designed for rapid decision-making, not
                    feature lists. Home surfaces status; partner settings
                    connect entities to MOUs, not just tables.
                  </p>
                </div>
              </div>
            </ScrollReveal>
          </section>

          <section class="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] items-start">
            <div class="space-y-8">
              <div class="space-y-4 max-w-2xl">
                <p class="text-sm uppercase tracking-[0.33em] text-primary font-bold">
                  How it works
                </p>
                <h2 class="text-4xl md:text-5xl font-serif font-black tracking-tight">
                  Three steps to operational trust
                </h2>
              </div>

              <div class="grid gap-6">
                {steps.map((step, index) => (
                  <div
                    key={step.title}
                    class="rounded-[2rem] border border-border/40 bg-foreground/5 p-8 shadow-sm"
                  >
                    <div class="flex items-center gap-4 mb-5">
                      <div class="flex h-12 w-12 items-center justify-center rounded-3xl bg-primary/10 text-primary font-black text-sm">
                        {`0${index + 1}`}
                      </div>
                      <h3 class="text-2xl font-semibold text-foreground">
                        {step.title}
                      </h3>
                    </div>
                    <p class="text-sm text-muted-foreground leading-relaxed">
                      {step.description}
                    </p>
                    <p class="mt-4 text-sm font-semibold text-foreground">
                      {step.accent}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <ScrollReveal
              animation="slide-up"
              class="rounded-[2.5rem] border border-border/40 bg-background/40 p-8 shadow-2xl"
            >
              <h3 class="text-3xl font-serif font-black text-foreground mb-5">
                Product in motion
              </h3>
              <p class="text-sm text-muted-foreground leading-relaxed mb-8">
                See the engine that powers MOU-Guru’s living agreements. This is
                not a landing page claim — it is the exact experience your
                operations team should feel in the portal.
              </p>
              <SystemShowcase />
            </ScrollReveal>
          </section>

          <section class="rounded-[2.5rem] border border-border/40 bg-gradient-to-br from-primary/5 via-transparent to-transparent p-12 text-center shadow-2xl">
            <h2 class="text-4xl font-serif font-black text-foreground mb-4">
              Ready to make your agreements active?
            </h2>
            <p class="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed mb-8">
              Start with the homepage that clarifies outcomes first, then move
              deeper into the dashboard, partners, and settings with a single
              operational story.
            </p>
            <div class="flex flex-col sm:flex-row justify-center gap-4">
              <a href="/login" class="btn rounded-full px-10 py-4">
                Open the Portal
              </a>
              <a href="/contact" class="btn-outline rounded-full px-10 py-4">
                Request a demo
              </a>
            </div>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
