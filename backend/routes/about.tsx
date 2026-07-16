import { Handlers, PageProps } from "$fresh/server.ts";
import PublicLayout from "../components/PublicLayout.tsx";

export const handler: Handlers = {
  GET(_, ctx) {
    return ctx.render();
  },
};

export default function About(_props: PageProps) {
  return (
    <PublicLayout>
      <div class="relative min-h-screen bg-background pb-20">
        {/* Background glow */}
        <div class="absolute top-0 right-0 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[120px] pointer-events-none translate-x-1/2 -translate-y-1/2" />
        
        <div class="relative z-10 max-w-4xl mx-auto px-8 pt-32 space-y-24">
          
          {/* Header */}
          <div class="text-left space-y-6">
            <h1 class="text-5xl md:text-7xl font-serif font-black text-foreground tracking-tighter">
              The Post-SaaS<br />Paradigm Shift
            </h1>
            <h3 class="text-xl md:text-2xl font-serif text-primary italic border-l-4 border-primary pl-6">
              Why we engineered MOU-Guru
            </h3>
          </div>

          <div class="space-y-24">
            {/* The Administrative Abyss */}
            <div class="glass-card p-12 hover:-translate-y-2 transition-transform duration-500">
              <h2 class="text-3xl font-serif font-black uppercase tracking-wide mb-6 text-foreground">
                The Administrative Abyss
              </h2>
              <div class="space-y-6 text-lg font-bold leading-relaxed text-muted-foreground">
                <p>
                  For decades, B2B software has functioned essentially as digital filing cabinets. Humans input data, humans read dashboards, and humans take action. 
                </p>
                <p>
                  In high-stakes partnerships, this reliance on human memory leads to what we call the <strong>"Administrative Abyss"</strong>—where signed agreements are filed away, forgotten, and ultimately breached not out of malice, but out of sheer organizational entropy.
                </p>
              </div>
            </div>

            {/* The Autonomous Engine */}
            <div class="glass-card p-12 border border-primary/20 bg-primary/5 hover:-translate-y-2 transition-transform duration-500">
              <h2 class="text-3xl font-serif font-black uppercase tracking-wide mb-6 text-foreground">
                The Autonomous Engine
              </h2>
              <div class="space-y-6 text-lg font-bold leading-relaxed text-muted-foreground">
                <p>
                  We realized that the next generation of enterprise software shouldn't just <em>store</em> your agreements; it should <em>execute</em> them. 
                </p>
                <p>
                  We built the <strong>MOU-GAE (General Autonomous Engine)</strong> to act as a tireless, mathematically precise member of your legal and operations team. It reads PDFs, extracts every obligation, maps dependencies, and autonomously monitors deadlines across your entire institutional network.
                </p>
              </div>
            </div>

            {/* Our Commitment */}
            <div class="glass-card p-12 hover:-translate-y-2 transition-transform duration-500">
              <h2 class="text-3xl font-serif font-black uppercase tracking-wide mb-6 text-foreground">
                Our Commitment
              </h2>
              <div class="space-y-6 text-lg font-bold leading-relaxed text-muted-foreground">
                <p>
                  By combining advanced natural language processing with immutable cryptographic anchoring, we are building the definitive trust layer for institutional partnerships in Africa and beyond.
                </p>
                <p class="text-xl text-primary font-serif italic border-l-4 border-primary pl-6 mt-8">
                  "We don't just want to make contract management easier; we want to make contract breaches mathematically impossible."
                </p>
              </div>
            </div>
          </div>

          <div class="glass-card p-10 flex flex-col md:flex-row items-center justify-between gap-8 border border-primary/20 bg-primary/5">
            <div>
              <span class="text-xs font-bold uppercase tracking-widest text-primary">What We Offer</span>
              <h3 class="text-2xl font-serif font-black mt-2 text-foreground">See how we serve your sector.</h3>
              <p class="text-muted-foreground font-bold mt-2 text-sm">Government, enterprise, and NGO solutions built on the same autonomous foundation.</p>
            </div>
            <a href="/solutions" class="btn rounded-full px-10 py-4 shrink-0">
              View Solutions &rarr;
            </a>
          </div>

        </div>
      </div>
    </PublicLayout>
  );
}
