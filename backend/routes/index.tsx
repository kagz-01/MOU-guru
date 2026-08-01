import { Handlers, PageProps } from "$fresh/server.ts";
import PublicLayout from "../components/PublicLayout.tsx";
import ScrollReveal from "../islands/ScrollReveal.tsx";
import SystemShowcase from "../islands/SystemShowcase.tsx";
import HeroCanvas from "../islands/HeroCanvas.tsx";

export const handler: Handlers = {
  GET(_, ctx) {
    return ctx.render();
  },
};

export default function Home(_props: PageProps) {
  return (
    <PublicLayout>
      <div class="bg-background text-foreground space-y-0">

        {/* ─────────────────────────────────────────────────────────────
          SECTION 1 · THE HOOK
          Message: "You have a problem you haven't fully named yet."
          The moment a visitor lands, they feel seen. The particle
          network shows living connections — parties, clauses, trust.
        ──────────────────────────────────────────────────────────────── */}
        <section class="relative rounded-[2.5rem] overflow-hidden border border-border/15 min-h-[600px] flex items-center mt-8">
          <div class="absolute inset-0 bg-background/70">
            <HeroCanvas />
          </div>
          {/* Gradient overlay so text stays crisp */}
          <div class="absolute inset-0 bg-gradient-to-r from-background/95 via-background/60 to-transparent pointer-events-none" />

          <div class="relative z-10 w-full grid lg:grid-cols-2 gap-12 p-8 sm:p-12 lg:p-16">
            <ScrollReveal animation="slide-up" class="flex flex-col justify-center space-y-8">
              <div class="space-y-6">
                <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-[0.22em]">
                  <span class="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  Operational Intelligence Layer
                </div>
                <h1 class="text-5xl sm:text-6xl lg:text-7xl font-serif font-black leading-[1.02] tracking-tight text-foreground">
                  Your agreements should<br />
                  <span class="text-primary">run themselves.</span>
                </h1>
                <p class="text-lg text-muted-foreground leading-8 max-w-lg">
                  Deadlines missed in inboxes. Approvals lost in WhatsApp threads.
                  Signed PDFs no one can find. MOU-Guru turns your static contracts
                  into living, self-enforcing operational protocols.
                </p>
              </div>
              <div class="flex flex-col sm:flex-row items-start gap-4">
                <a
                  href="/login"
                  id="hero-cta-primary"
                  class="btn rounded-full px-9 py-4 text-sm font-bold shadow-[0_0_50px_rgba(var(--primary),0.4)] hover:scale-105 transition-transform duration-300"
                >
                  Open the workspace
                </a>
                <a
                  href="/solutions"
                  id="hero-cta-secondary"
                  class="btn-outline bg-background/40 backdrop-blur-xl rounded-full px-9 py-4 text-sm font-bold hover:bg-background/70 transition-all duration-300"
                >
                  See it in action →
                </a>
              </div>
              <div class="flex items-center gap-6 pt-2">
                {[
                  { n: "24+", label: "Live MOUs" },
                  { n: "18", label: "Counterparties" },
                  { n: "100%", label: "Auditable" },
                ].map((s) => (
                  <div key={s.label} class="text-center">
                    <p class="text-2xl font-black text-foreground">{s.n}</p>
                    <p class="text-[10px] uppercase tracking-widest text-muted-foreground">{s.label}</p>
                  </div>
                ))}
              </div>
            </ScrollReveal>

            {/* Right side — deliberately minimal, canvas does the work */}
            <div class="hidden lg:flex items-center justify-end">
              <div class="text-right space-y-4 opacity-50">
                <p class="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
                  Nodes represent active parties
                </p>
                <p class="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
                  Move your cursor to interact
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ─────────────────────────────────────────────────────────────
          SECTION 2 · THE PROBLEM (Agitate)
          Message: "Here's what's actually happening without us."
          This creates empathy and urgency before showing the solution.
        ──────────────────────────────────────────────────────────────── */}
        <section class="py-20">
          <ScrollReveal animation="slide-up">
            <div class="text-center mb-14">
              <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground mb-4">
                The Old Way
              </p>
              <h2 class="text-4xl sm:text-5xl font-serif font-black text-foreground leading-tight">
                Agreements signed.<br />
                <span class="text-muted-foreground/60">Then nothing.</span>
              </h2>
              <p class="mt-5 text-base text-muted-foreground max-w-xl mx-auto leading-7">
                Every organization knows this pattern. The contract is executed —
                and then it disappears into someone's inbox, a shared drive, a WhatsApp group.
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal animation="fade-in" delay={100}>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  icon: "📨",
                  title: "Follow-ups by email",
                  body: "Someone sends a reminder. It's read, ignored, or lost. The deadline passes.",
                  accent: "border-rose-500/20 bg-rose-500/5",
                  tag: "Pain #1",
                  tagColor: "text-rose-400",
                },
                {
                  icon: "💬",
                  title: "Negotiations in WhatsApp",
                  body: "Terms are agreed verbally. Nothing is linked to the actual clause. Disputes follow.",
                  accent: "border-amber-500/20 bg-amber-500/5",
                  tag: "Pain #2",
                  tagColor: "text-amber-400",
                },
                {
                  icon: "📁",
                  title: "PDFs no one can find",
                  body: "The signed version lives in three different places. None of them are the final one.",
                  accent: "border-orange-500/20 bg-orange-500/5",
                  tag: "Pain #3",
                  tagColor: "text-orange-400",
                },
                {
                  icon: "🔒",
                  title: "No audit trail",
                  body: "When something goes wrong, there's no clear record of who approved what and when.",
                  accent: "border-red-500/20 bg-red-500/5",
                  tag: "Pain #4",
                  tagColor: "text-red-400",
                },
              ].map((p) => (
                <div
                  key={p.title}
                  class={`rounded-[2rem] border p-6 ${p.accent} relative overflow-hidden group hover:-translate-y-1 transition-transform duration-300`}
                >
                  <p class={`text-[9px] uppercase tracking-[0.3em] font-bold mb-4 ${p.tagColor}`}>
                    {p.tag}
                  </p>
                  <p class="text-3xl mb-4">{p.icon}</p>
                  <h3 class="font-serif font-black text-foreground text-lg mb-2">{p.title}</h3>
                  <p class="text-sm text-muted-foreground leading-relaxed">{p.body}</p>
                </div>
              ))}
            </div>
          </ScrollReveal>

          {/* Transition bridge */}
          <ScrollReveal animation="fade-in" delay={200}>
            <div class="mt-16 text-center">
              <div class="inline-flex items-center gap-3 px-6 py-3 rounded-full border border-primary/20 bg-primary/5">
                <span class="text-primary text-sm font-bold">MOU-Guru exists to end all of this.</span>
                <span class="text-primary">↓</span>
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* ─────────────────────────────────────────────────────────────
          SECTION 3 · THE PLATFORM (Solution reveal)
          Message: "Here's what changes."
          The SystemShowcase is the proof — show don't tell.
        ──────────────────────────────────────────────────────────────── */}
        <section class="py-10">
          <ScrollReveal animation="slide-up">
            <div class="mb-12">
              <p class="text-xs uppercase tracking-[0.35em] text-primary font-bold mb-4">
                The Platform
              </p>
              <div class="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
                <h2 class="text-4xl sm:text-5xl font-serif font-black text-foreground leading-tight max-w-2xl">
                  Five capabilities.<br />One platform. Zero gaps.
                </h2>
                <p class="text-base text-muted-foreground max-w-sm leading-7 lg:text-right">
                  Click any card below to see it live in the platform window.
                  Every capability is connected — not a separate tool.
                </p>
              </div>
            </div>
          </ScrollReveal>
          <SystemShowcase />
        </section>

        {/* ─────────────────────────────────────────────────────────────
          SECTION 4 · HOW IT WORKS (The Journey)
          Message: "From a blank clause to an immutable proof — in one place."
          A 4-step numbered journey: Draft → Invite → Execute → Monitor
        ──────────────────────────────────────────────────────────────── */}
        <section class="py-20">
          <ScrollReveal animation="slide-up">
            <div class="text-center mb-16">
              <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground mb-4">
                The Journey
              </p>
              <h2 class="text-4xl sm:text-5xl font-serif font-black text-foreground">
                From clause to closure.
              </h2>
              <p class="mt-5 text-base text-muted-foreground max-w-xl mx-auto leading-7">
                Every agreement follows the same operational lifecycle. MOU-Guru
                makes each phase visible, auditable, and actionable.
              </p>
            </div>
          </ScrollReveal>

          <div class="relative">
            {/* Connecting line */}
            <div class="hidden lg:block absolute top-14 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />

            <ScrollReveal animation="fade-in" delay={50}>
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  {
                    step: "01",
                    title: "Draft",
                    desc: "Compose the agreement with structured clauses. Every section is searchable, versionable, and linked to its context.",
                    icon: "📝",
                    color: "text-primary border-primary/30 bg-primary/10",
                  },
                  {
                    step: "02",
                    title: "Negotiate",
                    desc: "Invite all parties. Comments attach to specific clauses. Approvals are tracked by person, not by reply-all.",
                    icon: "💬",
                    color: "text-accent border-accent/30 bg-accent/10",
                  },
                  {
                    step: "03",
                    title: "Execute",
                    desc: "Signatures collected. Escrow locked. A cryptographic hash is minted the moment the agreement goes live.",
                    icon: "✍️",
                    color: "text-emerald-500 border-emerald-500/30 bg-emerald-500/10",
                  },
                  {
                    step: "04",
                    title: "Monitor",
                    desc: "Milestones trigger payments. Alerts fire automatically. The audit trail writes itself in real time.",
                    icon: "📡",
                    color: "text-amber-500 border-amber-500/30 bg-amber-500/10",
                  },
                ].map((phase, i) => (
                  <div key={phase.step} class="relative flex flex-col">
                    {/* Step number bubble */}
                    <div class={`w-10 h-10 rounded-full border flex items-center justify-center text-xs font-black mb-6 ${phase.color}`}>
                      {phase.step}
                    </div>
                    <p class="text-3xl mb-4">{phase.icon}</p>
                    <h3 class="text-2xl font-serif font-black text-foreground mb-3">{phase.title}</h3>
                    <p class="text-sm text-muted-foreground leading-relaxed">{phase.desc}</p>
                    {i < 3 && (
                      <div class="hidden lg:block absolute top-5 -right-3 text-muted-foreground/30 text-lg">→</div>
                    )}
                  </div>
                ))}
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* ─────────────────────────────────────────────────────────────
          SECTION 5 · WHO IT'S FOR (Context / Fit)
          Message: "This was built for organizations like yours."
          Segments the audience so each reader self-selects.
        ──────────────────────────────────────────────────────────────── */}
        <section class="py-20">
          <ScrollReveal animation="slide-up">
            <div class="grid lg:grid-cols-2 gap-12 items-center">
              <div class="space-y-6">
                <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground">Built for</p>
                <h2 class="text-4xl sm:text-5xl font-serif font-black text-foreground leading-tight">
                  Any organization where<br />agreements carry weight.
                </h2>
                <p class="text-base text-muted-foreground leading-7 max-w-md">
                  Whether you're a government procurement team, an enterprise
                  legal department, or a startup managing partner contracts —
                  if the stakes are high, MOU-Guru was built for you.
                </p>
                <a href="/solutions" class="inline-flex items-center gap-2 text-primary text-sm font-bold hover:gap-3 transition-all">
                  See all use cases →
                </a>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  {
                    title: "Public Sector",
                    desc: "Procurement agreements, vendor SLAs, and multi-agency MOUs — all tracked with accountability.",
                    icon: "🏛️",
                  },
                  {
                    title: "Enterprise",
                    desc: "Partner contracts, supply chain agreements, and compliance-heavy deals managed at scale.",
                    icon: "🏢",
                  },
                  {
                    title: "Multi-Party",
                    desc: "Consortia, JVs, and cross-border agreements with multiple signatories and milestone payments.",
                    icon: "🤝",
                  },
                ].map((seg) => (
                  <div
                    key={seg.title}
                    class="rounded-[2rem] border border-border/40 bg-background/60 p-6 hover:border-primary/30 hover:bg-background/80 transition-all duration-300"
                  >
                    <p class="text-3xl mb-4">{seg.icon}</p>
                    <h3 class="font-serif font-black text-foreground text-lg mb-2">{seg.title}</h3>
                    <p class="text-xs text-muted-foreground leading-relaxed">{seg.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* ─────────────────────────────────────────────────────────────
          SECTION 6 · TRUST SIGNALS (Why believe us)
          Message: "The platform is live, auditable, and provable."
          Numbers + the three pillars.
        ──────────────────────────────────────────────────────────────── */}
        <section class="rounded-[2.5rem] border border-border/20 bg-gradient-to-br from-primary/5 via-background to-background p-10 sm:p-16">
          <ScrollReveal animation="slide-up">
            <div class="grid lg:grid-cols-2 gap-16 items-center">
              <div class="space-y-8">
                <div>
                  <p class="text-xs uppercase tracking-[0.35em] text-primary mb-4">The Foundation</p>
                  <h2 class="text-4xl font-serif font-black text-foreground leading-tight">
                    Protocol.<br />Precision.<br />Partnership.
                  </h2>
                </div>
                <p class="text-base text-muted-foreground leading-7">
                  Three non-negotiables that shape every feature we build.
                  Not buzzwords — operational commitments baked into the architecture.
                </p>
                <a href="/about" class="inline-flex items-center gap-2 text-primary text-sm font-bold hover:gap-3 transition-all">
                  Read our philosophy →
                </a>
              </div>

              <div class="grid grid-cols-2 gap-4">
                {[
                  { n: "24+", label: "Live agreements tracked", icon: "📄" },
                  { n: "18", label: "Registered counterparties", icon: "🤝" },
                  { n: "12", label: "Cryptographic proofs anchored", icon: "🔐" },
                  { n: "100%", label: "Audit trail coverage", icon: "📡" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    class="rounded-[1.75rem] border border-border/30 bg-background/70 p-5 hover:-translate-y-1 transition-transform duration-300"
                  >
                    <p class="text-2xl mb-2">{stat.icon}</p>
                    <p class="text-3xl font-black text-foreground">{stat.n}</p>
                    <p class="text-[10px] uppercase tracking-widest text-muted-foreground mt-1">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* ─────────────────────────────────────────────────────────────
          SECTION 7 · THE CLOSE (CTA)
          Message: "You've seen the problem. You've seen the solution.
          Now it's your move."
          Clear, urgent, singular action.
        ──────────────────────────────────────────────────────────────── */}
        <section class="py-24 text-center space-y-8">
          <ScrollReveal animation="slide-up">
            <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground">
              Your move
            </p>
            <h2 class="text-5xl sm:text-6xl font-serif font-black text-foreground leading-[1.05] mt-4">
              Your next agreement<br />shouldn't be a liability.
            </h2>
            <p class="text-lg text-muted-foreground max-w-xl mx-auto leading-7 mt-6">
              Open the workspace and move your first agreement forward today.
              No PDF. No email chain. No excuses.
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
                Talk to the team
              </a>
            </div>
          </ScrollReveal>
        </section>

      </div>
    </PublicLayout>
  );
}
