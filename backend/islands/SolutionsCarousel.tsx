import { useEffect, useState } from "preact/hooks";
import { Handshake, Lock, Package } from "lucide-preact";

const SOLUTIONS = [
  {
    id: "supplier",
    tag: "Use Case 01",
    title: "Supplier & Vendor Management",
    problem:
      "Vendor deadlines missed. Follow-up emails unanswered. No one knows what was agreed.",
    outcome:
      "Every task, deadline, and delivery confirmation lives in one tracked view — with auto-reminders that fire before the deadline, not after.",
    features: [
      "Live task status",
      "Auto reminders",
      "Delivery timeline",
      "Supplier scorecards",
    ],
    accent: "emerald",
    accentColor: "rgb(16,185,129)",
    icon: <Package class="w-6 h-6" />,
    steps: [
      { label: "Supplier confirmed", pct: 24 },
      { label: "Order scheduled", pct: 62 },
      { label: "Delivery verified", pct: 100 },
    ],
  },
  {
    id: "negotiation",
    tag: "Use Case 02",
    title: "Multi-Party Deal Coordination",
    problem:
      "Terms discussed on WhatsApp. Comments buried in email threads. Nobody's sure what version is final.",
    outcome:
      "All parties negotiate inside the agreement itself. Every comment threads to the exact clause. Approvals are collected by person, not by reply-all.",
    features: [
      "Clause-level comments",
      "Party approval tracking",
      "Version history",
      "Shared workspace",
    ],
    accent: "blue",
    accentColor: "rgb(59,130,246)",
    icon: <Handshake class="w-6 h-6" />,
    steps: [
      { label: "Draft shared", pct: 30 },
      { label: "Parties reviewing", pct: 65 },
      { label: "Approved by all", pct: 100 },
    ],
  },
  {
    id: "governance",
    tag: "Use Case 03",
    title: "Compliance & Approval Trails",
    problem:
      "Audits fail because nobody can prove who approved what. Signatures are scattered across documents and inboxes.",
    outcome:
      "Every edit, approval, and signature is hashed and timestamped. One clean timeline from first draft to final execution — always provable.",
    features: [
      "Cryptographic hashing",
      "Immutable timeline",
      "Who changed what",
      "Final sign-off proof",
    ],
    accent: "amber",
    accentColor: "rgb(245,158,11)",
    icon: <Lock class="w-6 h-6" />,
    steps: [
      { label: "Draft reviewed", pct: 33 },
      { label: "Sign-offs collected", pct: 66 },
      { label: "Hash anchored", pct: 100 },
    ],
  },
];

type Solution = typeof SOLUTIONS[0];

