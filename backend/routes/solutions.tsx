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
      <div class="bg-background text-foreground space-y-0">

        {/* ─────────────────────────────────────────────────────────────
          SECTION 1 · THE HOOK
          Message: "Every agreement workflow has a breaking point."
          Land the visitor in a specific situation they recognize.
        ──────────────────────────────────────────────────────────────── */}
        <section class="pt-16 pb-12">
          <ScrollReveal animation="slide-up">
            <div class="grid lg:grid-cols-2 gap-10 items-center">
              <div class="space-y-6">
                <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-[0.22em]">
                  <span class="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  Solutions
                </div>
                <h1 class="text-5xl sm:text-6xl font-serif font-black leading-[1.05] tracking-tight text-foreground">
                  Every agreement<br />
                  breaks the same<br />
                  <span class="text-primary">three ways.</span>
                </h1>
                <p class="text-lg text-muted-foreground leading-8 max-w-lg">
                  It gets lost. It stalls. It becomes impossible to prove.
                  MOU-Guru is built to prevent all three — across every
                  type of institutional agreement.
                </p>
              </div>

              {/* Right: Three failure modes as stat cards */}
              <div class="grid grid-cols-1 gap-4">
                {[
                  {
                    icon: "📨",
                    label: "It gets lost",
                    body: "The signed PDF lives in someone's downloads. The follow-up email was never sent. Nothing is tracked.",
                    color: "border-rose-500/20 bg-rose-500/5 text-rose-400",
                  },
                  {
                    icon: "⏳",
                    label: "It stalls",
                    body: "Approvals sit in inboxes. Negotiations happen on WhatsApp. The deadline passes without anyone noticing.",
                    color: "border-amber-500/20 bg-amber-500/5 text-amber-400",
                  },
                  {
                    icon: "🔍",
                    label: "It becomes unprovable",
                    body: "When something goes wrong, there's no record of who agreed to what, or when. Disputes follow.",
                    color: "border-orange-500/20 bg-orange-500/5 text-orange-400",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    class={`rounded-[1.75rem] border p-5 flex items-start gap-4 ${item.color.split(" ").slice(0, 2).join(" ")}`}
                  >
                    <span class="text-2xl shrink-0">{item.icon}</span>
                    <div>
                      <p class={`text-xs uppercase tracking-widest font-bold mb-1.5 ${item.color.split(" ")[2]}`}>
                        {item.label}
                      </p>
                      <p class="text-sm text-muted-foreground leading-relaxed">{item.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* ─────────────────────────────────────────────────────────────
          SECTION 2 · THE PROOF BRIDGE
          Message: "Here's exactly how each scenario plays out differently."
          A short connector line before the carousel.
        ──────────────────────────────────────────────────────────────── */}
        <section class="py-8">
          <ScrollReveal animation="fade-in">
            <div class="flex items-center gap-6">
              <div class="flex-1 h-px bg-gradient-to-r from-transparent to-border/30" />
              <div class="shrink-0 px-6 py-3 rounded-full border border-primary/20 bg-primary/5">
                <p class="text-xs font-bold uppercase tracking-[0.25em] text-primary">
                  See it in action → choose your scenario
                </p>
              </div>
              <div class="flex-1 h-px bg-gradient-to-l from-transparent to-border/30" />
            </div>
          </ScrollReveal>
        </section>

        {/* ─────────────────────────────────────────────────────────────
          SECTION 3 · THE INTERACTIVE SHOWCASE
          Message: "Here's how each workflow plays out on the platform."
          The carousel shows real live scenarios, not abstract features.
        ──────────────────────────────────────────────────────────────── */}
        <section class="py-8">
          <ScrollReveal animation="slide-up">
            <div class="mb-10">
              <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground font-bold mb-3">
                Platform use cases
              </p>
              <div class="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <h2 class="text-4xl sm:text-5xl font-serif font-black text-foreground leading-tight max-w-xl">
                  Pick your workflow.<br />See it resolve.
                </h2>
                <p class="text-sm text-muted-foreground max-w-xs leading-6 sm:text-right">
                  Each tab shows the old way vs the MOU-Guru way — with a live demo updating in real time.
                </p>
              </div>
            </div>
          </ScrollReveal>
          <ScrollReveal animation="fade-in" delay={100}>
            <SolutionsCarousel />
          </ScrollReveal>
        </section>

        {/* ─────────────────────────────────────────────────────────────
          SECTION 4 · THE RESULT (What you actually get)
          Message: "After the agreement is executed, this is what you have."
          Concrete outcomes, not feature bullets.
        ──────────────────────────────────────────────────────────────── */}
        <section class="py-20">
          <ScrollReveal animation="slide-up">
            <div class="text-center mb-14">
              <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground mb-4">
                The Outcome
              </p>
              <h2 class="text-4xl sm:text-5xl font-serif font-black text-foreground leading-tight">
                What you walk away with.
              </h2>
              <p class="mt-5 text-base text-muted-foreground max-w-xl mx-auto leading-7">
                Not just a signed document. A living record of everything
                that was agreed, approved, and executed — always findable,
                always provable.
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal animation="fade-in" delay={80}>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                {
                  icon: "🗂️",
                  title: "One source of truth",
                  body: "Every version, comment, and approval lives in one place. No more hunting through inboxes or shared drives.",
                  accent: "border-primary/20",
                },
                {
                  icon: "⚡",
                  title: "Deals that close faster",
                  body: "Approvals are requested, tracked, and completed inside the platform. No more waiting for replies.",
                  accent: "border-emerald-500/20",
                },
                {
                  icon: "🔐",
                  title: "Cryptographic proof",
                  body: "Every executed agreement gets a hash. Every party, clause, and timestamp is permanently anchored.",
                  accent: "border-amber-500/20",
                },
                {
                  icon: "📡",
                  title: "Automatic milestone monitoring",
                  body: "Deadlines trigger alerts. Payments release when conditions are met. Nothing requires manual chasing.",
                  accent: "border-primary/20",
                },
                {
                  icon: "🌍",
                  title: "Multi-party, any scale",
                  body: "From two signatories to twenty, every party has a role, a view, and a clear action to complete.",
                  accent: "border-emerald-500/20",
                },
                {
                  icon: "📋",
                  title: "Audit-ready always",
                  body: "Every action logged. Every change attributed. When the auditors come, you're already ready.",
                  accent: "border-amber-500/20",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  class={`rounded-[2rem] border ${card.accent} bg-background/60 p-7 hover:bg-background/80 hover:-translate-y-1 transition-all duration-300`}
                >
                  <p class="text-3xl mb-4">{card.icon}</p>
                  <h3 class="font-serif font-black text-foreground text-lg mb-2.5">{card.title}</h3>
                  <p class="text-sm text-muted-foreground leading-relaxed">{card.body}</p>
                </div>
              ))}
            </div>
          </ScrollReveal>
        </section>

        {/* ─────────────────────────────────────────────────────────────
          SECTION 5 · WHO IT'S FOR (Audience segmentation)
          Message: "Does this apply to your organization?"
        ──────────────────────────────────────────────────────────────── */}
        <section class="py-16 rounded-[2.5rem] border border-border/20 bg-gradient-to-br from-primary/5 via-background to-background px-8 sm:px-12 lg:px-16">
          <ScrollReveal animation="slide-up">
            <div class="text-center mb-12">
              <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground mb-4">
                Who it's for
              </p>
              <h2 class="text-4xl font-serif font-black text-foreground">
                Built for high-stakes agreements.
              </h2>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
              {[
                {
                  emoji: "🏛️",
                  title: "Public Sector",
                  desc: "Procurement agencies, government bodies, and inter-institutional teams managing vendor SLAs, MOUs, and compliance agreements at scale.",
                  tags: ["Vendor SLAs", "Cross-agency MOUs", "Procurement tracking"],
                },
                {
                  emoji: "🏢",
                  title: "Enterprise",
                  desc: "Legal and operations teams handling partner contracts, supply chain agreements, and regulatory compliance across multiple jurisdictions.",
                  tags: ["Partner contracts", "Supply chain", "Compliance"],
                },
                {
                  emoji: "🤝",
                  title: "Multi-Party Deals",
                  desc: "Consortia, joint ventures, and cross-border agreements with multiple signatories, milestone-triggered payments, and shared accountability.",
                  tags: ["Joint ventures", "Consortia", "Milestone payments"],
                },
              ].map((seg) => (
                <div
                  key={seg.title}
                  class="rounded-[2rem] border border-border/30 bg-background/70 p-7 hover:border-primary/30 hover:bg-background/90 transition-all duration-300"
                >
                  <p class="text-4xl mb-5">{seg.emoji}</p>
                  <h3 class="font-serif font-black text-foreground text-xl mb-3">{seg.title}</h3>
                  <p class="text-sm text-muted-foreground leading-relaxed mb-5">{seg.desc}</p>
                  <div class="flex flex-wrap gap-2">
                    {seg.tags.map((tag) => (
                      <span
                        key={tag}
                        class="px-3 py-1 rounded-lg border border-primary/20 bg-primary/5 text-[10px] font-bold uppercase tracking-widest text-primary"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </ScrollReveal>
        </section>

        {/* ─────────────────────────────────────────────────────────────
          SECTION 6 · THE CLOSE
          Message: "Ready to see this in your workflow?"
        ──────────────────────────────────────────────────────────────── */}
        <section class="py-24 text-center space-y-8">
          <ScrollReveal animation="slide-up">
            <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground">
              Ready to move?
            </p>
            <h2 class="text-5xl sm:text-6xl font-serif font-black text-foreground leading-[1.05] mt-4">
              Your workflow.<br />Your timeline.<br />
              <span class="text-primary">Our platform.</span>
            </h2>
            <p class="text-lg text-muted-foreground max-w-xl mx-auto leading-7 mt-6">
              Tell us about your agreement priorities. We'll map the right
              workflow and get your first MOU live within days.
            </p>
            <div class="flex flex-col sm:flex-row justify-center gap-5 mt-10">
              <a
                href="/login"
                class="btn rounded-full px-12 py-4 text-base font-bold shadow-[0_0_60px_rgba(var(--primary),0.35)] hover:scale-105 transition-transform duration-300"
              >
                Open the workspace
              </a>
              <a
                href="/contact"
                class="btn-outline rounded-full px-12 py-4 text-base font-bold hover:bg-background/80 transition-all duration-300"
              >
                Talk to an expert
              </a>
            </div>
          </ScrollReveal>
        </section>

      </div>
    </PublicLayout>
  );
}
