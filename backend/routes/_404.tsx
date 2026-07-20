import { Head } from "$fresh/runtime.ts";
import ScrollReveal from "../islands/ScrollReveal.tsx";

export default function Error404() {
  return (
    <>
      <Head>
        <meta name="description" content="MOU-Guru platform" />
        <title>PROTOCOL BREACH - 404</title>
      </Head>
      <div class="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-foreground font-sans selection:bg-primary selection:text-primary-foreground relative overflow-hidden">
        {/* Background glow */}
        <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-rose-500/5 rounded-full blur-[150px] pointer-events-none" />

        <div class="relative z-10 max-w-5xl w-full text-center space-y-16">
          {/* Sleek Header */}
          <ScrollReveal animation="slide-up">
            <div class="inline-flex items-center gap-3 bg-rose-500/10 border border-rose-500/20 px-6 py-2.5 rounded-full text-[10px] md:text-xs font-bold uppercase tracking-[0.25em] text-rose-500 mb-8 shadow-[0_0_30px_rgba(244,63,94,0.15)]">
              Error: 0x404
            </div>
            <h1 class="text-6xl md:text-8xl lg:text-9xl font-serif font-black tracking-tight leading-[0.9]">
              Protocol<br />
              <span class="text-transparent bg-clip-text bg-gradient-to-r from-rose-500 to-orange-500">
                Breached
              </span>
            </h1>
          </ScrollReveal>

          <div class="flex flex-col md:flex-row items-center justify-center gap-16 pt-8">
            {/* Abstract Glitch Element */}
            <ScrollReveal
              animation="scale-up"
              delay={200}
              class="relative w-72 h-72"
            >
              <div class="absolute inset-0 bg-rose-500/10 rounded-full animate-pulse blur-2xl" />
              <div class="relative w-full h-full glass-card rounded-full flex flex-col items-center justify-center border-rose-500/30 shadow-[0_0_50px_rgba(244,63,94,0.1)] overflow-hidden">
                <div class="absolute inset-0 border-[4px] border-rose-500/20 rounded-full border-t-rose-500/80 animate-[spin_4s_linear_infinite]" />
                <div class="absolute inset-4 border-[2px] border-orange-500/20 rounded-full border-b-orange-500/80 animate-[spin_6s_linear_infinite_reverse]" />
                <div class="space-y-3 opacity-60">
                  <div class="h-2 bg-foreground/20 w-32 rounded-full mx-auto" />
                  <div class="h-2 bg-rose-500/40 w-48 rounded-full mx-auto animate-pulse" />
                  <div class="h-2 bg-foreground/20 w-24 rounded-full mx-auto" />
                </div>
                <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background/90 backdrop-blur-md px-6 py-2 rounded-full border border-rose-500/50 shadow-2xl">
                  <span class="font-bold tracking-widest uppercase text-xs text-rose-500">
                    Null_Pointer
                  </span>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal
              animation="slide-left"
              delay={400}
              class="text-left space-y-6 max-w-md"
            >
              <h3 class="text-2xl md:text-3xl font-serif font-black text-foreground">
                Node Not Found
              </h3>
              <p class="text-muted-foreground font-bold leading-relaxed">
                The cryptographic path you followed has decoupled from the root
                manifest. This operation has been logged as a null point
                exception in the audit trail.
              </p>
              <div class="pt-6">
                <a
                  href="/dashboard"
                  class="btn-outline rounded-full px-8 py-4 inline-flex items-center gap-3 border-rose-500/30 text-rose-500 hover:bg-rose-500 hover:text-white"
                >
                  Return to Command Center &rarr;
                </a>
              </div>
            </ScrollReveal>
          </div>

          {/* Minimal Footer Log */}
          <ScrollReveal
            animation="fade-in"
            delay={600}
            class="pt-24 opacity-30"
          >
            <p class="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              // System Log: Critical Navigation Failure // Session_ID:{" "}
              {Math.random().toString(36).substring(7).toUpperCase()}
            </p>
          </ScrollReveal>
        </div>
      </div>
    </>
  );
}

{/* aria-label */}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