function LiveDemo({ solution, step }: { solution: Solution; step: number }) {
  const currentStep = solution.steps[step % solution.steps.length];
  const accentCls = solution.accent === "emerald"
    ? {
      bar: "bg-emerald-500",
      ring: "ring-emerald-500/30",
      text: "text-emerald-500",
      border: "border-emerald-500/40",
      bg: "bg-emerald-500/10",
    }
    : solution.accent === "blue"
    ? {
      bar: "bg-primary",
      ring: "ring-primary/30",
      text: "text-primary",
      border: "border-primary/40",
      bg: "bg-primary/10",
    }
    : {
      bar: "bg-amber-500",
      ring: "ring-amber-500/30",
      text: "text-amber-500",
      border: "border-amber-500/40",
      bg: "bg-amber-500/10",
    };

  return (
    <div class="h-full flex flex-col gap-4 animate-fade-in">
      {/* Mock window titlebar */}
      <div class="flex items-center gap-2 pb-3 border-b border-border/20">
        <div class="w-2.5 h-2.5 rounded-full bg-rose-500/60" />
        <div class="w-2.5 h-2.5 rounded-full bg-amber-500/60" />
        <div class="w-2.5 h-2.5 rounded-full bg-emerald-500/60" />
        <span class="ml-3 text-[10px] uppercase tracking-widest text-muted-foreground font-bold">
          {solution.title} — Live View
        </span>
      </div>

      {/* Progress bar */}
      <div class="space-y-2">
        <div class="flex justify-between items-center text-[10px] uppercase tracking-widest text-muted-foreground">
          <span>Current stage</span>
          <span class={`font-bold ${accentCls.text}`}>{currentStep.label}</span>
        </div>
        <div class="h-3 rounded-full bg-foreground/8 overflow-hidden">
          <div
            class={`h-full rounded-full ${accentCls.bar} transition-all duration-1000`}
            style={{ width: `${currentStep.pct}%` }}
          />
        </div>
        <div class="flex justify-between text-[9px] text-muted-foreground/60">
          <span>0%</span>
          <span>{currentStep.pct}% complete</span>
          <span>100%</span>
        </div>
      </div>

      {/* Step tiles */}
      <div class="grid grid-cols-3 gap-2 flex-1">
        {solution.steps.map((s, i) => {
          const active = i === (step % solution.steps.length);
          const done = i < (step % solution.steps.length);
          return (
            <div
              key={s.label}
              class={`rounded-2xl border p-3 flex flex-col items-center justify-center text-center gap-1.5 transition-all duration-500 ${
                active
                  ? `${accentCls.border} ${accentCls.bg} ${accentCls.ring} ring-1`
                  : done
                  ? "border-border/30 bg-background/80"
                  : "border-border/15 bg-background/40 opacity-50"
              }`}
            >
              <span class="text-lg">
                {done ? "✓" : active ? solution.icon : "○"}
              </span>
              <span
                class={`text-[9px] uppercase tracking-widest font-bold ${
                  active ? accentCls.text : "text-muted-foreground"
                }`}
              >
                {s.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Live activity pulse */}
      <div class="flex items-center gap-2 pt-1">
        <span
          class={`w-1.5 h-1.5 rounded-full ${accentCls.bar} animate-pulse`}
        />
        <span class="text-[9px] uppercase tracking-widest text-muted-foreground">
          Live · updating automatically
        </span>
      </div>
    </div>
  );
}

export default function SolutionsCarousel() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const solutionTimer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % SOLUTIONS.length);
      setStep(0);
    }, 8000);
    const stepTimer = setInterval(() => {
      setStep((prev) => (prev + 1) % 3);
    }, 2200);
    return () => {
      clearInterval(solutionTimer);
      clearInterval(stepTimer);
    };
  }, []);

  const active = SOLUTIONS[activeIdx];

  const accentMap: Record<string, string> = {
    emerald: "text-emerald-500 bg-emerald-500/10 border-emerald-500/30",
    blue: "text-primary bg-primary/10 border-primary/30",
    amber: "text-amber-500 bg-amber-500/10 border-amber-500/30",
  };

  return (
    <div class="space-y-8">
      {/* Scenario tabs */}
      <div class="flex flex-wrap gap-3">
        {SOLUTIONS.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              setActiveIdx(i);
              setStep(0);
            }}
            class={`px-5 py-2.5 rounded-full text-[11px] font-bold uppercase tracking-[0.18em] transition-all duration-300 border ${
              activeIdx === i
                ? `${accentMap[s.accent]} shadow-lg scale-105`
                : "border-border/25 bg-background/40 hover:bg-foreground/5 text-muted-foreground"
            }`}
          >
            {s.tag} · {s.title}
          </button>
        ))}
      </div>

      {/* Main panel */}
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch min-h-[480px]">
        {/* Left: Context + Features */}
        <div class="lg:col-span-5 rounded-[2.5rem] border border-border/25 bg-background/50 backdrop-blur-2xl p-8 md:p-10 relative overflow-hidden shadow-xl flex flex-col justify-between">
          <div
            class="absolute inset-0 opacity-30 pointer-events-none transition-all duration-1000"
            style={{
              background:
                `radial-gradient(ellipse at top left, ${active.accentColor}22, transparent 65%)`,
            }}
          />
          <div class="relative z-10 space-y-6">
            <div>
              <p
                class={`text-[10px] uppercase tracking-[0.3em] font-bold mb-3 ${
                  active.accent === "emerald"
                    ? "text-emerald-500"
                    : active.accent === "blue"
                    ? "text-primary"
                    : "text-amber-500"
                }`}
              >
                {active.tag}
              </p>
              <p class="text-2xl mb-3">{active.icon}</p>
              <h3 class="text-3xl font-serif font-black text-foreground mb-3 leading-tight">
                {active.title}
              </h3>
            </div>

            {/* Problem */}
            <div class="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-4">
              <p class="text-[9px] uppercase tracking-widest text-rose-400 font-bold mb-2">
                The old way
              </p>
              <p class="text-sm text-muted-foreground leading-relaxed">
                {active.problem}
              </p>
            </div>

            {/* Outcome */}
            <div
              class={`rounded-2xl border p-4 ${
                active.accent === "emerald"
                  ? "border-emerald-500/20 bg-emerald-500/5"
                  : active.accent === "blue"
                  ? "border-primary/20 bg-primary/5"
                  : "border-amber-500/20 bg-amber-500/5"
              }`}
            >
              <p
                class={`text-[9px] uppercase tracking-widest font-bold mb-2 ${
                  active.accent === "emerald"
                    ? "text-emerald-500"
                    : active.accent === "blue"
                    ? "text-primary"
                    : "text-amber-500"
                }`}
              >
                With MOU-Guru
              </p>
              <p class="text-sm text-foreground/80 leading-relaxed">
                {active.outcome}
              </p>
            </div>
          </div>

          {/* Feature chips */}
          <div class="relative z-10 pt-4">
            <p class="text-[9px] uppercase tracking-[0.25em] text-muted-foreground/50 font-bold mb-3">
              Platform capabilities used
            </p>
            <div class="flex flex-wrap gap-2">
              {active.features.map((f) => (
                <span
                  key={f}
                  class="px-3 py-1 rounded-lg border border-border/30 bg-background/60 text-xs font-bold text-foreground/70"
                >
                  {f}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Live demo window */}
        <div class="lg:col-span-7 rounded-[2.5rem] border border-border/25 bg-background/50 backdrop-blur-2xl p-8 relative overflow-hidden shadow-xl">
          <div
            class="absolute inset-0 opacity-20 pointer-events-none transition-all duration-1000"
            style={{
              background:
                `radial-gradient(ellipse at bottom right, ${active.accentColor}33, transparent 60%)`,
            }}
          />
          <div class="relative z-10 h-full">
            <LiveDemo solution={active} step={step} />
          </div>
        </div>
      </div>
    </div>
  );
}
