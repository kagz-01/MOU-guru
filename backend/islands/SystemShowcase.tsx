import { useEffect, useRef, useState } from "preact/hooks";
import type { ComponentChildren, ComponentType } from "preact";
import {
  Bell as _Bell,
  CreditCard as _CreditCard,
  Lock as _Lock,
  MessageSquare as _MessageSquare,
  Search as _Search,
} from "lucide-preact";

const Bell = _Bell as ComponentType<any>;
const CreditCard = _CreditCard as ComponentType<any>;
const Lock = _Lock as ComponentType<any>;
const MessageSquare = _MessageSquare as ComponentType<any>;
const Search = _Search as ComponentType<any>;

// --- System UI Mocks for the Main Window ---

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
              County Water Supply Agreement v2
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
              Infrastructure SLA — Nairobi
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
            A
          </div>
          <span class="text-xs font-bold">Achieng (Legal)</span>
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
              "Liability capped at Ksh 65M per incident."
            </div>
            I'm comfortable pushing this to Ksh 97M.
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
      <div class="bg-background/60 backdrop-blur-xl border border-border/30 rounded-2xl p-4 flex items-center justify-between mb-2 shadow-sm">
        <div>
          <div class="text-[10px] text-muted-foreground uppercase font-bold tracking-widest mb-1">
            Escrow Balance
          </div>
          <div class="text-2xl font-black text-foreground font-mono">
            Ksh 325,000,000.00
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

      {/* Progress bar */}
      <div class="bg-background/40 rounded-xl border border-border/20 p-3">
        <div class="flex items-center justify-between mb-2">
          <span class="text-[9px] uppercase tracking-widest text-muted-foreground font-bold">
            Release Progress
          </span>
          <span class="text-[10px] font-mono text-emerald-500 font-bold">
            68% released
          </span>
        </div>
        <div class="h-1.5 bg-border/20 rounded-full overflow-hidden">
          <div
            class="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full"
            style={{ width: "68%" }}
          />
        </div>
      </div>

      <div class="space-y-3">
        <div class="text-[10px] uppercase font-bold tracking-widest text-primary/70">
          Milestones
        </div>
        <div class="bg-background/40 backdrop-blur-md rounded-xl border border-border/20 p-3 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500">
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
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                >
                </path>
              </svg>
            </div>
            <div>
              <div class="text-xs font-bold">Phase 1 Delivery</div>
              <div class="text-[10px] text-emerald-500 font-mono">
                Verified
              </div>
            </div>
          </div>
          <div class="text-right">
            <div class="text-xs font-bold text-emerald-500">
              +Ksh 65,000,000
            </div>
            <div class="text-[9px] text-emerald-500/70">Released</div>
          </div>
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
              <div class="text-xs font-bold">Compliance Review</div>
              <div class="text-[10px] text-primary font-mono">
                In Review
              </div>
            </div>
          </div>
          <div class="text-right">
            <div class="text-xs font-bold text-primary">+Ksh 97,500,000</div>
            <div class="text-[9px] text-primary/70">Awaiting Sign-off</div>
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
              +Ksh 162,500,000
            </div>
          </div>
        </div>
      </div>

      {/* Bottom stats */}
      <div class="pt-2 border-t border-white/5 grid grid-cols-3 gap-2">
        <div>
          <p class="text-[8px] uppercase tracking-widest text-muted-foreground font-black">
            Terms Tracked
          </p>
          <p class="text-xs font-black text-foreground font-mono">12/12</p>
        </div>
        <div>
          <p class="text-[8px] uppercase tracking-widest text-muted-foreground font-black">
            Parties
          </p>
          <p class="text-xs font-black text-foreground font-mono">4</p>
        </div>
        <div>
          <p class="text-[8px] uppercase tracking-widest text-muted-foreground font-black">
            Audit
          </p>
          <p class="text-xs font-black text-emerald-500 font-mono">100%</p>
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

