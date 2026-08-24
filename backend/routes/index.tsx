import { Handlers, PageProps } from "$fresh/server.ts";
import PublicLayout from "../components/PublicLayout.tsx";
import ScrollReveal from "../islands/ScrollReveal.tsx";
import ParallaxSection from "../islands/ParallaxSection.tsx";
import SystemShowcase from "../islands/SystemShowcase.tsx";
import {
  Building2,
  File,
  FileText,
  Folder,
  Handshake,
  Key,
  Landmark,
  Lock,
  Mail,
  MessageSquare,
  PenTool,
  Radio,
} from "lucide-preact";
import HeroCanvas from "../islands/HeroCanvas.tsx";

export const handler: Handlers = {
  GET(_, ctx) {
    return ctx.render();
  },
};

export default function Home(_props: PageProps) {
  return (
    <PublicLayout>
      <div class="bg-background text-foreground space-y-0 selection:bg-primary/20">
        {
          /* ─────────────────────────────────────────────────────────────
          SECTION 1 · THE HOOK
          A living, interactive space-optimized hero.
          Combines a custom status widget mock + particle canvas.
        ──────────────────────────────────────────────────────────────── */
        }
        <section class="section-fullbleed relative overflow-hidden min-h-[650px] flex items-center bg-black/20">
          {/* Particle background */}
          <div class="absolute inset-0 bg-background/60">
            <HeroCanvas />
          </div>
          {/* Ambient gradient orbs */}
          <div class="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-emerald-accent/8 blur-[100px] animate-pulse-soft pointer-events-none" />
          <div
            class="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-emerald-accent/5 blur-[80px] animate-pulse-soft pointer-events-none"
            style={{ animationDelay: "-2s" }}
          />
          {/* Ambient grid lines */}
          <div class="absolute inset-0 opacity-[0.03] bg-[linear-gradient(rgba(255,255,255,1)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,1)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />

          {/* Radial mask overlay for deep readability */}
          <div class="absolute inset-0 bg-[radial-gradient(circle_at_20%_50%,rgba(9,9,11,0.92)_0%,rgba(9,9,11,0.5)_50%,transparent_100%)] pointer-events-none" />

          <div class="relative z-10 w-full grid lg:grid-cols-[1.1fr_0.9fr] gap-12 px-6 sm:px-10 lg:px-16 py-16 sm:py-20 lg:py-24 items-center">
            {/* Left Content Column */}
            <ScrollReveal
              animation="slide-up"
              class="flex flex-col justify-center space-y-8"
            >
              <div class="space-y-6">
                <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-primary/20 bg-primary/5 text-primary text-[10px] font-bold uppercase tracking-[0.22em] w-fit shadow-[0_0_15px_rgba(var(--primary),0.05)]">
                  <span class="relative flex h-1.5 w-1.5">
                    <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                    <span class="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary" />
                  </span>
                  Agreement Intelligence
                </div>
                <h1 class="type-hero font-serif font-black text-foreground">
                  Every MOU you sign<br />
                  <span class="gradient-text-enforce">
                    should enforce itself.
                  </span>
                </h1>
                <div class="space-y-4 text-[13px] text-muted-foreground/90 leading-relaxed border-l border-primary/20 pl-5 max-w-lg">
                  <p>
                    <span class="text-foreground font-bold">
                      You signed it. Then everyone forgot.
                    </span>{" "}
                    Deadlines passed with no one watching. Payments stalled
                    while nobody followed up. The agreement sat in a folder,
                    gathering digital dust.
                  </p>
                  <p class="text-foreground font-black text-sm">
                    MOU-Guru watches every clause, triggers every action, and
                    proves every signature — so nothing slips through the cracks
                    again.
                  </p>
                </div>
              </div>

              <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                <a
                  href="/login"
                  id="hero-cta-primary"
                  class="btn text-sm font-bold shadow-[0_0_40px_rgba(var(--primary),0.3)] hover:scale-[1.03] active:scale-[0.98] transition-all duration-300 text-center"
                >
                  Open the workspace
                </a>
                <a
                  href="/solutions"
                  id="hero-cta-secondary"
                  class="btn-outline bg-background/50 backdrop-blur-xl border-border/20 text-sm font-bold hover:bg-background/80 hover:border-primary/30 transition-all duration-300 text-center flex items-center justify-center gap-2 group/btn"
                >
                  See it in action
                  <span class="transition-transform duration-200 group-hover/btn:translate-x-1">
                    →
                  </span>
                </a>
              </div>

              {/* Stats */}
              <ParallaxSection
                speed={0.1}
                class="pt-4 border-t border-border/10 w-fit"
              >
                <div class="flex items-center gap-8">
                  {[
                    { n: "24+", label: "Active MOUs", color: "text-primary" },
                    {
                      n: "18",
                      label: "Parties Linked",
                      color: "text-emerald-accent",
                    },
                    {
                      n: "100%",
                      label: "Auditable",
                      color: "text-teal-accent",
                    },
                  ].map((s) => (
                    <div key={s.label} class="space-y-1">
                      <p
                        class={`text-2xl font-black font-mono tracking-tight ${s.color}`}
                      >
                        {s.n}
                      </p>
                      <p class="text-[9px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">
                        {s.label}
                      </p>
                    </div>
                  ))}
                </div>
              </ParallaxSection>
            </ScrollReveal>

            {/* Right Interactive Mock Widget Column */}
            <ScrollReveal
              animation="slide-left"
              class="hidden lg:flex justify-end relative"
            >
              <div class="w-full max-w-sm rounded-2xl border border-white/10 bg-black/60 backdrop-blur-2xl p-6 shadow-elevated space-y-6 relative overflow-hidden group hover:border-primary/30 transition-all duration-500">
                <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent pointer-events-none" />
                <div class="absolute -top-20 -right-20 w-40 h-40 rounded-full bg-primary/10 blur-[60px] animate-pulse-soft pointer-events-none" />

                {/* Simulated status bar */}
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <span class="relative flex h-2 w-2">
                      <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-accent opacity-75" />
                      <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-accent" />
                    </span>
                    <span class="text-[10px] font-mono uppercase tracking-widest text-emerald-accent font-bold">
                      Active Agreement
                    </span>
                  </div>
                  <span class="text-[9px] font-mono text-muted-foreground">
                    ID: MOU-4029
                  </span>
                </div>

                {/* Agreement Info */}
                <div class="space-y-1">
                  <h4 class="font-serif font-black text-foreground text-base tracking-tight leading-snug">
                    Inter-Agency Data Access Protocol
                  </h4>
                  <p class="text-xs text-muted-foreground">
                    Ministry of Education & State Statistics Dept
                  </p>
                </div>

                {/* Simulated Obligations Queue */}
                <div class="space-y-3 pt-2">
                  <p class="text-[9px] uppercase tracking-[0.25em] text-muted-foreground font-black">
                    Automated Actions
                  </p>

                  {[
                    {
                      title: "Quarterly Audit Sync",
                      status: "Triggered",
                      icon: <Radio class="w-3 h-3 text-primary" />,
                      color: "text-primary border-primary/20 bg-primary/5",
                      sub: "API verified 4 minutes ago",
                    },
                    {
                      title: "Compliance Review Signature",
                      status: "Pending",
                      icon: <PenTool class="w-3 h-3 text-amber-accent" />,
                      color:
                        "text-amber-accent border-amber-accent/20 bg-amber-accent/5",
                      sub: "Escalating in 2 days",
                    },
                  ].map((ob) => (
                    <div
                      key={ob.title}
                      class="flex items-start gap-3 p-3 rounded-xl border border-white/5 bg-white/[0.02]"
                    >
                      <div
                        class={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs shrink-0 ${ob.color}`}
                      >
                        {ob.icon}
                      </div>
                      <div class="flex-1 min-w-0">
                        <div class="flex items-center justify-between">
                          <p class="text-xs font-bold text-foreground truncate">
                            {ob.title}
                          </p>
                          <span class="text-[9px] font-mono text-muted-foreground font-semibold">
                            {ob.status}
                          </span>
                        </div>
                        <p class="text-[10px] text-muted-foreground/75 mt-0.5">
                          {ob.sub}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Simulated metrics overlay */}
                <div class="pt-4 border-t border-white/5 grid grid-cols-2 gap-4">
                  <div>
                    <p class="text-[8px] uppercase tracking-widest text-muted-foreground font-black">
                      Audit score
                    </p>
                    <p class="text-lg font-black text-emerald-accent font-mono">
                      100%
                    </p>
                  </div>
                  <div>
                    <p class="text-[8px] uppercase tracking-widest text-muted-foreground font-black">
                      Milestones
                    </p>
                    <p class="text-lg font-black text-foreground font-mono">
                      12/12
                    </p>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {
          /* ─────────────────────────────────────────────────────────────
          SECTION 2 · THE PROBLEM
          Sleek dark pain point grid cards with dynamic hovers.
        ──────────────────────────────────────────────────────────────── */
        }
        <section class="py-16 max-w-7xl mx-auto">
          <ScrollReveal animation="slide-up">
            <div class="text-center mb-16">
              <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground mb-4">
                The Old Way
              </p>
              <h2 class="type-display font-serif font-black text-foreground">
                Agreements signed.<br />
                <span class="bg-gradient-to-r from-muted-foreground/60 to-muted-foreground/20 bg-clip-text text-transparent">
                  Then forgotten.
                </span>
              </h2>
              <p class="type-body mt-5 text-muted-foreground max-w-3xl mx-auto">
                The agreement is executed — and immediately vanishes into inbox
                archives, detached shared drives, and unstructured chat strings.
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal animation="fade-in" delay={100}>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  icon: <Mail class="w-5 h-5 text-rose-accent" />,
                  title: "Follow-ups by email",
                  body:
                    "Unstructured updates are sent via email threads. They are ignored or buried, and milestones are missed.",
                  hoverAccent:
                    "group-hover:border-rose-accent/30 group-hover:bg-rose-accent/[0.02]",
                  tag: "Pain #1",
                  tagColor:
                    "text-rose-accent bg-rose-accent/10 border-rose-accent/20",
                },
                {
                  icon: <MessageSquare class="w-5 h-5 text-orange-accent" />,
                  title: "Negotiations in chat",
                  body:
                    "Key contract terms are agreed verbally in chats. Nothing is linked to the legal document. Disputes follow.",
                  hoverAccent:
                    "group-hover:border-amber-accent/30 group-hover:bg-amber-accent/[0.02]",
                  tag: "Pain #2",
                  tagColor:
                    "text-amber-accent bg-amber-accent/10 border-amber-accent/20",
                },
                {
                  icon: <Folder class="w-5 h-5 text-blue-accent" />,
                  title: "PDF archives",
                  body:
                    "Signed versions sit on static servers. Hard to locate, search, or audit when something breaks.",
                  hoverAccent:
                    "group-hover:border-orange-accent/30 group-hover:bg-orange-accent/[0.02]",
                  tag: "Pain #3",
                  tagColor:
                    "text-orange-accent bg-orange-accent/10 border-orange-accent/20",
                },
                {
                  icon: <Lock class="w-5 h-5 text-purple-accent" />,
                  title: "Blind execution",
                  body:
                    "No historical audit trails exist. Organizations have no centralized proof of who approved what.",
                  hoverAccent:
                    "group-hover:border-red-accent/30 group-hover:bg-red-accent/[0.02]",
                  tag: "Pain #4",
                  tagColor:
                    "text-red-accent bg-red-accent/10 border-red-accent/20",
                },
              ].map((p) => (
                <div
                  key={p.title}
                  class={`card-theme p-5 relative overflow-hidden group hover:scale-[1.02] transition-all duration-300 ${p.hoverAccent}`}
                >
                  <div class="flex items-center justify-between mb-4">
                    <span
                      class={`text-[9px] uppercase tracking-widest font-black px-2.5 py-1 rounded-md border ${p.tagColor}`}
                    >
                      {p.tag}
                    </span>
                    <p class="text-2xl transition-transform duration-300 group-hover:scale-110">
                      {p.icon}
                    </p>
                  </div>
                  <h3 class="text-sm font-serif font-black text-foreground mb-2 group-hover:text-primary transition-colors">
                    {p.title}
                  </h3>
                  <p class="text-[11px] text-muted-foreground leading-relaxed">
                    {p.body}
                  </p>
                </div>
              ))}
            </div>
          </ScrollReveal>

          {/* Bridge */}
          <ScrollReveal animation="fade-in" delay={150}>
            <div class="mt-16 text-center">
              <div class="inline-flex items-center gap-3 px-5 py-2.5 rounded-full border border-primary/20 bg-primary/5">
                <span class="text-primary text-xs font-bold uppercase tracking-wider">
                  MOU-Guru changes the protocol.
                </span>
                <span class="text-primary animate-bounce">↓</span>
              </div>
            </div>
          </ScrollReveal>
        </section>

        {
          /* ─────────────────────────────────────────────────────────────
          SECTION 3 · THE PLATFORM (Showcase)
          Real system showcase.
        ──────────────────────────────────────────────────────────────── */
        }
        <section class="py-16 max-w-7xl mx-auto">
          <ScrollReveal animation="slide-up">
            <div class="mb-12">
              <p class="text-xs uppercase tracking-[0.35em] text-primary font-bold mb-4">
                The Platform
              </p>
              <div class="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
                <h2 class="type-display font-serif font-black text-foreground">
                  Five capabilities.<br />One integrated workflow.
                </h2>
                <p class="type-body text-muted-foreground max-w-lg lg:text-right">
                  Examine each capability in detail. Everything communicates
                  within a single platform engine.
                </p>
              </div>
            </div>
          </ScrollReveal>
          <SystemShowcase />
        </section>

        {
          /* ─────────────────────────────────────────────────────────────
          SECTION 4 · THE JOURNEY
          Numbered timeline cards with hover connections.
        ──────────────────────────────────────────────────────────────── */
        }
        <section class="py-16 max-w-7xl mx-auto">
          <ScrollReveal animation="slide-up">
            <div class="text-center mb-16">
              <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground mb-4">
                The Journey
              </p>
              <h2 class="type-display font-serif font-black text-foreground">
                From clause to closure.
              </h2>
              <p class="type-body mt-5 text-muted-foreground max-w-3xl mx-auto">
                We organize the lifecycle of institutional agreements into four
                precise operational states.
              </p>
            </div>
          </ScrollReveal>

          <div class="relative">
            {/* Connecting line */}
            <div class="hidden lg:block absolute top-14 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent pointer-events-none" />

            <ScrollReveal animation="fade-in" delay={50}>
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  {
                    step: "01",
                    title: "Drafting",
                    icon: <FileText class="w-5 h-5 text-muted-foreground" />,
                    desc: "Collaborative editing with version control.",
                    color: "text-primary border-primary/20 bg-primary/5",
                  },
                  {
                    step: "02",
                    title: "Negotiation",
                    icon: (
                      <MessageSquare class="w-5 h-5 text-muted-foreground" />
                    ),
                    desc: "Inline comments and clause-level threads.",
                    color: "text-accent border-accent/20 bg-accent/5",
                  },
                  {
                    step: "03",
                    title: "Execution",
                    icon: <PenTool class="w-5 h-5 text-muted-foreground" />,
                    desc: "Cryptographic signatures and sealing.",
                    color:
                      "text-emerald-accent border-emerald-accent/20 bg-emerald-accent/5",
                  },
                  {
                    step: "04",
                    title: "Operations",
                    icon: <Radio class="w-5 h-5 text-muted-foreground" />,
                    desc: "Live tracking of obligations and payments.",
                    color:
                      "text-amber-accent border-amber-accent/20 bg-amber-accent/5",
                  },
                ].map((phase, i) => (
                  <div
                    key={phase.step}
                    class="relative flex flex-col group hover:scale-[1.02] transition-transform duration-300"
                  >
                    <div
                      class={`w-10 h-10 rounded-xl border flex items-center justify-center text-xs font-black mb-6 ${phase.color} transition-all duration-300 group-hover:scale-110`}
                    >
                      {phase.step}
                    </div>
                    <p class="text-3xl mb-4 transition-transform duration-300 group-hover:-translate-y-1">
                      {phase.icon}
                    </p>
                    <h3 class="text-sm font-serif font-black text-foreground mb-2">
                      {phase.title}
                    </h3>
                    <p class="text-[11px] text-muted-foreground leading-relaxed">
                      {phase.desc}
                    </p>
                    {i < 3 && (
                      <div class="hidden lg:block absolute top-5 -right-3 text-muted-foreground/20 text-lg pointer-events-none">
                        →
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </ScrollReveal>
          </div>
        </section>

        {
          /* ─────────────────────────────────────────────────────────────
          SECTION 5 · WHO IT'S FOR
        ──────────────────────────────────────────────────────────────── */
        }
        <section class="py-16 max-w-7xl mx-auto">
          <ScrollReveal animation="slide-up">
            <div class="grid lg:grid-cols-[0.8fr_1.2fr] gap-12 items-center">
              <div class="space-y-6">
                <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground">
                  Built for
                </p>
                <h2 class="type-display font-serif font-black text-foreground">
                  Agreements with weight.
                </h2>
                <p class="type-body text-muted-foreground max-w-lg">
                  From multi-agency public contracts to joint ventures and
                  enterprise supplies — if agreement execution demands
                  precision, MOU-Guru delivers.
                </p>
                <a
                  href="/solutions"
                  class="inline-flex items-center gap-2 text-primary text-sm font-bold hover:gap-3 transition-all group"
                >
                  See solutions
                  <span class="transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </a>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  {
                    title: "Government Agencies",
                    desc:
                      "For inter-departmental data sharing and compliance protocols.",
                    icon: <Landmark class="w-5 h-5 text-emerald-accent" />,
                  },
                  {
                    title: "Enterprise Ecosystems",
                    desc: "For managing complex supply chains and vendor SLAs.",
                    icon: <Building2 class="w-5 h-5 text-blue-accent" />,
                  },
                  {
                    title: "Joint Ventures",
                    desc:
                      "For high-stakes partnerships requiring absolute transparency.",
                    icon: <Handshake class="w-5 h-5 text-purple-accent" />,
                  },
                ].map((seg) => (
                  <div
                    key={seg.title}
                    class="card-theme p-5 hover:border-primary/30 hover:-translate-y-1 transition-all duration-300 group"
                  >
                    <p class="text-3xl mb-4 transition-transform group-hover:scale-105">
                      {seg.icon}
                    </p>
                    <h3 class="text-sm font-serif font-black text-foreground mb-2">
                      {seg.title}
                    </h3>
                    <p class="text-[11px] text-muted-foreground leading-relaxed">
                      {seg.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </section>

        {
          /* ─────────────────────────────────────────────────────────────
          SECTION 6 · TRUST SIGNALS
        ──────────────────────────────────────────────────────────────── */
        }
        <section class="py-16 max-w-7xl mx-auto">
          <ScrollReveal animation="slide-up">
            <div class="grid lg:grid-cols-[0.8fr_1.2fr] gap-16 items-center">
              <div class="space-y-6">
                <div>
                  <p class="text-xs uppercase tracking-[0.35em] text-primary mb-4">
                    The Foundation
                  </p>
                  <h2 class="type-display font-serif font-black text-foreground">
                    Protocol.<br />Precision.<br />Partnership.
                  </h2>
                </div>
                <p class="type-body text-muted-foreground max-w-lg">
                  Our three core architectural principles guide every single
                  workflow we enforce on the platform.
                </p>
                <a
                  href="/about"
                  class="inline-flex items-center gap-2 text-primary text-sm font-bold hover:gap-3 transition-all group"
                >
                  Read manifesto
                  <span class="transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </a>
              </div>

              <div class="grid grid-cols-2 gap-4">
                {[
                  {
                    n: "24+",
                    label: "Smart Contracts",
                    icon: <File class="w-5 h-5 text-emerald-accent" />,
                    color: "text-primary",
                  },
                  {
                    n: "18",
                    label: "Neutral Territory",
                    icon: <Handshake class="w-5 h-5 text-blue-accent" />,
                    color: "text-emerald-accent",
                  },
                  {
                    n: "12",
                    label: "Cryptographic Proof",
                    icon: <Key class="w-5 h-5 text-amber-accent" />,
                    color: "text-teal-accent",
                  },
                  {
                    n: "100%",
                    label: "Always On",
                    icon: <Radio class="w-5 h-5 text-purple-accent" />,
                    color: "text-amber-accent",
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    class="card-theme p-5 hover:border-primary/20 hover:-translate-y-1 transition-all duration-300"
                  >
                    <p class="text-2xl mb-2">{stat.icon}</p>
                    <p class={`text-2xl font-black font-mono ${stat.color}`}>
                      {stat.n}
                    </p>
                    <p class="text-[9px] uppercase tracking-widest text-muted-foreground mt-1 font-bold">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </section>

        {
          /* ─────────────────────────────────────────────────────────────
          SECTION 7 · THE CTA CLOSE
        ──────────────────────────────────────────────────────────────── */
        }
        <section class="py-16 mt-8 text-center space-y-8 max-w-7xl mx-auto bg-[radial-gradient(circle_at_center,rgba(var(--primary),0.03)_0%,transparent_70%)] rounded-[2.5rem]">
          <ScrollReveal animation="slide-up">
            <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground">
              Your move
            </p>
            <h2 class="type-display font-serif font-black text-foreground mt-4">
              Your next agreement<br />shouldn't be a liability.
            </h2>
            <p class="type-body text-muted-foreground max-w-3xl mx-auto mt-6">
              Launch the workspace and transform static documents into
              self-monitoring operational processes.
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
