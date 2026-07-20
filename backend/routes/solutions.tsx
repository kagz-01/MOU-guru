import { Handlers, PageProps } from "$fresh/server.ts";
import PublicLayout from "../components/PublicLayout.tsx";
import ScrollReveal from "../islands/ScrollReveal.tsx";
import SolutionsCarousel from "../islands/SolutionsCarousel.tsx";

export const handler: Handlers = {
  GET(_, ctx) {
    return ctx.render();
  },
};

export default function Solutions(_props: PageProps) {
  return (
    <PublicLayout>
      <div class="relative min-h-screen bg-background pb-20 overflow-hidden">
        {/* Background glow */}
        <div class="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-[400px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />

        <div class="relative z-10 w-full px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 pt-32 pb-24">
          {/* Header */}
          <ScrollReveal
            animation="slide-up"
            class="text-center space-y-8 mb-24 max-w-4xl mx-auto"
          >
            <div class="inline-flex items-center gap-3 bg-primary/10 border border-primary/20 px-6 py-2.5 rounded-full text-[10px] md:text-xs font-bold uppercase tracking-[0.25em] text-primary">
              Use Cases
            </div>
            <h1 class="text-6xl md:text-7xl font-serif font-black text-foreground tracking-tight leading-[1.1]">
              Solutions &{" "}
              <span class="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">
                Services
              </span>
            </h1>
            <h3 class="text-xl md:text-2xl font-serif text-muted-foreground font-medium max-w-2xl mx-auto">
              Tailored Protocol Intelligence for High-Stakes Environments
            </h3>
          </ScrollReveal>

          {/* Solution Carousel */}
          <ScrollReveal
            animation="scale-up"
            delay={200}
            class="max-w-7xl mx-auto mb-32"
          >
            <SolutionsCarousel />
          </ScrollReveal>

          <ScrollReveal
            animation="slide-up"
            delay={100}
            class="mt-20 glass-card p-12 rounded-[2.5rem] flex flex-col md:flex-row items-center justify-between gap-8 border border-primary/20 bg-gradient-to-r from-primary/5 to-transparent max-w-6xl mx-auto"
          >
            <div>
              <span class="text-xs font-bold uppercase tracking-widest text-primary">
                Next Step
              </span>
              <h3 class="text-3xl font-serif font-black mt-3 text-foreground">
                Not sure which solution fits your needs?
              </h3>
              <p class="text-muted-foreground font-bold mt-3 text-base">
                Our team will assess your agreement portfolio and recommend the
                right deployment architecture.
              </p>
            </div>
            <a
              href="/contact"
              class="btn rounded-full px-12 py-5 shrink-0 shadow-xl shadow-primary/20"
            >
              Talk to an Expert
            </a>
          </ScrollReveal>
        </div>
      </div>
    </PublicLayout>
  );
}

{/* aria-label */}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
