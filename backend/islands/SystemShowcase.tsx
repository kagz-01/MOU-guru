import { useEffect, useRef, useState } from "preact/hooks";

// --- System UI Mocks for the Left Window ---

function SemanticSearchUI() {
  return (
    <div class="flex flex-col gap-4 p-6 h-full animate-fade-in font-sans">
      <div class="relative bg-background/50 backdrop-blur-2xl rounded-2xl border border-primary/20 p-2 shadow-inner">
        <div class="flex items-center gap-3 px-3 py-2">
          <svg
            class="w-4 h-4 text-primary"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <span class="text-xs text-muted-foreground flex-1">
            "Find clauses with performance penalties"
          </span>
          <div class="px-2 py-0.5 bg-primary/20 text-primary text-[9px] rounded font-bold">
            ↵ ENTER
          </div>
        </div>
      </div>

      <div class="space-y-3 mt-4">
        <div class="bg-background/80 backdrop-blur-xl p-4 rounded-xl border border-border/30 hover:border-primary/50 transition-colors">
          <div class="flex items-center justify-between mb-2">
            <span class="text-[10px] uppercase font-bold text-primary">
              High Match
            </span>
            <span class="text-[10px] text-muted-foreground">
              Logistics Agreement v2
            </span>
          </div>
          <p class="text-xs leading-relaxed text-foreground/80">
            ...Supplier is subject to a{" "}
            <span class="bg-amber-500/20 text-amber-500 font-bold px-1 rounded">
              5% performance penalty
            </span>{" "}
            if delivery is delayed beyond Q3 2026.
          </p>
        </div>

        <div class="bg-background/80 backdrop-blur-xl p-4 rounded-xl border border-border/10 opacity-70">
          <div class="flex items-center justify-between mb-2">
            <span class="text-[10px] uppercase font-bold text-primary/70">
              Medium Match
            </span>
            <span class="text-[10px] text-muted-foreground">
              Tech Infrastructure SLA
            </span>
          </div>
          <p class="text-xs leading-relaxed text-foreground/80">
            ...uptime fails below 99.9%, penalty credits will be applied...
          </p>
        </div>
      </div>
    </div>
  );
}

function DiscussionUI() {
  return (
    <div class="flex flex-col h-full animate-fade-in font-sans bg-background/30 relative">
      <div class="p-4 border-b border-border/10 flex items-center justify-between backdrop-blur-md">
        <div class="flex items-center gap-2">
          <div class="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-[10px] font-bold text-primary">
            J
          </div>
          <span class="text-xs font-bold">Juliet (Legal)</span>
        </div>
        <span class="text-[9px] bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-full uppercase tracking-wider">
          Online
        </span>
      </div>

      <div class="flex-1 p-4 space-y-4 overflow-hidden">
        <div class="flex flex-col gap-1 items-end">
          <div class="bg-primary/10 border border-primary/20 text-primary p-3 rounded-2xl rounded-tr-sm text-xs max-w-[80%]">
            Can we adjust the penalty cap here?
          </div>
        </div>

        <div class="flex flex-col gap-1 items-start">
          <div class="bg-background/60 border border-border/30 p-3 rounded-2xl rounded-tl-sm text-xs max-w-[80%]">
            <div class="text-[9px] uppercase tracking-widest text-muted-foreground mb-1">
              🔗 Clause Reference
            </div>
            <div class="pl-2 border-l-2 border-primary mb-2 text-[10px] text-foreground/70 italic">
              "Liability capped at $500,000 per incident."
            </div>
            I'm comfortable pushing this to $750k.
          </div>
        </div>
      </div>

      <div class="p-4 mt-auto">
        <div class="bg-background/80 rounded-xl border border-border/30 p-2 flex items-center">
          <span class="text-[10px] text-muted-foreground pl-2">
            Type a message...
          </span>
        </div>
      </div>
    </div>
  );
}

