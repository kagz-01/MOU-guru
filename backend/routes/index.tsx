import { Handlers, PageProps } from "$fresh/server.ts";
import PublicLayout from "../components/PublicLayout.tsx";
import ScrollReveal from "../islands/ScrollReveal.tsx";
import ParallaxSection from "../islands/ParallaxSection.tsx";
import SystemShowcase from "../islands/SystemShowcase.tsx";
import {
  IconBuildingSmall,
  IconChat,
  IconFileSmall,
  IconFileTextSmall,
  IconFolderSmall,
  IconHandshake,
  IconKeySmall,
  IconLandmarkSmall,
  IconLockSmall,
  IconMail,
  IconPenSmall,
  IconRadioSmall,
} from "../components/Icons.tsx";
import HeroCanvas from "../islands/HeroCanvas.tsx";
import HeroNetworkGraphic from "../islands/HeroNetworkGraphic.tsx";
import { isDemoPreviewEnabled } from "../../utils/demo_preview.ts";

export const handler: Handlers = {
  GET(_, ctx) {
    return ctx.render();
  },
};

export default function Home(_props: PageProps) {
  const demoEnabled = isDemoPreviewEnabled();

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
        {/* We use data-theme="dark" to lock this section into the dark theme variables permanently */}
        <section
          id="public-hero"
          data-theme="dark"
          class="section-fullbleed relative overflow-hidden flex items-center bg-background text-foreground h-[min(680px,88dvh)] md:h-[75vh] md:min-h-[520px] md:max-h-[800px]"
        >
          {/* Particle background */}
          <div class="absolute inset-0 bg-background/60">
            <HeroCanvas />
          </div>
          {/* Ambient gradient orbs */}
          <div
            class="absolute top-1/4 left-1/4 w-96 h-96 rounded-full blur-[100px] animate-pulse-soft pointer-events-none"
            style={{ backgroundColor: "hsl(var(--ambient-1) / 0.08)" }}
          />
          <div
            class="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full blur-[80px] animate-pulse-soft pointer-events-none"
            style={{
              backgroundColor: "hsl(var(--ambient-2) / 0.05)",
              animationDelay: "-2s",
            }}
          />
          {/* Ambient grid lines */}
          <div class="absolute inset-0 opacity-[0.03] bg-[linear-gradient(rgba(255,255,255,1)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,1)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />

          {/* The Hero Network Graphic (constellation) */}
          <HeroNetworkGraphic />

          {/* Radial mask — fades left side for text readability */}
          <div
            class="absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse 70% 100% at 25% 50%, rgba(9,9,11,0.95) 0%, rgba(9,9,11,0.5) 40%, transparent 70%)",
            }}
          />

          {/* ── Content grid — never overflows the section ── */}
          <div
            class="relative z-10 w-full grid lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)] gap-6 px-4 sm:px-10 lg:px-14 items-center py-8 md:py-0"
            style={{ maxHeight: "100%" }}
          >
            {/* ── LEFT: Hero text ── */}
            <ScrollReveal
              animation="slide-up"
              class="flex flex-col justify-center gap-4"
            >
              {/* Badge */}
              <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/20 bg-primary/5 text-primary text-[10px] font-bold uppercase tracking-[0.22em] w-fit">
                <span class="relative flex h-1.5 w-1.5">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                  <span class="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary" />
                </span>
                Smart Agreement Intelligence
              </div>

              {/* Headline */}
              <h1 class="type-hero font-serif font-black text-foreground leading-[0.98]">
                Every MOU you sign<br />
                <span class="gradient-text-enforce">
                  should enforce itself.
                </span>
              </h1>

              {/* Subtitle */}
              <p class="text-sm sm:text-[13px] text-muted-foreground/90 leading-relaxed max-w-md">
                MOU-Guru gives every agreement the structure, intelligence, and
                auditability it needs — so nothing slips through the cracks
                again.
              </p>

              {/* Feature pills */}
              <div class="hidden sm:flex flex-wrap gap-x-5 gap-y-2">
                {[
                  { label: "AI-Powered Clarity", icon: "sparkle" },
                  { label: "Automated Enforcement", icon: "shield" },
                  { label: "Complete Audit Trail", icon: "check" },
                ].map((f) => (
                  <div
                    key={f.label}
                    class="flex items-center gap-1.5 text-[11px] text-muted-foreground"
                  >
                    {f.icon === "sparkle" && (
                      <svg
                        class="w-3.5 h-3.5 text-primary shrink-0"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path d="M12 2l2.09 6.26L20.18 10l-6.09 1.74L12 18l-2.09-6.26L3.82 10l6.09-1.74L12 2z" />
                      </svg>
                    )}
                    {f.icon === "shield" && (
                      <svg
                        class="w-3.5 h-3.5 text-primary shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2.5"
                      >
                        <path
                          d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        />
                        <path
                          d="M9 12l2 2 4-4"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        />
                      </svg>
                    )}
                    {f.icon === "check" && (
                      <svg
                        class="w-3.5 h-3.5 text-primary shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2.5"
                      >
                        <path
                          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        />
                        <rect
                          x="9"
                          y="3"
                          width="6"
                          height="4"
                          rx="1"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        />
                        <path
                          d="M9 14l2 2 4-4"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        />
                      </svg>
                    )}
                    <span class="font-semibold">{f.label}</span>
                  </div>
                ))}
              </div>

              {/* CTAs */}
              <div class="grid grid-cols-1 sm:flex sm:flex-wrap items-stretch sm:items-center gap-3 pt-2">
                <a
                  href={demoEnabled ? "/login?demo=1" : "/login"}
                  id="hero-cta-primary"
                  class="btn bg-primary text-primary-foreground border-none text-[11px] font-bold uppercase tracking-wider shadow-[0_0_30px_rgba(var(--glow-color),0.2)] hover:shadow-[0_0_50px_rgba(var(--glow-color),0.4)] hover:scale-[1.03] active:scale-[0.98] transition-all duration-300 px-6 py-3.5 rounded-xl w-full sm:w-auto"
                >
                  {demoEnabled ? "EXPLORE THE DEMO" : "OPEN THE WORKSPACE"}{" "}
                  &rarr;
                </a>
                <a
                  href="/solutions"
                  id="hero-cta-secondary"
                  class="btn-outline bg-transparent border-border/30 text-foreground text-[11px] font-bold uppercase tracking-wider hover:border-primary/50 transition-all duration-300 flex items-center justify-center gap-2 group/btn px-6 py-3.5 rounded-xl w-full sm:w-auto"
                >
                  SEE IT IN ACTION
                  <span class="transition-transform duration-200 group-hover/btn:translate-x-1 text-primary">
                    &#9654;
                  </span>
                </a>
              </div>

              {/* Stats */}
              <div class="hidden sm:flex items-center gap-8 pt-4 border-t border-border/10">
                <div class="flex items-center gap-8 px-5 py-3 rounded-xl border border-border/10 bg-white/[0.02]">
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
                    <div key={s.label} class="space-y-0.5">
                      <p
                        class={`text-xl font-black font-mono tracking-tight ${s.color}`}
                      >
                        {s.n}
                      </p>
                      <p class="text-[9px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">
                        {s.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </ScrollReveal>

            {/* ── RIGHT: Widget card ── */}
            <ScrollReveal
              animation="slide-left"
              class="hidden lg:flex justify-end items-center"
            >
              <div class="relative w-[360px] rounded-2xl border border-white/[0.06] bg-[#0d0d10]/85 shadow-[0_0_60px_-15px_rgba(0,0,0,0.9)] backdrop-blur-2xl p-5 z-20 overflow-hidden">
                <div class="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent" />

                {/* Header */}
                <div class="flex items-center justify-between mb-4">
                  <div class="flex items-center gap-2">
                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.9)]" />
                    <span class="text-[9px] uppercase tracking-widest text-emerald-500 font-bold">
                      ACTIVE AGREEMENT
                    </span>
                  </div>
                  <span class="text-[9px] text-muted-foreground font-mono">
                    ID: MOU-4029
                  </span>
                </div>

                {/* Title */}
                <div class="mb-4">
                  <h3 class="text-base font-serif font-bold text-foreground leading-snug">
                    Inter-Agency Data Access Protocol
                  </h3>
                  <p class="text-[10px] text-muted-foreground/80 mt-0.5">
                    Ministry of Education &amp; State Statistics Dept
                  </p>
                </div>

                {/* Actions */}
                <div class="space-y-2">
                  <p class="text-[8px] uppercase tracking-widest text-muted-foreground font-black mb-1.5">
                    Automated Actions
                  </p>
                  {[
                    {
                      title: "Quarterly Audit Sync",
                      status: "Triggered",
                      icon: (
                        <svg
                          class="w-3 h-3 text-emerald-400"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <circle cx="12" cy="12" r="6" fill="currentColor" />
                        </svg>
                      ),
                      statusColor: "text-emerald-400 bg-emerald-400/10",
                      color: "border-white/[0.04] bg-white/[0.02]",
                      sub: "API verified • 4 min ago",
                    },
                    {
                      title: "Compliance Review Signature",
                      status: "Pending",
                      icon: (
                        <svg
                          class="w-3 h-3 text-amber-400"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M3 21v-3l11-11 3 3L6 21H3z"
                            fill="currentColor"
                          />
                        </svg>
                      ),
                      statusColor: "text-amber-400 bg-amber-400/10",
                      color: "border-white/[0.04] bg-white/[0.02]",
                      sub: "Escalating in 2 days",
                    },
                    {
                      title: "Secure Document Vault",
                      status: "Secure",
                      icon: (
                        <svg
                          class="w-3 h-3 text-blue-400"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <rect
                            x="4"
                            y="10"
                            width="16"
                            height="10"
                            rx="2"
                            fill="currentColor"
                          />
                          <path
                            d="M8 10V8a4 4 0 018 0v2"
                            stroke="currentColor"
                            stroke-width="1"
                            fill="none"
                          />
                        </svg>
                      ),
                      statusColor: "text-blue-400 bg-blue-400/10",
                      color: "border-white/[0.04] bg-white/[0.02]",
                      sub: "256-bit encrypted",
                    },
                  ].map((ob) => (
                    <div
                      key={ob.title}
                      class={`flex items-center gap-3 p-2.5 rounded-xl border ${ob.color}`}
                    >
                      <div class="w-7 h-7 rounded-lg border border-white/5 bg-black/50 flex items-center justify-center shrink-0">
                        {ob.icon}
                      </div>
                      <div class="flex-1 min-w-0 flex items-center justify-between gap-2">
                        <div class="min-w-0">
                          <p class="text-[10px] font-bold text-foreground truncate">
                            {ob.title}
                          </p>
                          <p class="text-[9px] text-muted-foreground truncate">
                            {ob.sub}
                          </p>
                        </div>
                        <span
                          class={`text-[8px] font-bold px-1.5 py-0.5 rounded shrink-0 ${ob.statusColor}`}
                        >
                          {ob.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Metrics */}
                <div class="mt-4 pt-3 border-t border-white/[0.06] grid grid-cols-2 gap-3">
                  <div>
                    <p class="text-[8px] uppercase tracking-widest text-muted-foreground font-bold">
                      Audit score
                    </p>
                    <p class="text-lg font-bold text-emerald-400 font-sans tracking-tight">
                      100%
                    </p>
                  </div>
                  <div>
                    <p class="text-[8px] uppercase tracking-widest text-muted-foreground font-bold">
                      Milestones
                    </p>
                    <p class="text-lg font-bold text-foreground font-sans tracking-tight">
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
        <section class="py-12 sm:py-16 lg:py-20">
          <ScrollReveal animation="slide-up">
            <div class="text-center mb-16">
              <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground mb-4">
                The Old Way
              </p>
              <h2 class="type-display font-serif font-black text-foreground">
                Signed is not<br />
                <span class="bg-gradient-to-r from-muted-foreground/60 to-muted-foreground/20 bg-clip-text text-transparent">
                  the same as managed.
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
                  icon: (
                    <svg
                      class="w-5 h-5 text-rose-accent"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                      <rect
                        x="3"
                        y="6"
                        width="18"
                        height="12"
                        rx="2"
                        stroke="currentColor"
                        stroke-width="1.2"
                        fill="none"
                      />
                    </svg>
                  ),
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
                  icon: (
                    <svg
                      class="w-5 h-5 text-orange-accent"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linejoin="round"
                        fill="none"
                      />
                    </svg>
                  ),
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
                  icon: (
                    <svg
                      class="w-5 h-5 text-amber-accent"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"
                        stroke="currentColor"
                        stroke-width="1.2"
                        fill="none"
                      />
                    </svg>
                  ),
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
                  icon: (
                    <svg
                      class="w-5 h-5 text-rose-accent"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <rect
                        x="4"
                        y="11"
                        width="16"
                        height="9"
                        rx="2"
                        stroke="currentColor"
                        stroke-width="1.2"
                        fill="none"
                      />
                      <path
                        d="M8 11V9a4 4 0 018 0v2"
                        stroke="currentColor"
                        stroke-width="1.2"
                        stroke-linecap="round"
                      />
                    </svg>
                  ),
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
        <section class="py-12 sm:py-16 lg:py-20">
          <ScrollReveal animation="slide-up">
            <div class="mb-8 sm:mb-12">
              <p class="text-xs uppercase tracking-[0.35em] text-primary font-bold mb-4">
                The Platform
              </p>
              <div class="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
                <h2 class="type-display font-serif font-black text-foreground">
                  Five capabilities.<br />One agreement infrastructure.
                </h2>
                <p class="type-body text-muted-foreground max-w-lg lg:text-right">
                  Every conversation, clause, obligation and outcome operates
                  within one connected system.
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
        <section class="py-12 sm:py-16 lg:py-20">
          <ScrollReveal animation="slide-up">
            <div class="text-center mb-16">
              <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground mb-4">
                The Journey
              </p>
              <h2 class="type-display font-serif font-black text-foreground">
                From clause to closure.
              </h2>
              <p class="type-body mt-5 text-muted-foreground max-w-3xl mx-auto">
                One continuous system for moving agreements from draft to
                accountable execution.
              </p>
            </div>
          </ScrollReveal>

          <div class="relative">
            {/* Connecting line */}
            <div class="hidden lg:block absolute top-14 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent pointer-events-none" />

            <ScrollReveal animation="fade-in" delay={50}>
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
                {[
                  {
                    step: "01",
                    title: "Drafting",
                    icon: (
                      <svg
                        class="w-5 h-5 text-muted-foreground"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"
                          stroke="currentColor"
                          stroke-width="1.2"
                          fill="none"
                        />
                        <polyline
                          points="14 2 14 8 20 8"
                          stroke="currentColor"
                          stroke-width="1.2"
                          fill="none"
                        />
                      </svg>
                    ),
                    actions: ["Create", "Structure", "Define"],
                    color: "text-primary border-primary/20 bg-primary/5",
                  },
                  {
                    step: "02",
                    title: "Negotiation",
                    icon: (
                      <svg
                        class="w-5 h-5 text-muted-foreground"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
                          stroke="currentColor"
                          stroke-width="1.2"
                          fill="none"
                        />
                      </svg>
                    ),
                    actions: ["Align", "Collaborate", "Approve"],
                    color: "text-accent border-accent/20 bg-accent/5",
                  },
                  {
                    step: "03",
                    title: "Execution",
                    icon: (
                      <svg
                        class="w-5 h-5 text-muted-foreground"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M3 21v-3l11-11 3 3L6 21H3z"
                          fill="currentColor"
                        />
                      </svg>
                    ),
                    actions: ["Formalize", "Assign", "Activate"],
                    color:
                      "text-emerald-accent border-emerald-accent/20 bg-emerald-accent/5",
                  },
                  {
                    step: "04",
                    title: "Operations",
                    icon: (
                      <svg
                        class="w-5 h-5 text-muted-foreground"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <circle cx="12" cy="12" r="6" fill="currentColor" />
                      </svg>
                    ),
                    actions: ["Monitor", "Enforce", "Audit"],
                    color:
                      "text-amber-accent border-amber-accent/20 bg-amber-accent/5",
                  },
                ].map((phase, i) => (
                  <div
                    key={phase.step}
                    class="relative flex flex-row sm:flex-col items-start gap-4 sm:gap-0 p-4 sm:p-0 rounded-xl border border-border/30 sm:border-0 bg-card/40 sm:bg-transparent group hover:border-primary/30 sm:hover:border-0 transition-all duration-300"
                  >
                    <div
                      class={`w-10 h-10 shrink-0 rounded-xl border flex items-center justify-center text-xs font-black mb-0 sm:mb-6 ${phase.color} transition-all duration-300 group-hover:scale-110`}
                    >
                      {phase.step}
                    </div>
                    <p class="hidden sm:block text-3xl mb-4 transition-transform duration-300 group-hover:-translate-y-1">
                      {phase.icon}
                    </p>
                    <h3 class="text-sm font-serif font-black text-foreground mb-2">
                      {phase.title}
                    </h3>
                    <div class="flex flex-col gap-1">
                      {phase.actions.map((a) => (
                        <p
                          key={a}
                          class="text-[11px] text-muted-foreground leading-relaxed"
                        >
                          {a}
                        </p>
                      ))}
                    </div>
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
        <section class="py-12 sm:py-16 lg:py-20">
          <ScrollReveal animation="slide-up">
            <div class="grid lg:grid-cols-[0.8fr_1.2fr] gap-8 lg:gap-12 items-center">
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
                    icon: (
                      <svg
                        class="w-5 h-5 text-emerald-accent"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M3 11h18M5 11l7-6 7 6M4 20h16"
                          stroke="currentColor"
                          stroke-width="1.2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        />
                      </svg>
                    ),
                  },
                  {
                    title: "Enterprise Ecosystems",
                    desc: "For managing complex supply chains and vendor SLAs.",
                    icon: (
                      <svg
                        class="w-5 h-5 text-amber-accent"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <rect
                          x="3"
                          y="4"
                          width="18"
                          height="16"
                          rx="2"
                          stroke="currentColor"
                          stroke-width="1.2"
                          fill="none"
                        />
                        <path
                          d="M8 8h1M12 8h1M16 8h1M8 12h1M12 12h1M16 12h1"
                          stroke="currentColor"
                          stroke-width="1"
                          stroke-linecap="round"
                        />
                      </svg>
                    ),
                  },
                  {
                    title: "Joint Ventures",
                    desc:
                      "For high-stakes partnerships requiring absolute transparency.",
                    icon: (
                      <svg
                        class="w-5 h-5 text-teal-accent"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="m11 17 2 2a1 1 0 1 0 3-3"
                          stroke="currentColor"
                          stroke-width="1.2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        />
                        <path
                          d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81"
                          stroke="currentColor"
                          stroke-width="1.2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        />
                      </svg>
                    ),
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
        <section class="py-12 sm:py-16 lg:py-20">
          <ScrollReveal animation="slide-up">
            <div class="grid lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-16 items-center">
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
                    n: "20+",
                    label: "Smart Contracts",
                    icon: (
                      <svg
                        class="w-5 h-5 text-emerald-accent"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"
                          stroke="currentColor"
                          stroke-width="1.2"
                          fill="none"
                        />
                      </svg>
                    ),
                    color: "text-primary",
                  },
                  {
                    n: "15",
                    label: "Neutral Territory",
                    icon: (
                      <svg
                        class="w-5 h-5 text-amber-accent"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="m11 17 2 2a1 1 0 1 0 3-3"
                          stroke="currentColor"
                          stroke-width="1.2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        />
                        <path
                          d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81"
                          stroke="currentColor"
                          stroke-width="1.2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        />
                      </svg>
                    ),
                    color: "text-emerald-accent",
                  },
                  {
                    n: "10",
                    label: "Cryptographic Proof",
                    icon: (
                      <svg
                        class="w-5 h-5 text-amber-accent"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M7 14a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"
                          stroke="currentColor"
                          stroke-width="1.2"
                          fill="none"
                        />
                        <path
                          d="M7 14v6h6"
                          stroke="currentColor"
                          stroke-width="1.2"
                          stroke-linecap="round"
                        />
                      </svg>
                    ),
                    color: "text-teal-accent",
                  },
                  {
                    n: "100%",
                    label: "Always On",
                    icon: (
                      <svg
                        class="w-5 h-5 text-teal-accent"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <circle cx="12" cy="12" r="6" fill="currentColor" />
                      </svg>
                    ),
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
        <section class="py-12 sm:py-16 lg:py-20 mt-4 sm:mt-8 text-center space-y-6 sm:space-y-8 bg-[radial-gradient(circle_at_center,rgba(var(--primary),0.03)_0%,transparent_70%)] rounded-2xl sm:rounded-[2.5rem]">
          <ScrollReveal animation="slide-up">
            <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground">
              Your move
            </p>
            <h2 class="type-display font-serif font-black text-foreground mt-4">
              The agreement doesn't end<br />when it's signed.
            </h2>
            <p class="type-body text-muted-foreground max-w-3xl mx-auto mt-6">
              It begins operating. Launch the workspace and transform static
              documents into self-executing operational processes.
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
