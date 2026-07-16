import { Handlers, PageProps } from "$fresh/server.ts";
import PublicLayout from "../components/PublicLayout.tsx";
import { IconAlert, IconDocument, IconTarget } from "../components/Icons.tsx";

export const handler: Handlers = {
  GET(_, ctx) {
    return ctx.render();
  },
};

export default function Home(_props: PageProps) {
  return (
    <PublicLayout>
      <div class="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.9),_transparent_40%)]">
        <div class="absolute inset-0 bg-[linear-gradient(120deg,rgba(15,23,42,0.03)_0%,transparent_35%,rgba(15,23,42,0.03)_100%)] pointer-events-none" />
        <div class="relative z-10 max-w-7xl mx-auto space-y-32 pb-32 overflow-hidden px-4 sm:px-6 lg:px-8">
          {/* Cinematic Hero Section */}
          <section class="relative pt-20 md:pt-32" id="platform">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-b-8 border-foreground pb-20 relative z-10 rounded-3xl bg-background/70 p-6 sm:p-8 lg:p-10 shadow-[12px_12px_0px_0px_rgba(15,23,42,0.12)]">
              {/* Left: Brand Identity (7 cols) */}
              <div class="lg:col-span-7 space-y-12 animate-slide-up">
                <div class="flex items-center gap-6">
                  <img
                    src="/logo.png"
                    alt="MOU-Guru Logo"
                    class="w-24 h-24 md:w-32 md:h-32 object-contain"
                  />
                  <h1 class="text-6xl md:text-[5rem] leading-[0.85] font-extrabold font-serif tracking-tighter uppercase">
                    MOU-<span class="text-primary">Guru</span>
                  </h1>
                </div>
                <div class="inline-flex items-center gap-3 border-2 border-primary px-4 py-2 text-[10px] font-black uppercase tracking-[0.35em] text-primary">
                  <span class="h-2 w-2 rounded-full bg-primary" />
                  Autonomous Protocol Intelligence
                </div>
                <h2 class="text-2xl md:text-4xl font-black uppercase tracking-widest text-foreground leading-tight">
                  The Autonomous Engine for Institutional Partnerships.
                </h2>
                <p class="text-xl font-serif text-muted-foreground leading-relaxed max-w-2xl">
                  Transforming static PDFs into dynamic, AI-managed protocols.
                  We bring an autonomous operations center to your legal and
                  partnership teams, ensuring your institutional promises are
                  always kept.
                </p>
                <div class="flex flex-col sm:flex-row items-start gap-6 pt-4">
                  <a
                    href="/signup"
                    class="bg-primary text-primary-foreground font-black uppercase tracking-widest px-12 py-6 text-xl transition-all duration-300 hover:bg-transparent hover:text-primary hover:border-4 hover:border-primary active:scale-95 shadow-[8px_8px_0px_0px_var(--tw-shadow-color)] shadow-primary/20 border-4 border-primary"
                  >
                    Deploy Framework
                  </a>
                  <a
                    href="/login"
                    class="btn-outline border-4 border-foreground px-12 py-6 text-xl font-black uppercase tracking-widest hover:bg-foreground hover:text-background transition-colors"
                  >
                    Command Center
                  </a>
                </div>
              </div>

              {/* Right: Abstract UI Mockup (5 cols) */}
              <div class="lg:col-span-5 relative h-[500px] w-full hidden lg:block perspective-1000">
                <div class="absolute inset-0 bg-primary/10 animate-pulse rounded-full blur-[100px]" />
                <div class="absolute inset-4 bg-background border-4 border-primary shadow-[16px_16px_0px_0px_currentColor] shadow-primary flex flex-col overflow-hidden transform rotate-y-[-10deg] rotate-x-[5deg] hover:rotate-0 transition-transform duration-700">
                  <div class="h-12 border-b-4 border-primary bg-primary/10 flex items-center px-4 justify-between">
                    <div class="flex gap-2">
                      <div class="w-3 h-3 bg-primary rounded-full" />
                      <div class="w-3 h-3 bg-primary/50 rounded-full" />
                    </div>
                    <span class="text-[10px] font-black uppercase tracking-widest text-primary">
                      MOU-GAE Engine Active
                    </span>
                  </div>
                  <div class="flex-1 p-6 space-y-8 relative overflow-hidden">
                    <div class="space-y-2">
                      <div class="h-4 w-1/3 bg-muted-foreground/30" />
                      <div class="text-2xl font-black uppercase tracking-widest">
                        Scanning Agreement...
                      </div>
                    </div>

                    <div class="space-y-4">
                      <div class="h-4 w-full bg-muted overflow-hidden relative">
                        <div class="absolute inset-y-0 left-0 bg-primary/50 animate-[slideRight_2s_ease-in-out_infinite] w-full" />
                      </div>
                      <div class="h-4 w-5/6 bg-muted overflow-hidden relative">
                        <div class="absolute inset-y-0 left-0 bg-primary/40 animate-[slideRight_2s_ease-in-out_infinite_200ms] w-full" />
                      </div>
                      <div class="h-4 w-4/6 bg-muted overflow-hidden relative">
                        <div class="absolute inset-y-0 left-0 bg-primary/30 animate-[slideRight_2s_ease-in-out_infinite_400ms] w-full" />
                      </div>
                    </div>

                    <div class="absolute bottom-6 right-6 w-48 bg-background border-2 border-primary p-4 shadow-[4px_4px_0px_0px_var(--tw-shadow-color)] shadow-primary animate-[slideUp_4s_ease-in-out_infinite]">
                      <span class="text-[10px] font-black text-primary uppercase block mb-2">
                        Obligation Extracted
                      </span>
                      <div class="h-2 w-full bg-foreground mb-2" />
                      <div class="h-2 w-2/3 bg-foreground" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Mission & Vision Section */}
          <section
            id="vision"
            class="grid grid-cols-1 md:grid-cols-2 gap-8 pt-12"
          >
            <div class="border-4 border-foreground p-12 hover:bg-foreground hover:text-background transition-colors duration-500 group rounded-[2rem]">
              <h2 class="text-4xl font-serif font-black uppercase tracking-tighter mb-6">
                Our Mission
              </h2>
              <p class="text-xl font-bold leading-relaxed opacity-80 group-hover:opacity-100">
                To eradicate ambiguity in institutional agreements by
                transforming static legal documents into dynamic, AI-managed
                protocols that ensure absolute compliance and execution.
              </p>
            </div>
            <div class="border-4 border-primary bg-primary/5 p-12 hover:bg-primary hover:text-primary-foreground transition-colors duration-500 group rounded-[2rem]">
              <h2 class="text-4xl font-serif font-black uppercase tracking-tighter mb-6">
                Our Vision
              </h2>
              <p class="text-xl font-bold leading-relaxed opacity-80 group-hover:opacity-100">
                To become the definitive trust layer for B2B and government
                partnerships across Africa and beyond, where every MOU is
                actively monitored and enforced by autonomous intelligence.
              </p>
            </div>
          </section>

          {/* Our Story Section */}
          <section
            id="story"
            class="grid grid-cols-1 md:grid-cols-2 gap-16 items-center pt-12"
          >
            <div class="space-y-8">
              <div class="w-16 h-2 bg-primary" />
              <h2 class="text-5xl md:text-6xl font-serif font-black uppercase tracking-tighter">
                Our Story
              </h2>
              <p class="text-xl font-bold text-muted-foreground leading-relaxed">
                We witnessed countless high-stakes partnerships fail not because
                of ill intent, but because of administrative chaos. Static PDFs
                get signed, filed away, and forgotten.
              </p>
              <p class="text-xl font-bold leading-relaxed">
                We built MOU-Guru to change that. We bring an autonomous
                operations center to your legal and partnership teams—an AI
                engine that reads, understands, tracks, and enforces every
                obligation.
              </p>
            </div>
            <div class="bg-foreground text-background p-12 border-4 border-primary shadow-[16px_16px_0px_0px_var(--tw-shadow-color)] shadow-primary relative">
              <div class="text-[120px] font-serif font-black leading-none text-primary/20 absolute -top-10 left-4 pointer-events-none">
                "
              </div>
              <p class="relative z-10 text-2xl font-serif font-bold italic leading-relaxed pt-8">
                "The transition from static paper to an autonomous protocol
                isn't just an upgrade. It's a paradigm shift in institutional
                trust."
              </p>
            </div>
          </section>

          {/* Pillar Section - Solutions */}
          <section id="solutions" class="space-y-16 pt-12">
            <h2 class="text-5xl font-serif font-black uppercase tracking-tighter text-center">
              What We Bring
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-0 border-4 border-foreground bg-foreground text-background rounded-[2rem] overflow-hidden">
              {[
                {
                  title: "AI Synthesis",
                  desc:
                    "Context-aware extraction of obligations, liabilities, and milestones from unstructured text via advanced LLMs.",
                  icon: <IconTarget class="w-12 h-12 text-primary" />,
                },
                {
                  title: "Semantic Search",
                  desc:
                    "Query your entire institutional network of agreements using natural language and vector similarity.",
                  icon: <IconDocument class="w-12 h-12 text-primary" />,
                },
                {
                  title: "Multi-Tenant Isolation",
                  desc:
                    "Military-grade data isolation ensuring your institutional data remains exclusively yours, secured by RLS.",
                  icon: <IconAlert class="w-12 h-12 text-primary" />,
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

          {/* Contact / Final Call to Action */}
          <section
            id="contact"
            class="p-16 md:p-24 text-center bg-primary text-primary-foreground border-4 border-foreground shadow-[16px_16px_0px_0px_currentColor] relative overflow-hidden"
          >
            <div class="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-background to-transparent" />
            <div class="space-y-8 max-w-4xl mx-auto relative z-10">
              <h2 class="text-5xl md:text-7xl font-serif font-black uppercase tracking-tighter leading-none">
                Initialize Your <br /> Operations Center
              </h2>
              <p class="text-xl font-bold opacity-80 max-w-2xl mx-auto uppercase tracking-widest">
                Stop relying on filing cabinets and disjointed emails. Establish
                a single source of absolute truth.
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
      </div>

      <style
        dangerouslySetInnerHTML={{
          __html: `
        @keyframes slideRight {
          0% { transform: translateX(-100%); }
          50% { transform: translateX(0); }
          100% { transform: translateX(100%); }
        }
      `,
        }}
      />
    </PublicLayout>
  );
}
