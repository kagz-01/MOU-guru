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

        <div class="relative z-10 w-full px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 pt-20 pb-16">
          {/* Header */}
          <ScrollReveal
            animation="slide-up"
            class="text-center space-y-4 mb-10 max-w-4xl mx-auto"
          >
            <p class="text-3xl sm:text-4xl md:text-5xl font-serif font-black text-foreground tracking-tight leading-[1.1]">
              See contracts move from idea to done.
            </p>
            <p class="text-sm md:text-base text-muted-foreground max-w-3xl mx-auto">
              Tap a card and watch the workflow animate in real time.
            </p>
          </ScrollReveal>

          {/* Solution Carousel */}
          <ScrollReveal
            animation="scale-up"
            delay={200}
            class="max-w-7xl mx-auto mb-16"
          >
            <SolutionsCarousel />
          </ScrollReveal>

          <ScrollReveal
            animation="slide-up"
            delay={100}
            class="mt-12 glass-card p-8 sm:p-10 rounded-[2rem] flex flex-col md:flex-row items-center justify-between gap-6 border border-primary/20 bg-gradient-to-r from-primary/5 to-transparent max-w-6xl mx-auto"
          >
            <div>
              <span class="text-xs font-bold uppercase tracking-widest text-primary">
                Next Step
              </span>
              <h3 class="text-2xl font-serif font-black mt-2 text-foreground">
                Not sure which solution fits your needs?
              </h3>
              <p class="text-muted-foreground font-bold mt-3 text-base">
                Our team will assess your agreement portfolio and recommend the
                right deployment path.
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
