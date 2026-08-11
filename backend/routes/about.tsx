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
      <div class="bg-background text-foreground space-y-0 selection:bg-primary/20">
        {
          /* ─────────────────────────────────────────────────────────────
          SECTION 1 · THE ORIGIN STATEMENT
        ──────────────────────────────────────────────────────────────── */
        }
        <section class="pt-24 pb-16">
          <ScrollReveal animation="slide-up">
            <div class="max-w-5xl space-y-6">
              <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-primary/25 bg-primary/5 text-primary text-[10px] font-bold uppercase tracking-[0.22em] w-fit shadow-[0_0_15px_rgba(var(--primary),0.05)]">
                <span class="relative flex h-1.5 w-1.5">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                  <span class="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary" />
                </span>
                Our story
              </div>
              <h1 class="type-hero font-serif font-black text-foreground">
                We got tired of<br />
                <span class="bg-gradient-to-r from-muted-foreground/60 via-muted-foreground/30 to-muted-foreground/10 bg-clip-text text-transparent">
                  watching
                </span>
                <br />
                good agreements<br />
                fail badly.
              </h1>
            </div>
          </ScrollReveal>
        </section>

        {
          /* ─────────────────────────────────────────────────────────────
          SECTION 2 · THE RAW MANIFESTO
        ──────────────────────────────────────────────────────────────── */
        }
        <section class="py-16 border-t border-border/10">
          <ScrollReveal animation="fade-in">
            <div class="grid lg:grid-cols-[1fr_1.5fr] xl:grid-cols-[1fr_1.5fr_1.5fr] gap-12 xl:gap-20 items-start">
              {/* Left: Sticky label */}
              <div class="lg:sticky lg:top-32 space-y-4">
                <div class="w-12 h-12 rounded-xl border border-border/30 bg-background/60 flex items-center justify-center text-2xl shadow-inner">
                  ✍️
                </div>
                <p class="text-xs uppercase tracking-[0.3em] text-muted-foreground font-black">
                  The honest version
                </p>
                <div class="w-8 h-px bg-primary" />
              </div>

              {/* Middle: The story Part 1 */}
              <div class="type-lead space-y-8 text-muted-foreground">
                <p>
                  <span class="text-foreground font-black text-2xl">
                    Somewhere in Africa right now,
                  </span>{" "}
                  a government team is chasing a supplier through WhatsApp about
                  a milestone that passed three weeks ago. The signed MOU exists
                  — it's in someone's email, probably with three version numbers
                  and no clear final copy.
                </p>
                <p>
                  Somewhere else, a consortium of four organizations just signed
                  a $2M joint venture agreement. Within two months, nobody will
                  agree on what the agreement actually said. The dispute will
                  cost more than the deal was worth.
                </p>
                <p>
                  <span class="text-foreground font-bold">
                    This is not a technology problem.
                  </span>{" "}
                  It's an operational problem. Agreements are treated as events
                  — something you do once, sign, and file away. But they're not
                  events. They're living commitments with deadlines, conditions,
                  and consequences that continue to operate long after the ink
                  is dry.
                </p>
              </div>

              {/* Right: The story Part 2 */}
              <div class="type-lead space-y-8 text-muted-foreground">
                <div class="hidden xl:block w-12 h-12 mb-4" /> {/* Spacer to align with text on left */}
                <p class="font-bold text-foreground">
                  Nobody built the infrastructure for that. So we did.
                </p>
                <p class="text-foreground font-black text-xl">
                  MOU-Guru is not a document tool. It's not an e-signature
                  platform. It's not a workflow app with contract features
                  bolted on.
                </p>
                <p>
                  It's an operational layer for institutional agreements — built
                  from the ground up to make every commitment trackable, every
                  approval provable, and every obligation impossible to quietly
                  ignore.
                </p>
              </div>
            </div>
          </ScrollReveal>
        </section>

        {
          /* ─────────────────────────────────────────────────────────────
          SECTION 3 · THE THREE PILLARS
        ──────────────────────────────────────────────────────────────── */
        }
        <section class="py-24 border-t border-border/10">
          <ScrollReveal animation="slide-up">
            <div class="mb-16">
              <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground mb-4">
                What we stand on
              </p>
              <h2 class="type-display font-serif font-black text-foreground">
                Three non-negotiables.
              </h2>
              <p class="type-body mt-5 text-muted-foreground max-w-3xl">
                These aren't marketing pillars. They're the actual constraints
                we've imposed on every feature we build.
              </p>
            </div>
          </ScrollReveal>

          {/* Pillar 01: Protocol */}
          <ScrollReveal animation="slide-right">
            <div class="grid lg:grid-cols-2 gap-12 items-center py-16 border-t border-border/10">
              {/* Visual */}
              <div class="relative h-[360px] rounded-[2.5rem] bg-background/40 backdrop-blur-3xl border border-primary/20 shadow-2xl overflow-hidden flex items-center justify-center group/card hover:border-primary/45 transition-all duration-300">
                <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(var(--primary),0.08),transparent_65%)]" />
                {/* Spinning hash rings */}
                <div class="relative w-56 h-56 flex items-center justify-center">
                  <div class="absolute inset-0 border border-primary/20 rounded-full border-dashed animate-[spin_20s_linear_infinite]" />
                  <div class="absolute inset-4 border border-primary/15 rounded-full animate-[spin_14s_linear_infinite_reverse]" />
                  <div class="absolute inset-10 border border-primary/30 rounded-full border-dotted animate-[spin_8s_linear_infinite]" />
                  <div class="w-20 h-20 bg-primary/15 rounded-full flex items-center justify-center shadow-[0_0_40px_rgba(var(--primary),0.4)] border border-primary/30 transition-transform duration-500 group-hover/card:scale-105">
                    <span class="text-xl font-black text-primary font-mono">
                      0x
                    </span>
                  </div>
                </div>
                <div class="absolute bottom-6 left-6 right-6">
                  <p class="text-[9px] font-mono text-primary/40 truncate">
                    0x8f2a1b9c4d3e...c9b4a1 · Polygon Amoy
                  </p>
                </div>
              </div>

              {/* Copy */}
              <div class="space-y-6">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 rounded-xl border border-primary/30 bg-primary/10 flex items-center justify-center">
                    <span class="text-primary text-xs font-black">01</span>
                  </div>
                  <p class="text-xs uppercase tracking-[0.3em] text-primary font-bold">
                    Protocol
                  </p>
                </div>
                <h3 class="type-h2 font-serif font-black text-foreground">
                  An agreement that can be broken silently isn't an agreement.
                </h3>
                <p class="type-body text-muted-foreground">
                  Every executed MOU on our platform is cryptographically
                  anchored. Once both parties execute, the record is sealed.
                  Nobody gets to quietly rewrite history. The hash exists. The
                  timestamp exists. The proof exists.
                </p>
                <p class="type-body text-muted-foreground border-l-2 border-primary/40 pl-4 italic">
                  "If you can't prove it happened, it didn't happen. We make
                  sure you can always prove it."
                </p>
              </div>
            </div>
          </ScrollReveal>

          {/* Pillar 02: Precision */}
          <ScrollReveal animation="slide-left">
            <div class="grid lg:grid-cols-2 gap-12 items-center py-16 border-t border-border/10">
              {/* Copy (left on this one) */}
              <div class="space-y-6 order-2 lg:order-1">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 rounded-xl border border-accent/30 bg-accent/10 flex items-center justify-center">
                    <span class="text-accent text-xs font-black">02</span>
                  </div>
                  <p class="text-xs uppercase tracking-[0.3em] text-accent font-bold">
                    Precision
                  </p>
                </div>
                <h3 class="type-h2 font-serif font-black text-foreground">
                  Vague language is where accountability goes to die.
                </h3>
                <p class="type-body text-muted-foreground">
                  "Reasonable timeframe." "Best efforts." "As soon as possible."
                  Every one of those phrases is a dispute waiting to happen. Our
                  semantic engine doesn't just store clauses — it parses them
                  into structured obligations: who owes what, to whom, by when,
                  and what happens if they don't.
                </p>
                <p class="type-body text-muted-foreground border-l-2 border-accent/40 pl-4 italic">
                  "Ambiguity is not a feature. We treat it as a bug — and we fix
                  it."
                </p>
              </div>

              {/* Visual */}
              <div class="relative h-[360px] rounded-[2.5rem] bg-background/40 backdrop-blur-3xl border border-accent/20 shadow-2xl overflow-hidden flex items-center justify-center order-1 lg:order-2 group/card hover:border-accent/45 transition-all duration-300">
                <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(var(--accent),0.08),transparent_65%)]" />
                <div class="relative w-56 h-56 flex items-center justify-center">
                  <div class="absolute inset-0 border-2 border-accent/20 rounded-full" />
                  <div
                    class="absolute inset-0 border border-accent/30 rounded-full animate-ping"
                    style={{ animationDuration: "3s" }}
                  />
                  <div class="absolute w-full h-px bg-accent/20 top-1/2" />
                  <div class="absolute h-full w-px bg-accent/20 left-1/2" />
                  <div class="w-20 h-20 bg-accent/15 rounded-full flex items-center justify-center shadow-[0_0_40px_rgba(var(--accent),0.4)] border border-accent/30 z-10 transition-transform duration-500 group-hover/card:scale-105">
                    <span class="text-xl font-black text-accent">99%</span>
                  </div>
                </div>
                <div class="absolute bottom-6 left-6 right-6">
                  <p class="text-[9px] uppercase tracking-widest text-accent/40">
                    Clause parsed · Obligations extracted · Deadline set
                  </p>
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Pillar 03: Partnership */}
          <ScrollReveal animation="slide-right">
            <div class="grid lg:grid-cols-2 gap-12 items-center py-16 border-t border-border/10">
              {/* Visual */}
              <div class="relative h-[360px] rounded-[2.5rem] bg-background/40 backdrop-blur-3xl border border-emerald-500/20 shadow-2xl overflow-hidden flex items-center justify-center group/card hover:border-emerald-500/35 transition-all duration-300">
                <div class="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.08),transparent_65%)]" />
                <div class="relative w-56 h-56">
                  <div class="absolute top-4 left-1/2 -translate-x-1/2 w-14 h-14 bg-emerald-500/15 rounded-full border border-emerald-500/40 flex items-center justify-center animate-[bounce_3s_ease-in-out_infinite] group-hover/card:border-emerald-500">
                    <span class="text-lg">🏛️</span>
                  </div>
                  <div class="absolute bottom-12 left-4 w-14 h-14 bg-emerald-500/15 rounded-full border border-emerald-500/40 flex items-center justify-center animate-[bounce_3s_ease-in-out_infinite] [animation-delay:0.6s] group-hover/card:border-emerald-500">
                    <span class="text-lg">🤝</span>
                  </div>
                  <div class="absolute bottom-12 right-4 w-14 h-14 bg-emerald-500/15 rounded-full border border-emerald-500/40 flex items-center justify-center animate-[bounce_3s_ease-in-out_infinite] [animation-delay:1.2s] group-hover/card:border-emerald-500">
                    <span class="text-lg">🏢</span>
                  </div>
                  <svg
                    class="absolute inset-0 w-full h-full text-emerald-500/25"
                    viewBox="0 0 224 224"
                  >
                    <line
                      x1="112"
                      y1="46"
                      x2="46"
                      y2="170"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-dasharray="4 3"
                      class="animate-pulse"
                    />
                    <line
                      x1="112"
                      y1="46"
                      x2="178"
                      y2="170"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-dasharray="4 3"
                      class="animate-pulse"
                      style={{ animationDelay: "0.5s" }}
                    />
                    <line
                      x1="46"
                      y1="170"
                      x2="178"
                      y2="170"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-dasharray="4 3"
                      class="animate-pulse"
                      style={{ animationDelay: "1s" }}
                    />
                  </svg>
                </div>
                <div class="absolute bottom-6 left-6 right-6">
                  <p class="text-[9px] uppercase tracking-widest text-emerald-500/40">
                    All parties · One workspace · Zero ambiguity
                  </p>
                </div>
              </div>

              {/* Copy */}
              <div class="space-y-6">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-center">
                    <span class="text-emerald-500 text-xs font-black">03</span>
                  </div>
                  <p class="text-xs uppercase tracking-[0.3em] text-emerald-500 font-bold">
                    Partnership
                  </p>
                </div>
                <h3 class="type-h2 font-serif font-black text-foreground">
                  Trust isn't given. It's architected.
                </h3>
                <p class="type-body text-muted-foreground">
                  Real partnerships require real visibility. Every party on
                  MOU-Guru gets a live view of the same shared truth — not a
                  curated version someone emailed them last Thursday.
                  Negotiations happen in the agreement. Payments release on
                  conditions, not on trust. Nobody has to guess where things
                  stand.
                </p>
                <p class="type-body text-muted-foreground border-l-2 border-emerald-500/40 pl-4 italic">
                  "Transparency doesn't slow deals down. It's the thing that
                  makes them actually close."
                </p>
              </div>
            </div>
          </ScrollReveal>
        </section>

        {
          /* ─────────────────────────────────────────────────────────────
          SECTION 4 · THE BUILD STATEMENT
        ──────────────────────────────────────────────────────────────── */
        }
        <section class="py-20 border-t border-border/10">
          <ScrollReveal animation="slide-up">
            <div class="grid lg:grid-cols-[0.9fr_1.1fr] gap-16 items-center">
              <div class="space-y-6">
                <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground font-bold">
                  Built for
                </p>
                <h2 class="type-display font-serif font-black text-foreground">
                  Handshakes and PDFs<br />
                  <span class="text-primary">no longer suffice.</span>
                </h2>
                <p class="type-body text-muted-foreground">
                  Government agencies. Procurement teams. Enterprise legal
                  departments. Development finance institutions. Organizations
                  where a missed milestone costs real money — and a disputed
                  clause costs even more.
                </p>
                <p class="type-body text-muted-foreground">
                  We built MOU-Guru for the people in those rooms who know that
                  the current process is broken but have been handed no real
                  alternative. This is the alternative.
                </p>
              </div>

              {/* Ethos tiles */}
              <div class="grid grid-cols-2 gap-4">
                {[
                  {
                    label: "No PDFs",
                    sub:
                      "Structured agreements only — always searchable, always versioned.",
                    icon: "🚫",
                  },
                  {
                    label: "No chat deals",
                    sub:
                      "Negotiations happen inside the clause they belong to.",
                    icon: "💬",
                  },
                  {
                    label: "No lost approvals",
                    sub:
                      "Every sign-off is tracked to a person, a time, and an action.",
                    icon: "✅",
                  },
                  {
                    label: "No disputed timelines",
                    sub:
                      "Deadlines are system-enforced. The record is immutable.",
                    icon: "📡",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    class="rounded-2xl border border-border/30 bg-background/60 p-5 hover:border-primary/25 hover:bg-white/[0.01] hover:-translate-y-1 transition-all duration-300 group"
                  >
                    <p class="text-2xl mb-3 transition-transform group-hover:scale-105">
                      {item.icon}
                    </p>
                    <h3 class="type-h3 font-serif font-black text-foreground mb-1">
                      {item.label}
                    </h3>
                    <p class="text-xs text-muted-foreground leading-relaxed">
                      {item.sub}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </section>

        {
          /* ─────────────────────────────────────────────────────────────
          SECTION 5 · THE CLOSE
        ──────────────────────────────────────────────────────────────── */
        }
        <section class="py-24 border-t border-border/10 text-center space-y-8 bg-[radial-gradient(circle_at_center,rgba(var(--primary),0.02)_0%,transparent_70%)] rounded-[2.5rem]">
          <ScrollReveal animation="slide-up">
            <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground">
              If you've read this far
            </p>
            <h2 class="type-display font-serif font-black text-foreground mt-4">
              You already know<br />
              <span class="text-primary">this is for you.</span>
            </h2>
            <p class="type-body text-muted-foreground max-w-3xl mx-auto mt-6">
              You've probably been in the room where the signed agreement
              couldn't be found. Where the dispute came down to "well, we agreed
              to this verbally." Where the audit failed because the trail didn't
              exist.
            </p>
            <p class="type-body text-muted-foreground max-w-3xl mx-auto">
              That doesn't have to be the story next time.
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