function SmartWalletUI() {
  return (
    <div class="flex flex-col gap-4 p-6 h-full animate-fade-in font-sans">
      <div class="bg-background/60 backdrop-blur-xl border border-border/30 rounded-2xl p-4 flex items-center justify-between mb-4 shadow-sm">
        <div>
          <div class="text-[10px] text-muted-foreground uppercase font-bold tracking-widest mb-1">
            Escrow Balance
          </div>
          <div class="text-2xl font-black text-foreground font-mono">
            $2,500,000.00
          </div>
        </div>
        <div class="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500 font-bold border border-emerald-500/30">
          <svg
            class="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            >
            </path>
          </svg>
        </div>
      </div>

      <div class="space-y-3">
        <div class="text-[10px] uppercase font-bold tracking-widest text-primary/70">
          Pending Milestones
        </div>

        <div class="bg-background/40 backdrop-blur-md rounded-xl border border-border/20 p-3 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <svg
                class="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                >
                </path>
              </svg>
            </div>
            <div>
              <div class="text-xs font-bold">Phase 1 Delivery</div>
              <div class="text-[10px] text-muted-foreground font-mono">
                Triggers Daraja Payout
              </div>
            </div>
          </div>
          <div class="text-right">
            <div class="text-xs font-bold text-emerald-500">+$500,000</div>
            <div class="text-[9px] text-emerald-500/70">Awaiting Sign-off</div>
          </div>
        </div>

        <div class="bg-background/40 backdrop-blur-md rounded-xl border border-border/20 p-3 flex items-center justify-between opacity-60">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 rounded-full bg-border/20 flex items-center justify-center text-muted-foreground">
              <svg
                class="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8V7z"
                >
                </path>
              </svg>
            </div>
            <div>
              <div class="text-xs font-bold text-muted-foreground">
                Final Acceptance
              </div>
              <div class="text-[10px] text-muted-foreground font-mono">
                Locked
              </div>
            </div>
          </div>
          <div class="text-right">
            <div class="text-xs font-bold text-muted-foreground">
              +$2,000,000
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TimelineUI() {
  return (
    <div class="flex flex-col gap-4 p-6 h-full animate-fade-in font-sans">
      <div class="flex items-center gap-2 mb-4 text-xs font-bold uppercase tracking-widest text-foreground">
        <div class="w-2 h-2 bg-accent rounded-full animate-pulse" />
        <span>Cryptographic Audit Trail</span>
      </div>

      <div class="relative pl-4 space-y-6 before:absolute before:inset-y-0 before:left-[11px] before:w-[2px] before:bg-border/20">
        <div class="relative">
          <div class="absolute -left-[21px] w-4 h-4 rounded-full bg-background border-2 border-primary z-10" />
          <div class="bg-background/60 backdrop-blur-xl p-3 rounded-xl border border-primary/20">
            <div class="flex justify-between items-center mb-1">
              <span class="text-[10px] font-bold text-primary">
                Agreement Executed
              </span>
              <span class="text-[9px] text-muted-foreground">Just now</span>
            </div>
            <span class="text-[9px] font-mono text-muted-foreground bg-foreground/5 px-1 rounded">
              Hash: 0x8f2a...c9b4
            </span>
          </div>
        </div>

        <div class="relative opacity-70">
          <div class="absolute -left-[21px] w-4 h-4 rounded-full bg-background border-2 border-amber-500 z-10" />
          <div class="bg-background/40 p-3 rounded-xl border border-border/10">
            <div class="flex justify-between items-center mb-1">
              <span class="text-[10px] font-bold text-amber-500">
                Party Invited
              </span>
              <span class="text-[9px] text-muted-foreground">2 hours ago</span>
            </div>
            <span class="text-[9px] text-muted-foreground">
              WhatsApp Magic Link Sent
            </span>
          </div>
        </div>

        <div class="relative opacity-50">
          <div class="absolute -left-[21px] w-4 h-4 rounded-full bg-background border-2 border-border z-10" />
          <div class="bg-background/40 p-3 rounded-xl border border-border/10">
            <div class="flex justify-between items-center mb-1">
              <span class="text-[10px] font-bold text-foreground">
                Draft Created
              </span>
              <span class="text-[9px] text-muted-foreground">1 day ago</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Independent Pillar Animations for the Right Side ---

function FeatureIcon(
  { icon, colorClass, isActive }: {
    icon: string;
    colorClass: string;
    isActive: boolean;
  },
) {
  return (
    <div
      class="relative w-16 h-16 shrink-0 flex items-center justify-center transition-transform duration-300"
      style={{ transform: isActive ? "scale(1.1)" : "scale(1)" }}
    >
      <div
        class={`absolute inset-0 ${colorClass} opacity-10 rounded-2xl ${
          isActive ? "animate-pulse" : ""
        }`}
      />
      <div
        class={`relative w-full h-full rounded-2xl border ${
          colorClass.replace("bg-", "border-").replace("/10", "/30")
        } flex items-center justify-center text-2xl ${
          isActive ? "shadow-[0_0_15px_rgba(var(--primary),0.5)]" : ""
        }`}
      >
        {icon}
      </div>
    </div>
  );
}

export default function SystemShowcase() {
  const [engineState, setEngineState] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const [trackWidth, setTrackWidth] = useState(0);

  const featureTabs = [
    {
      icon: "🔍",
      colorClass: "bg-primary",
      title: "Semantic Search Engine",
      description:
        "Search across your entire portfolio using plain language. The engine finds key clauses, deadlines, and risks instantly.",
    },
    {
      icon: "💬",
      colorClass: "bg-accent",
      title: "Hybrid Negotiation",
      description:
        "Discuss terms in one place and keep every comment attached to the exact clause it belongs to.",
    },
    {
      icon: "💳",
      colorClass: "bg-emerald-500",
      title: "Smart Escrow & Wallet",
      description:
        "Hold funds securely and release payments only when the agreement conditions have been met.",
    },
    {
      icon: "🔔",
      colorClass: "bg-violet-500",
      title: "Partner Alerts",
      description:
        "Send trusted reminders and approval notices directly to each party’s dashboard.",
    },
    {
      icon: "🔐",
      colorClass: "bg-primary",
      title: "Immutable Audit Trail",
      description:
        "Every edit and signature is recorded with proof so your execution history is easy to trust.",
    },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setEngineState((prev) => (prev + 1) % featureTabs.length);
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const measure = () => {
      const track = trackRef.current;
      const primaryGroup = track?.querySelector("[data-loop='primary']") as
        | HTMLElement
        | null;
      if (primaryGroup) {
        setTrackWidth(primaryGroup.offsetWidth);
      }
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || trackWidth === 0) return;

    const animate = () => {
      const speed = isHovered ? 0.18 : 0.72;
      offsetRef.current = (offsetRef.current + speed) % trackWidth;
      track.style.transform = `translateX(${-offsetRef.current}px)`;
      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isHovered, trackWidth]);

  return (
    <section class="w-full py-12 bg-background/5">
      <div class="w-full max-w-none mx-auto px-0 space-y-12">
        <div class="relative overflow-hidden rounded-[2.5rem] border border-border/20 bg-background/20 shadow-[0_30px_120px_-24px_rgba(var(--primary),0.18)]">
          <div class="h-16 border-b border-border/10 bg-background/40 backdrop-blur-md flex items-center px-6 justify-between">
            <div class="flex items-center gap-2.5">
              <div class="w-3 h-3 bg-rose-500/80 rounded-full" />
              <div class="w-3 h-3 bg-amber-500/80 rounded-full" />
              <div class="w-3 h-3 bg-primary/80 rounded-full" />
            </div>
            <span class="text-[11px] font-bold uppercase tracking-[0.24em] text-muted-foreground">
              {engineState === 0 && "Semantic Search"}
              {engineState === 1 && "Live Negotiation"}
              {engineState === 2 && "Escrow Dashboard"}
              {engineState === 3 && "Audit Timeline"}
            </span>
          </div>

          <div class="min-h-[540px] relative overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.08),_transparent_45%)]">
            {engineState === 0 && <SemanticSearchUI />}
            {engineState === 1 && <DiscussionUI />}
            {engineState === 2 && <SmartWalletUI />}
            {engineState === 3 && <TimelineUI />}
          </div>
        </div>

        <div class="space-y-6">
          <div class="space-y-6">
            <div class="space-y-3 max-w-3xl">
              <span class="text-xs font-bold uppercase tracking-[0.25em] text-primary">
                Core Capabilities
              </span>
              <div class="space-y-2">
                <h2 class="text-4xl font-serif font-black text-foreground tracking-tight">
                  Five capabilities, visible at once.
                </h2>
                <p class="max-w-2xl text-sm text-muted-foreground leading-7">
                  A compact row of cards with enough breathing room so each
                  capability feels clear and purposeful.
                </p>
              </div>
            </div>
          </div>

          <div class="relative overflow-hidden">
            <div
              ref={trackRef}
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
              class="flex gap-4 pb-4 overflow-hidden"
            >
              <div data-loop="primary" class="flex gap-4">
                {featureTabs.map((tab, idx) => {
                  const isActive = engineState === idx;
                  return (
                    <button
                      key={tab.title}
                      onClick={() => setEngineState(idx)}
                      class={`snap-center min-w-[180px] sm:min-w-[200px] lg:min-w-[220px] xl:min-w-[240px] flex-shrink-0 rounded-[1.75rem] border p-4 text-left transition-all duration-300 ${
                        isActive
                          ? "border-primary/50 bg-background/95 shadow-[0_24px_80px_-24px_rgba(var(--primary),0.35)] scale-[1.02]"
                          : "border-border/20 bg-background/80 hover:border-primary/30"
                      }`}
                    >
                      <div class="flex items-center gap-3 mb-4">
                        <FeatureIcon
                          icon={tab.icon}
                          colorClass={tab.colorClass}
                          isActive={isActive}
                        />
                        <div>
                          <h3
                            class={`text-lg font-serif font-black ${
                              isActive ? "text-primary" : "text-foreground"
                            }`}
                          >
                            {tab.title}
                          </h3>
                          <p class="text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
                            {isActive ? "Showing now" : "Hover to slow"}
                          </p>
                        </div>
                      </div>
                      <p class="text-sm leading-6 text-muted-foreground">
                        {tab.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div data-loop="secondary" class="flex gap-4">
                {featureTabs.map((tab, idx) => {
                  const isActive = engineState === idx;
                  return (
                    <button
                      key={`${tab.title}-copy`}
                      onClick={() => setEngineState(idx)}
                      class={`snap-center min-w-[180px] sm:min-w-[200px] lg:min-w-[220px] xl:min-w-[240px] flex-shrink-0 rounded-[1.75rem] border p-4 text-left transition-all duration-300 ${
                        isActive
                          ? "border-primary/50 bg-background/95 shadow-[0_24px_80px_-24px_rgba(var(--primary),0.35)] scale-[1.02]"
                          : "border-border/20 bg-background/80 hover:border-primary/30"
                      }`}
                    >
                      <div class="flex items-center gap-3 mb-4">
                        <FeatureIcon
                          icon={tab.icon}
                          colorClass={tab.colorClass}
                          isActive={isActive}
                        />
                        <div>
                          <h3
                            class={`text-lg font-serif font-black ${
                              isActive ? "text-primary" : "text-foreground"
                            }`}
                          >
                            {tab.title}
                          </h3>
                          <p class="text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
                            {isActive ? "Showing now" : "Hover to slow"}
                          </p>
                        </div>
                      </div>
                      <p class="text-sm leading-6 text-muted-foreground">
                        {tab.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div class="pointer-events-none absolute left-0 top-0 h-full w-24 bg-gradient-to-r from-background to-transparent" />
            <div class="pointer-events-none absolute right-0 top-0 h-full w-24 bg-gradient-to-l from-background to-transparent" />
          </div>
        </div>
      </div>
    </section>
  );
}