function PartnerAlertsUI() {
  return (
    <div class="flex flex-col gap-4 p-6 h-full animate-fade-in font-sans">
      <div class="flex items-center gap-2 mb-2 text-xs font-bold uppercase tracking-widest text-foreground">
        <div class="w-2 h-2 bg-violet-500 rounded-full animate-pulse" />
        <span>Live Partner Notifications</span>
      </div>
      <div class="space-y-3">
        {[
          {
            name: "Wanjiku (CFO)",
            msg: "Approved Phase 1 payment",
            time: "30s ago",
            color: "emerald",
          },
          {
            name: "Odhiambo (Legal)",
            msg: "Reviewing clause 4.2",
            time: "5m ago",
            color: "amber",
          },
          {
            name: "Platform",
            msg: "Deadline reminder: Nov 15",
            time: "1h ago",
            color: "violet",
          },
        ].map((n) => (
          <div
            key={n.name}
            class="bg-background/60 backdrop-blur-xl p-3 rounded-xl border border-border/20 flex items-center gap-3"
          >
            <div
              class={`w-8 h-8 rounded-full bg-${n.color}-500/15 flex items-center justify-center text-${n.color}-500 font-bold text-[11px] shrink-0`}
            >
              {n.name[0]}
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-bold truncate">{n.name}</span>
                <span class="text-[9px] text-muted-foreground shrink-0 ml-2">
                  {n.time}
                </span>
              </div>
              <p class="text-[10px] text-muted-foreground truncate">{n.msg}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- Capability Card (used in the scrolling marquee) ---
function CapabilityCard({ tab, isActive, onClick }: {
  tab: {
    icon: ComponentChildren;
    colorClass: string;
    title: string;
    description: string;
  };
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      class={`shrink-0 w-[min(320px,45vw)] p-5 text-left rounded-[1.75rem] border transition-all duration-500 relative overflow-hidden ${
        isActive
          ? "border-primary/60 bg-background/80 backdrop-blur-xl shadow-[0_0_40px_-8px_rgba(var(--primary),0.45)] scale-[1.03]"
          : "border-border/20 bg-background/40 hover:border-primary/30 hover:bg-background/60"
      }`}
    >
      {isActive && (
        <div class="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent pointer-events-none" />
      )}
      <div class="relative z-10">
        <div
          class={`w-12 h-12 rounded-2xl ${tab.colorClass}/10 border ${
            tab.colorClass.replace("bg-", "border-")
          }/30 flex items-center justify-center text-2xl mb-4 ${
            isActive ? "shadow-[0_0_20px_rgba(var(--primary),0.3)]" : ""
          }`}
        >
          {tab.icon}
        </div>
        <h3
          class={`text-sm font-serif font-black mb-2 ${
            isActive ? "text-primary" : "text-foreground"
          }`}
        >
          {tab.title}
        </h3>
        <p class="text-[11px] leading-relaxed text-muted-foreground">
          {tab.description}
        </p>
        {isActive && (
          <div class="mt-3 flex items-center gap-1.5">
            <div class="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            <span class="text-[9px] uppercase tracking-widest text-primary font-bold">
              Showing now
            </span>
          </div>
        )}
      </div>
    </button>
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
      id: "search",
      icon: <Search class="w-5 h-5" />,
      colorClass: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
      title: "Semantic Agreement Search",
      description:
        "Find obligations, clauses and risks using natural language.",
    },
    {
      id: "negotiate",
      icon: <MessageSquare class="w-5 h-5" />,
      colorClass: "text-amber-accent bg-amber-accent/10 border-amber-accent/20",
      title: "Structured Negotiation",
      description:
        "Keep terms, discussions and decisions connected to the agreement.",
    },
    {
      id: "payments",
      icon: <CreditCard class="w-5 h-5" />,
      colorClass: "text-amber-400 bg-amber-400/10 border-amber-400/20",
      title: "Smart Escrow & Settlement",
      description: "Release value when verified conditions are satisfied.",
    },
    {
      id: "alerts",
      icon: <Bell class="w-5 h-5" />,
      colorClass: "text-teal-accent bg-teal-accent/10 border-teal-accent/20",
      title: "Partner Alerts",
      description: "Notify the right party when action is required.",
    },
    {
      id: "audit",
      icon: <Lock class="w-5 h-5" />,
      colorClass: "text-teal-400 bg-teal-400/10 border-teal-400/20",
      title: "Immutable Audit Trail",
      description: "Maintain a verifiable record of every critical event.",
    },
  ];

  // Auto-advance active tab
  useEffect(() => {
    const interval = setInterval(() => {
      setEngineState((prev) => (prev + 1) % featureTabs.length);
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  // Measure marquee track width
  useEffect(() => {
    const measure = () => {
      const track = trackRef.current;
      const primaryGroup = track?.querySelector("[data-loop='primary']") as
        | HTMLElement
        | null;
      if (primaryGroup) {
        const width = primaryGroup.offsetWidth;
        setTrackWidth(width);
        // Start with primary group centered — push duplicates off-screen
        const containerWidth = track?.parentElement?.offsetWidth || 0;
        const initialOffset = Math.max(0, (width - containerWidth) / 3);
        offsetRef.current = initialOffset;
        if (track) track.style.transform = `translateX(${-initialOffset}px)`;
      }
    };
    measure();
    globalThis.addEventListener("resize", measure);
    return () => globalThis.removeEventListener("resize", measure);
  }, []);

  // Animate the marquee — right to left
  useEffect(() => {
    const track = trackRef.current;
    if (!track || trackWidth === 0) return;

    const animate = () => {
      const speed = isHovered ? 0.3 : 1.2;
      offsetRef.current = (offsetRef.current + speed) % trackWidth;
      track.style.transform = `translateX(${-offsetRef.current}px)`;
      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isHovered, trackWidth]);

  const titleMap: Record<number, string> = {
    0: "Agreement Search",
    1: "Live Negotiation",
    2: "Live Agreement Control",
    3: "Partner Alerts",
    4: "Audit Timeline",
  };

  return (
    <section class="w-full py-12">
      <div class="w-full space-y-10">
        {/* === Main Window === */}
        <div class="relative overflow-hidden rounded-[2.5rem] border border-border/20 bg-background/20 shadow-[0_30px_120px_-24px_rgba(var(--primary),0.18)]">
          {/* Titlebar */}
          <div class="h-14 border-b border-border/10 bg-background/40 backdrop-blur-md flex items-center px-6 justify-between">
            <div class="flex items-center gap-2">
              <div class="w-3 h-3 bg-rose-500/80 rounded-full" />
              <div class="w-3 h-3 bg-amber-500/80 rounded-full" />
              <div class="w-3 h-3 bg-primary/80 rounded-full" />
            </div>
            <span class="text-[11px] font-bold uppercase tracking-[0.24em] text-muted-foreground">
              {titleMap[engineState] ?? "MOU-Guru Platform"}
            </span>
            <div class="w-16" />
          </div>

          {/* Content globalThis */}
          <div class="min-h-[480px] relative overflow-hidden bg-background/40 backdrop-blur-3xl">
            <div class="absolute -top-1/2 -left-1/4 w-full h-full bg-primary/10 blur-[120px] rounded-full animate-[spin_20s_linear_infinite]" />
            <div class="absolute -bottom-1/2 -right-1/4 w-full h-full bg-accent/10 blur-[120px] rounded-full animate-[spin_25s_linear_infinite_reverse]" />
            <div class="relative z-10 w-full h-full">
              {engineState === 0 && <SemanticSearchUI />}
              {engineState === 1 && <DiscussionUI />}
              {engineState === 2 && <SmartWalletUI />}
              {engineState === 3 && <PartnerAlertsUI />}
              {engineState === 4 && <TimelineUI />}
            </div>
          </div>
        </div>

        {/* === Section Header === */}
        <div class="space-y-2">
          <span class="text-xs font-bold uppercase tracking-[0.25em] text-primary">
            Agreement Infrastructure
          </span>
          <h2 class="text-3xl font-serif font-black text-foreground">
            Five capabilities. One agreement infrastructure.
          </h2>
          <p class="text-sm text-muted-foreground max-w-2xl leading-7">
            Click any card to preview it in the window above. Cards scroll
            continuously — hover to slow down.
          </p>
        </div>

        {/* === Scrolling Marquee === */}
        <div
          class="relative overflow-hidden"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {/* Fade edges */}
          <div class="pointer-events-none absolute left-0 top-0 h-full w-20 bg-gradient-to-r from-background to-transparent z-10" />
          <div class="pointer-events-none absolute right-0 top-0 h-full w-20 bg-gradient-to-l from-background to-transparent z-10" />

          {/* Moving track */}
          <div ref={trackRef} class="flex gap-5 w-max pb-2">
            {/* Primary group */}
            <div data-loop="primary" class="flex gap-5">
              {featureTabs.map((tab, idx) => (
                <CapabilityCard
                  key={tab.title}
                  tab={tab}
                  isActive={engineState === idx}
                  onClick={() => setEngineState(idx)}
                />
              ))}
            </div>
            {/* Duplicate for seamless loop */}
            <div data-loop="secondary" class="flex gap-5">
              {featureTabs.map((tab, idx) => (
                <CapabilityCard
                  key={`${tab.title}-copy`}
                  tab={tab}
                  isActive={engineState === idx}
                  onClick={() => setEngineState(idx)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
