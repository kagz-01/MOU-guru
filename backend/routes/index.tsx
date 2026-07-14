import { Handlers, PageProps } from "$fresh/server.ts";
import PublicLayout from "../../frontend/components/PublicLayout.tsx";
import { IconAlert, IconDocument, IconTarget } from "../../frontend/components/Icons.tsx";
import PuterAIDemo from "../../frontend/islands/PuterAIDemo.tsx";

export const handler: Handlers = {
  GET(_, ctx) {
    return ctx.render();
  },
};

export default function Home(_props: PageProps) {
  return (
    <PublicLayout>
      <div class="max-w-7xl mx-auto space-y-32 pb-32 overflow-hidden">
        {/* Cinematic Brutalist Hero Section - 90/10 Asymmetry */}
        <section class="relative pt-20 md:pt-32" id="platform">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-b-8 border-foreground pb-20 relative z-10">
            {/* Left: Typographic Anchor (7 cols) */}
            <div class="lg:col-span-7 space-y-12 animate-slide-up">
              <h1 class="text-6xl md:text-[7rem] leading-[0.85] font-extrabold font-serif tracking-tighter uppercase">
                Zero<br />
                <span class="text-primary">Ambiguity.</span>
              </h1>
              <p class="text-xl md:text-3xl font-serif text-muted-foreground leading-relaxed max-w-2xl">
                The authoritative execution layer for institutional Memoranda of Understanding. 
                Replacing document chaos with deterministic, AI-synthesized protocols.
              </p>
              <div class="flex flex-col sm:flex-row items-start gap-6 pt-4">
                <a
                  href="/signup"
                  class="bg-foreground text-background font-black uppercase tracking-widest px-12 py-6 text-xl transition-all duration-300 hover:bg-primary hover:text-primary-foreground hover:scale-[1.02] active:scale-95 shadow-[8px_8px_0px_0px_var(--tw-shadow-color)] shadow-primary/20"
                >
                  Deploy Framework
                </a>
                <a
                  href="/login"
                  class="btn-outline px-12 py-6 text-xl"
                >
                  System Login
                </a>
              </div>
            </div>

            {/* Right: "Show, Don't Tell" CSS Mockup (5 cols) */}
            <div class="lg:col-span-5 relative h-[500px] w-full hidden lg:block perspective-1000">
              <div class="absolute inset-0 bg-secondary/50 animate-pulse" />
              <div class="absolute inset-4 bg-background border-4 border-foreground shadow-[16px_16px_0px_0px_currentColor] flex flex-col overflow-hidden transform rotate-y-[-10deg] rotate-x-[5deg] hover:rotate-0 transition-transform duration-700">
                {/* Mock Header */}
                <div class="h-12 border-b-4 border-foreground bg-secondary flex items-center px-4 justify-between">
                  <div class="flex gap-2">
                    <div class="w-3 h-3 bg-foreground rounded-full" />
                    <div class="w-3 h-3 bg-muted-foreground rounded-full" />
                  </div>
                  <span class="text-[10px] font-black uppercase tracking-widest">MOU Processing Engine</span>
                </div>
                {/* Mock Body */}
                <div class="flex-1 p-6 space-y-6 relative overflow-hidden">
                  <div class="flex justify-between items-center border-b-2 border-border pb-4">
                    <div class="h-6 w-32 bg-foreground" />
                    <div class="h-6 w-16 bg-primary" />
                  </div>
                  
                  {/* CSS Animated Lines representing extraction */}
                  <div class="space-y-4 relative">
                    <div class="h-4 w-full bg-muted overflow-hidden relative">
                       <div class="absolute inset-y-0 left-0 bg-primary/20 animate-[slideRight_2s_ease-in-out_infinite] w-full" />
                    </div>
                    <div class="h-4 w-5/6 bg-muted overflow-hidden relative">
                       <div class="absolute inset-y-0 left-0 bg-primary/20 animate-[slideRight_2s_ease-in-out_infinite_200ms] w-full" />
                    </div>
                    <div class="h-4 w-4/6 bg-muted overflow-hidden relative">
                       <div class="absolute inset-y-0 left-0 bg-primary/20 animate-[slideRight_2s_ease-in-out_infinite_400ms] w-full" />
                    </div>
                  </div>

                  {/* Mock extraction popups */}
                  <div class="absolute bottom-6 right-6 w-48 bg-background border-2 border-primary p-3 shadow-[4px_4px_0px_0px_var(--tw-shadow-color)] shadow-primary animate-[slideUp_4s_ease-in-out_infinite]">
                    <span class="text-[8px] font-black text-primary uppercase block mb-1">Entity Extracted</span>
                    <div class="h-3 w-full bg-foreground" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pillar Section - Solutions */}
        <section id="solutions" class="space-y-16 pt-12">
          <h2 class="text-5xl font-serif font-black uppercase tracking-tighter text-center">Protocol Pillars</h2>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-0 border-4 border-foreground bg-foreground text-background">
            {[
              {
                title: "AI Synthesis",
                desc: "Context-aware extraction of obligations, liabilities, and milestones from unstructured text via Gemini 1.5.",
                icon: <IconTarget class="w-12 h-12" />,
              },
              {
                title: "Semantic Search",
                desc: "Query your entire institutional network of agreements using natural language and vector similarity.",
                icon: <IconDocument class="w-12 h-12" />,
              },
              {
                title: "Web3 Anchorage",
                desc: "Immutable cryptographic proofs anchored to Polygon. Tamper-evident execution logs.",
                icon: <IconAlert class="w-12 h-12" />,
              },
            ].map((feature, i) => (
              <div
                key={i}
                class={`p-10 space-y-6 hover:bg-background hover:text-foreground transition-colors duration-500 group ${
                  i !== 2 ? "border-b-4 md:border-b-0 md:border-r-4" : ""
                } border-background`}
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <div class="w-16 h-16 flex items-center justify-center opacity-70 group-hover:opacity-100 group-hover:-translate-y-2 transition-transform duration-300">
                  {feature.icon}
                </div>
                <h3 class="text-2xl font-serif font-black uppercase tracking-tighter">
                  {feature.title}
                </h3>
                <p class="font-sans font-bold opacity-80 leading-relaxed text-sm">
                  {feature.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* About Section - Brutalist Slab */}
        <section id="about" class="grid grid-cols-1 md:grid-cols-2 gap-16 items-center pt-12">
           <div class="space-y-8">
             <div class="w-16 h-2 bg-primary" />
             <h2 class="text-5xl md:text-6xl font-serif font-black uppercase tracking-tighter">Our Mandate</h2>
             <p class="text-xl font-bold text-muted-foreground leading-relaxed">
               MOU-Guru was forged from the necessity to eliminate the friction in institutional collaboration. 
               We observed universities and enterprise teams losing track of critical IP agreements, compliance milestones, and renewal clauses due to static document management.
             </p>
             <p class="text-xl font-bold leading-relaxed">
               By merging decentralized identity, cryptographic anchoring, and high-context AI, we deliver absolute certainty.
             </p>
           </div>
           <div class="bg-foreground text-background p-12 border-4 border-primary shadow-[16px_16px_0px_0px_var(--tw-shadow-color)] shadow-primary">
             <div class="text-[120px] font-serif font-black leading-none opacity-20 absolute pointer-events-none">"</div>
             <p class="relative z-10 text-2xl font-serif font-bold italic leading-relaxed pt-8">
               "The transition from static paper to an autonomous protocol isn't just an upgrade. It's a paradigm shift in institutional trust."
             </p>
           </div>
        </section>

        {/* Contact / Final Call to Action */}
        <section id="contact" class="p-16 md:p-24 text-center bg-primary text-primary-foreground border-4 border-foreground shadow-[16px_16px_0px_0px_currentColor] relative overflow-hidden">
          <div class="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-background to-transparent" />
          <div class="space-y-8 max-w-4xl mx-auto relative z-10">
            <h2 class="text-5xl md:text-7xl font-serif font-black uppercase tracking-tighter leading-none">
              Deploy Your <br /> Protocol Today
            </h2>
            <p class="text-xl font-bold opacity-80 max-w-2xl mx-auto uppercase tracking-widest">
              Stop relying on filing cabinets and disjointed emails. Establish a single source of absolute truth.
            </p>
            <div class="pt-8 flex flex-col sm:flex-row justify-center gap-6">
              <a
                href="/signup"
                class="inline-block bg-background text-foreground border-4 border-background hover:bg-transparent hover:text-background font-black uppercase tracking-widest text-xl px-16 py-6 transition-all duration-300 active:scale-95 shadow-[8px_8px_0px_0px_rgba(0,0,0,0.5)]"
              >
                Execute Initialization
              </a>
              <a
                href="mailto:contact@mou-guru.co.ke"
                class="inline-block bg-transparent text-background border-4 border-background hover:bg-background hover:text-foreground font-black uppercase tracking-widest text-xl px-16 py-6 transition-all duration-300"
              >
                Contact Command
              </a>
            </div>
          </div>
        </section>
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes slideRight {
          0% { transform: translateX(-100%); }
          50% { transform: translateX(0); }
          100% { transform: translateX(100%); }
        }
      `}} />
    </PublicLayout>
  );
}

