import { Handlers, PageProps } from "$fresh/server.ts";
import PublicLayout from "../components/PublicLayout.tsx";
import ScrollReveal from "../islands/ScrollReveal.tsx";
import SolutionsCarousel from "../islands/SolutionsCarousel.tsx";
import TiltCard from "../islands/TiltCard.tsx";

export const handler: Handlers = {
  GET(_, ctx) {
    return ctx.render();
  },
};

export default function Solutions(_props: PageProps) {
  return (
    <PublicLayout>
      <div class="bg-background text-foreground space-y-0 selection:bg-primary/20">
        {
          /* ─────────────────────────────────────────────────────────────
          SECTION 1 · THE HOOK
          Three failure modes presented as beautiful, interactive cards.
        ──────────────────────────────────────────────────────────────── */
        }
        <section class="pt-20 pb-12">
          <ScrollReveal animation="slide-up">
            <div class="grid lg:grid-cols-[1.1fr_0.9fr] gap-12 items-center">
              <div class="space-y-6">
                <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-primary/25 bg-primary/5 text-primary text-[10px] font-bold uppercase tracking-[0.22em] w-fit shadow-[0_0_15px_rgba(var(--primary),0.05)]">
                  <span class="relative flex h-1.5 w-1.5">
                    <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                    <span class="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary" />
                  </span>
                  Solutions
                </div>
                <h1 class="type-hero font-serif font-black text-foreground">
                  Every agreement<br />
                  breaks the same<br />
                  <span class="bg-gradient-to-r from-primary to-emerald-400 bg-clip-text text-transparent">
                    three ways.
                  </span>
                </h1>
                <p class="type-lead text-muted-foreground max-w-lg">
                  It gets lost. It stalls. It becomes impossible to prove.
                  MOU-Guru is built to prevent all three — across every type of
                  institutional agreement.
                </p>
              </div>

              {/* Right: Three failure modes styled as high-contrast alerts */}
              <div class="grid grid-cols-1 gap-4">
                {[
                  {
                    icon: "📨",
                    label: "It gets lost",
                    body:
                      "The signed PDF lives in someone's downloads. The follow-up email was never sent. Nothing is tracked.",
                    accent: "border-rose-500/25 bg-rose-500/[0.02]",
                    color: "text-rose-400 bg-rose-500/10 border-rose-500/20",
                  },
                  {
                    icon: "⏳",
                    label: "It stalls",
                    body:
                      "Approvals sit in inboxes. Negotiations happen on WhatsApp. The deadline passes without anyone noticing.",
                    accent: "border-amber-500/25 bg-amber-500/[0.02]",
                    color: "text-amber-400 bg-amber-500/10 border-amber-500/20",
                  },
                  {
                    icon: "🔍",
                    label: "It becomes unprovable",
                    body:
                      "When something goes wrong, there's no record of who agreed to what, or when. Disputes follow.",
                    accent: "border-orange-500/25 bg-orange-500/[0.02]",
                    color:
                      "text-orange-400 bg-orange-500/10 border-orange-500/20",
                  },
                ].map((item) => (
                  <TiltCard key={item.label} class="rounded-2xl h-full">
                    <div
                      class={`h-full rounded-2xl border p-5 flex items-start gap-4 ${item.accent}`}
                    >
                      <span class="text-2xl shrink-0">{item.icon}</span>
                      <div class="space-y-1">
                        <span
                          class={`text-[9px] uppercase tracking-widest font-black px-2 py-0.5 rounded-md border ${item.color}`}
                        >
                          {item.label}
                        </span>
                        <p class="text-xs sm:text-sm text-muted-foreground leading-relaxed pt-1">
                          {item.body}
                        </p>
                      </div>
                    </div>
                  </TiltCard>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </section>

        {
          /* ─────────────────────────────────────────────────────────────
          SECTION 2 · THE PROOF BRIDGE
        ──────────────────────────────────────────────────────────────── */
        }
        <section class="py-8">
          <ScrollReveal animation="fade-in">
            <div class="flex items-center gap-6">
              <div class="flex-1 h-px bg-gradient-to-r from-transparent to-border/30" />
              <div class="shrink-0 px-5 py-2.5 rounded-full border border-primary/20 bg-primary/5">
                <p class="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">
                  Choose your scenario & watch it resolve
                </p>
              </div>
              <div class="flex-1 h-px bg-gradient-to-l from-transparent to-border/30" />
            </div>
          </ScrollReveal>
        </section>

        {
          /* ─────────────────────────────────────────────────────────────
          SECTION 3 · THE INTERACTIVE SHOWCASE
          Real interactive sandbox.
        ──────────────────────────────────────────────────────────────── */
        }
        <section class="py-12 border-b border-border/10">
          <ScrollReveal animation="slide-up">
            <div class="mb-10">
              <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground font-bold mb-3">
                Platform use cases
              </p>
              <div class="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <h2 class="type-display font-serif font-black text-foreground">
                  Pick your workflow.<br />See it resolve.
                </h2>
                <p class="type-body text-muted-foreground max-w-lg sm:text-right">
                  Each tab shows the old way vs the MOU-Guru way — with a live
                  demo updating in real time.
                </p>
              </div>
            </div>
          </ScrollReveal>
          <ScrollReveal animation="fade-in" delay={100}>
            <SolutionsCarousel />
          </ScrollReveal>
        </section>

        {
          /* ─────────────────────────────────────────────────────────────
          SECTION 4 · THE RESULT (What you actually get)
          Message: "After the agreement is executed, this is what you have."
          Concrete outcomes, not feature bullets.
        ──────────────────────────────────────────────────────────────── */
        }
        <section class="py-24 border-b border-border/10">
          <ScrollReveal animation="slide-up">
            <div class="text-center mb-16">
              <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground mb-4">
                The Outcome
              </p>
              <h2 class="type-display font-serif font-black text-foreground">
                What you walk away with.
              </h2>
              <p class="type-body mt-5 text-muted-foreground max-w-3xl mx-auto">
                Not just a signed document. A living record of everything that
                was agreed, approved, and executed — always findable, always
                provable.
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal animation="fade-in" delay={80}>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                {
                  icon: "🗂️",
                  title: "One source of truth",
                  body:
                    "Every version, comment, and approval lives in one place. No more hunting through inboxes or shared drives.",
                  accent: "hover:border-primary/30",
                },
                {
                  icon: "⚡",
                  title: "Deals that close faster",
                  body:
                    "Approvals are requested, tracked, and completed inside the platform. No more waiting for replies.",
                  accent: "hover:border-emerald-500/30",
                },
                {
                  icon: "🔐",
                  title: "Cryptographic proof",
                  body:
                    "Every executed agreement gets a hash. Every party, clause, and timestamp is permanently anchored.",
                  accent: "hover:border-teal-500/30",
                },
                {
                  icon: "📡",
                  title: "Automatic milestones",
                  body:
                    "Deadlines trigger alerts. Payments release when conditions are met. Nothing requires manual chasing.",
                  accent: "hover:border-primary/30",
                },
                {
                  icon: "🌍",
                  title: "Multi-party, any scale",
                  body:
                    "From two signatories to twenty, every party has a role, a view, and a clear action to complete.",
                  accent: "hover:border-emerald-500/30",
                },
                {
                  icon: "📋",
                  title: "Audit-ready always",
                  body:
                    "Every action logged. Every change attributed. When the auditors come, you're already ready.",
                  accent: "hover:border-teal-500/30",
                },
              ].map((card) => (
                <TiltCard key={card.title} class="rounded-2xl h-full group">
                  <div
                    class={`h-full rounded-2xl border border-border/20 bg-background/40 backdrop-blur-sm p-7 transition-all duration-300 ${card.accent}`}
                  >
                    <p class="text-3xl mb-4 transition-transform duration-300 group-hover:scale-110">
                      {card.icon}
                    </p>
                    <h3 class="type-h3 font-serif font-black text-foreground mb-2 group-hover:text-primary transition-colors">
                      {card.title}
                    </h3>
                    <p class="text-xs text-muted-foreground leading-relaxed">
                      {card.body}
                    </p>
                  </div>
                </TiltCard>
              ))}
            </div>
          </ScrollReveal>
        </section>

        {
          /* ─────────────────────────────────────────────────────────────
          SECTION 5 · THE CLOSE
        ──────────────────────────────────────────────────────────────── */
        }
        <section class="py-24 text-center space-y-8 bg-[radial-gradient(circle_at_center,rgba(var(--primary),0.02)_0%,transparent_70%)] rounded-[2.5rem]">
          <ScrollReveal animation="slide-up">
            <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground">
              Your Move
            </p>
            <h2 class="type-display font-serif font-black text-foreground mt-4">
              Stop letting protocols<br />expire in silence.
            </h2>
            <p class="type-body text-muted-foreground max-w-3xl mx-auto mt-6">
              Establish a structured framework for your institution's
              agreements.
            </p>
            <div class="flex flex-col sm:flex-row justify-center gap-4 mt-10 max-w-sm sm:max-w-none mx-auto px-4">
              <a
                href="/login"
                class="btn rounded-xl px-12 py-4 text-sm font-bold shadow-[0_0_40px_rgba(var(--primary),0.3)] hover:scale-[1.03] transition-all duration-300"
              >
                Open the workspace
              </a>
              <a
                href="/contact"
                class="btn-outline rounded-xl px-12 py-4 text-sm font-bold hover:bg-background/80 hover:border-primary/20 transition-all duration-300"
              >
                Talk to the team
              </a>
            </div>
          </ScrollReveal>
        </section>
      </div>
    </PublicLayout>
  );
}
