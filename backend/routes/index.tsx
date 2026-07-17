import { Handlers, PageProps } from "$fresh/server.ts";
import PublicLayout from "../components/PublicLayout.tsx";
import { IconDocument, IconHandshake, IconTarget } from "../components/Icons.tsx";
import ScrollReveal from "../islands/ScrollReveal.tsx";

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
          
          {/* 1. Cinematic Hero Section */}
          <section class="relative pt-32 md:pt-48 pb-16 flex flex-col items-center justify-center text-center min-h-[90vh]" id="platform">
            <ScrollReveal animation="slide-up" delay={100} class="space-y-8 max-w-4xl mx-auto flex flex-col items-center">
              <div class="inline-flex items-center gap-3 bg-primary/10 border border-primary/20 px-6 py-2.5 rounded-full text-[10px] md:text-xs font-bold uppercase tracking-[0.25em] text-primary">
                <span class="h-2 w-2 rounded-full bg-primary animate-pulse shadow-[0_0_10px_var(--primary)]" />
                Autonomous Protocol Intelligence
              </div>
              
              <h2 class="text-6xl md:text-7xl lg:text-8xl font-serif font-black leading-[1.1] tracking-tight">
                Trust, <br class="md:hidden" />
                <span class="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">
                  Engineered.
                </span>
              </h2>
              
              <p class="text-xl md:text-2xl font-serif text-muted-foreground leading-relaxed max-w-2xl font-medium">
                Transform static agreements into living, self-executing protocols. We bring an autonomous operations center to your institutional partnerships.
              </p>
              
              <div class="flex flex-col sm:flex-row items-center gap-6 pt-8">
                <a href="/contact" class="btn rounded-full px-12 py-5 text-sm">
                  Initialize Protocol
                </a>
                <a href="/solutions" class="group flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors">
                  Explore Architecture 
                  <svg class="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </a>
              </div>
            </ScrollReveal>

            {/* Abstract Hero Visual (The Core) */}
            <ScrollReveal animation="scale-up" delay={400} duration={1000} class="w-full max-w-5xl mx-auto mt-24 relative perspective-1000">
              <div class="absolute inset-0 bg-primary/20 animate-pulse rounded-full blur-[100px]" />
              <div class="relative h-[400px] md:h-[500px] w-full glass-card border border-white/10 dark:border-white/5 rounded-[2.5rem] flex flex-col overflow-hidden shadow-2xl">
                {/* Visual Header */}
                <div class="h-14 border-b border-white/5 bg-black/10 backdrop-blur-md flex items-center px-6 justify-between">
                  <div class="flex gap-2.5">
                    <div class="w-3.5 h-3.5 bg-rose-500/80 rounded-full" />
                    <div class="w-3.5 h-3.5 bg-amber-500/80 rounded-full" />
                    <div class="w-3.5 h-3.5 bg-emerald-500/80 rounded-full" />
                  </div>
                  <span class="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">MOU-GAE Core</span>
                </div>
                {/* Visual Body - Animated Nodes */}
                <div class="flex-1 relative overflow-hidden flex items-center justify-center p-8">
                  <div class="absolute w-[200%] h-[200%] animate-[spin_60s_linear_infinite]">
                    <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] border border-primary/20 rounded-full" />
                    <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[450px] h-[450px] border border-accent/20 rounded-full border-dashed" />
                  </div>
                  <div class="z-10 text-center space-y-6">
                    <div class="w-24 h-24 mx-auto rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center shadow-[0_0_30px_var(--primary)] animate-pulse">
                      <IconTarget class="w-10 h-10 text-primary" />
                    </div>
                    <div class="space-y-2">
                      <div class="h-2 w-32 bg-primary/40 rounded-full mx-auto" />
                      <div class="h-2 w-48 bg-muted-foreground/30 rounded-full mx-auto" />
                    </div>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </section>

          {/* 2. Zigzag Feature Flow */}
          <section class="space-y-32 pt-16">
            
            {/* Feature 1: Protocol (Image Left, Text Right) */}
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              <ScrollReveal animation="slide-right" class="relative h-[400px] w-full order-2 lg:order-1">
                <div class="absolute inset-0 bg-primary/5 rounded-[2rem] transform -rotate-3" />
                <div class="absolute inset-0 glass-card rounded-[2rem] p-8 flex flex-col justify-center items-center shadow-xl">
                  <div class="w-full space-y-6">
                    <div class="flex items-center gap-4 p-4 border border-border/50 rounded-xl bg-background/50">
                      <div class="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                        <IconDocument class="w-5 h-5 text-primary" />
                      </div>
                      <div class="flex-1 space-y-2">
                        <div class="h-2 w-full bg-muted rounded-full" />
                        <div class="h-2 w-2/3 bg-muted rounded-full" />
                      </div>
                    </div>
                    <div class="flex items-center gap-4 p-4 border border-primary/30 rounded-xl bg-primary/5 transform translate-x-4 shadow-[0_0_15px_var(--primary)]">
                      <div class="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">AI</div>
                      <div class="flex-1 space-y-2">
                        <div class="h-2 w-3/4 bg-primary/50 rounded-full" />
                        <div class="h-2 w-1/2 bg-primary/30 rounded-full" />
                      </div>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
              <ScrollReveal animation="slide-left" class="space-y-6 order-1 lg:order-2">
                <div class="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-6">
                  <span class="text-xl font-black text-primary">01</span>
                </div>
                <h3 class="text-4xl md:text-5xl font-serif font-black tracking-tight text-foreground">
                  The Autonomous<br/>Transformation
                </h3>
                <p class="text-lg font-bold text-muted-foreground leading-relaxed">
                  We don’t store documents; we activate them. MOU-Guru transforms static legal PDFs into living, breathing protocols. Our proprietary AI engine continuously monitors deadlines, dependencies, and deliverables without human intervention.
                </p>
              </ScrollReveal>
            </div>

            {/* Feature 2: Precision (Text Left, Image Right) */}
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              <ScrollReveal animation="slide-right" class="space-y-6">
                <div class="w-12 h-12 bg-accent/10 rounded-full flex items-center justify-center mb-6">
                  <span class="text-xl font-black text-accent">02</span>
                </div>
                <h3 class="text-4xl md:text-5xl font-serif font-black tracking-tight text-foreground">
                  Cryptographic<br/>Accountability
                </h3>
                <p class="text-lg font-bold text-muted-foreground leading-relaxed">
                  Ambiguity is the enemy of enterprise partnerships. Every extracted obligation is immutably anchored to the blockchain, providing a mathematically undeniable trail of who promised what, and when it is due. Flawless execution, zero disputes.
                </p>
              </ScrollReveal>
              <ScrollReveal animation="slide-left" class="relative h-[400px] w-full">
                <div class="absolute inset-0 bg-accent/5 rounded-[2rem] transform rotate-3" />
                <div class="absolute inset-0 glass-card rounded-[2rem] p-8 flex flex-col justify-center items-center shadow-xl border-accent/20">
                  <div class="w-48 h-48 relative">
                    <svg class="w-full h-full animate-[spin_10s_linear_infinite]" viewBox="0 0 100 100">
                      <polygon points="50,5 90,25 90,75 50,95 10,75 10,25" fill="none" stroke="currentColor" stroke-width="2" class="text-accent/30" />
                      <polygon points="50,15 80,30 80,70 50,85 20,70 20,30" fill="none" stroke="currentColor" stroke-width="2" class="text-accent/60" />
                      <circle cx="50" cy="50" r="15" fill="currentColor" class="text-accent shadow-[0_0_20px_var(--accent)]" />
                    </svg>
                  </div>
                </div>
              </ScrollReveal>
            </div>

            {/* Feature 3: Partnership (Image Left, Text Right) */}
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              <ScrollReveal animation="slide-right" class="relative h-[400px] w-full order-2 lg:order-1">
                <div class="absolute inset-0 bg-emerald-500/5 rounded-[2rem] transform -rotate-3" />
                <div class="absolute inset-0 glass-card rounded-[2rem] p-8 flex flex-col justify-center items-center shadow-xl border-emerald-500/20">
                  <div class="w-full h-full relative flex items-center justify-center">
                    <div class="absolute inset-0 flex items-center justify-center gap-12">
                      <div class="w-24 h-24 rounded-full border-2 border-emerald-500/40 border-dashed animate-[spin_8s_linear_infinite]" />
                      <div class="w-24 h-24 rounded-full border-2 border-primary/40 border-dashed animate-[spin_8s_linear_infinite_reverse]" />
                    </div>
                    <div class="absolute inset-0 flex items-center justify-center">
                      <div class="h-2 w-32 bg-gradient-to-r from-emerald-500/50 to-primary/50 blur-sm" />
                    </div>
                    <div class="z-10 bg-background/80 backdrop-blur-md px-6 py-3 rounded-full border border-white/10 font-bold tracking-widest uppercase text-xs shadow-2xl">
                      <span class="text-emerald-500">Trust</span> <span class="text-muted-foreground mx-2">Established</span>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
              <ScrollReveal animation="slide-left" class="space-y-6 order-1 lg:order-2">
                <div class="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center mb-6">
                  <span class="text-xl font-black text-emerald-500">03</span>
                </div>
                <h3 class="text-4xl md:text-5xl font-serif font-black tracking-tight text-foreground">
                  The Ultimate<br/>Trust Layer
                </h3>
                <p class="text-lg font-bold text-muted-foreground leading-relaxed">
                  Whether you are a government entity managing cross-border mandates or a B2B enterprise securing your supply chain, MOU-Guru serves as your ultimate trust layer. We ensure that institutional promises are not just made, but met.
                </p>
              </ScrollReveal>
            </div>

          </section>

          {/* Cross-page connector */}
          <section class="pt-16">
            <ScrollReveal animation="slide-up">
              <div class="glass-card p-12 md:p-16 rounded-[2.5rem] text-center max-w-4xl mx-auto space-y-8 bg-gradient-to-b from-primary/5 to-transparent border-primary/20">
                <h3 class="text-3xl md:text-4xl font-serif font-black">
                  Ready to deploy the post-SaaS paradigm?
                </h3>
                <p class="text-lg text-muted-foreground font-bold max-w-2xl mx-auto">
                  Discover why we believe the next generation of enterprise software shouldn’t just store agreements — it should execute them.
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
