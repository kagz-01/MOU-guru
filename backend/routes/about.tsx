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
        {/* Background glow */}
        <div class="absolute top-0 right-0 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[120px] pointer-events-none translate-x-1/2 -translate-y-1/2" />

        <div class="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12 pt-32 space-y-24">
          {/* Header */}
          <ScrollReveal animation="slide-up" class="text-left space-y-8">
            <div class="inline-flex items-center gap-3 bg-primary/10 border border-primary/20 px-6 py-2.5 rounded-full text-[10px] md:text-xs font-bold uppercase tracking-[0.25em] text-primary">
              Our Story
            </div>
            <h1 class="text-5xl md:text-7xl lg:text-8xl font-serif font-black text-foreground tracking-tight leading-[1.1]">
              The Post-SaaS<br />
              <span class="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">
                Paradigm Shift
              </span>
            </h1>
            <h3 class="text-xl md:text-2xl font-serif text-muted-foreground italic border-l-4 border-primary pl-6 font-medium max-w-2xl">
              Why we engineered MOU-Guru to be an autonomous engine, not just a
              digital filing cabinet.
            </h3>
          </ScrollReveal>

          <div class="space-y-32">
            {/* The Administrative Abyss */}
            <ScrollReveal
              animation="slide-right"
              class="grid grid-cols-1 md:grid-cols-2 gap-12 items-center"
            >
              <div class="space-y-6">
                <h2 class="text-3xl md:text-4xl font-serif font-black uppercase tracking-wide text-foreground">
                  The Administrative Abyss
                </h2>
                <div class="space-y-6 text-lg font-bold leading-relaxed text-muted-foreground">
                  <p>
                    For decades, B2B software has functioned essentially as
                    digital filing cabinets. Humans input data, humans read
                    dashboards, and humans take action.
                  </p>
                  <p>
                    In high-stakes partnerships, this reliance on human memory
                    leads to what we call the{" "}
                    <strong>"Administrative Abyss"</strong>—where signed
                    agreements are filed away, forgotten, and ultimately
                    breached not out of malice, but out of sheer organizational
                    entropy.
                  </p>
                </div>
              </div>
              <div class="relative h-[400px] w-full glass-card rounded-[2rem] p-8 flex items-center justify-center border-border/5 shadow-2xl">
                <div class="w-full max-w-xs space-y-4 opacity-50 grayscale mix-blend-luminosity">
                  <div class="h-12 w-full bg-muted/50 rounded-lg" />
                  <div class="h-12 w-full bg-muted/50 rounded-lg" />
                  <div class="h-12 w-full bg-muted/50 rounded-lg" />
                  <div class="h-12 w-full bg-muted/50 rounded-lg" />
                  <div class="h-12 w-full bg-muted/50 rounded-lg" />
                </div>
                <div class="absolute inset-0 bg-gradient-to-b from-transparent to-background/90 rounded-[2rem]" />
                <div class="absolute bottom-12 text-foreground font-black tracking-widest uppercase text-xl">
                  Lost in the Abyss
                </div>
              </div>
            </ScrollReveal>

            {/* The Autonomous Engine */}
            <ScrollReveal
              animation="slide-left"
              class="grid grid-cols-1 md:grid-cols-2 gap-12 items-center"
            >
              <div class="relative h-[400px] w-full glass-card rounded-[2rem] p-8 flex items-center justify-center border-primary/20 bg-primary/5 shadow-[0_0_50px_rgba(16,185,129,0.05)] order-2 md:order-1">
                <div class="relative w-48 h-48">
                  <div class="absolute inset-0 border border-primary/40 rounded-full animate-[spin_10s_linear_infinite]" />
                  <div class="absolute inset-4 border border-accent/40 rounded-full animate-[spin_15s_linear_infinite_reverse]" />
                  <div class="absolute inset-8 bg-primary/20 rounded-full animate-pulse flex items-center justify-center">
                    <span class="text-primary font-black uppercase tracking-widest text-xs">
                      MOU-GAE
                    </span>
                  </div>
                </div>
              </div>
              <div class="space-y-6 order-1 md:order-2">
                <h2 class="text-3xl md:text-4xl font-serif font-black uppercase tracking-wide text-foreground">
                  The Autonomous Engine
                </h2>
                <div class="space-y-6 text-lg font-bold leading-relaxed text-muted-foreground">
                  <p>
                    We realized that the next generation of enterprise software
                    shouldn't just <em>store</em> your agreements; it should
                    {" "}
                    <em>execute</em> them.
                  </p>
                  <p>
                    We built the{" "}
                    <strong>MOU-GAE (General Autonomous Engine)</strong>{" "}
                    to act as a tireless, mathematically precise member of your
                    legal and operations team. It reads PDFs, extracts every
                    obligation, maps dependencies, and autonomously monitors
                    deadlines across your entire institutional network.
                  </p>
                </div>
              </div>
            </ScrollReveal>

            {/* Our Commitment */}
            <ScrollReveal
              animation="slide-up"
              class="glass-card p-12 md:p-16 rounded-[2.5rem] border-border/5 text-center max-w-4xl mx-auto shadow-2xl"
            >
              <h2 class="text-3xl md:text-4xl font-serif font-black uppercase tracking-wide mb-8 text-foreground">
                Our Commitment
              </h2>
              <div class="space-y-8 text-lg font-bold leading-relaxed text-muted-foreground">
                <p>
                  By combining advanced natural language processing with
                  immutable cryptographic anchoring, we are building the
                  definitive trust layer for institutional partnerships.
                </p>
                <div class="p-8 border border-primary/20 bg-primary/5 rounded-2xl relative">
                  <span class="absolute -top-4 -left-2 text-6xl text-primary/30 font-serif">
                    "
                  </span>
                  <p class="text-2xl text-foreground font-serif italic relative z-10 leading-snug">
                    We don't just want to make contract management easier; we
                    want to make contract breaches mathematically impossible.
                  </p>
                </div>
              </div>
            </ScrollReveal>
          </div>

          <ScrollReveal
            animation="scale-up"
            delay={200}
            class="mt-24 glass-card p-12 rounded-[2.5rem] flex flex-col md:flex-row items-center justify-between gap-8 border border-primary/20 bg-gradient-to-r from-primary/5 to-transparent"
          >
            <div>
              <span class="text-xs font-bold uppercase tracking-widest text-primary">
                What We Offer
              </span>
              <h3 class="text-3xl font-serif font-black mt-3 text-foreground">
                See how we serve your sector.
              </h3>
              <p class="text-muted-foreground font-bold mt-3 text-base">
                Government, enterprise, and NGO solutions built on the same
                autonomous foundation.
              </p>
            </div>
            <a
              href="/solutions"
              class="btn rounded-full px-12 py-5 shrink-0 shadow-xl shadow-primary/20"
            >
              View Solutions
            </a>
          </ScrollReveal>
        </div>
      </div>
    </PublicLayout>
  );
}

{/* aria-label */}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
