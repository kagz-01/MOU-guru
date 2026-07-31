import { useEffect, useState } from "preact/hooks";

const SOLUTIONS = [
  {
    id: "compliance",
    title: "Supplier Tracking",
    description:
      "Track every vendor task, deadline, and follow-up in one clear view.",
    features: ["Live task status", "Auto reminders", "Delivery timeline"],
    background:
      "linear-gradient(135deg, rgba(16,185,129,0.18), rgba(16,185,129,0.05))",
    accent: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
    illustration: "compliance",
  },
  {
    id: "negotiation",
    title: "Deal Coordination",
    description:
      "Keep everyone aligned while you shape terms and move toward agreement.",
    features: ["Shared chat", "Quick approvals", "Clear comments"],
    background:
      "linear-gradient(135deg, rgba(59,130,246,0.18), rgba(59,130,246,0.05))",
    accent: "text-primary bg-primary/10 border-primary/20",
    illustration: "negotiation",
  },
  {
    id: "governance",
    title: "Approval trail",
    description: "Follow every edit and sign-off in one simple history.",
    features: ["Who changed what", "Record of every step", "Final sign-off"],
    background:
      "linear-gradient(135deg, rgba(245,158,11,0.18), rgba(245,158,11,0.05))",
    accent: "text-amber-500 bg-amber-500/10 border-amber-500/20",
    illustration: "governance",
  },
];

export default function SolutionsCarousel() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [step, setStep] = useState(0);

  // Auto advance solution and simulate activity
  useEffect(() => {
    const solutionTimer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % SOLUTIONS.length);
    }, 9000);
    const activityTimer = setInterval(() => {
      setStep((prev) => (prev + 1) % 3);
    }, 1800);
    return () => {
      clearInterval(solutionTimer);
      clearInterval(activityTimer);
    };
  }, []);

  const active = SOLUTIONS[activeIdx];

  const complianceSteps = [
    { label: "Supplier confirmed", width: "24%" },
    { label: "Order scheduled", width: "62%" },
    { label: "Delivery checked", width: "100%" },
  ];
  const negotiationPositions = ["0%", "14%", "28%"];
  const negotiationMessages = [
    "Send the draft to the partner.",
    "Review comments show up instantly.",
    "Approve the final wording together.",
  ];
  const governanceSteps = [
    { label: "Draft" },
    { label: "Review" },
    { label: "Sign" },
  ];
  const currentGovernance = governanceSteps.map((stepItem, idx) => ({
    ...stepItem,
    active: idx === step,
  }));

  return (
    <div class="relative">
      <div class="flex flex-wrap justify-center gap-4 mb-12">
        {SOLUTIONS.map((s, i) => (
          <button
            type="button"
            key={s.id}
            onClick={() => setActiveIdx(i)}
            class={`px-6 py-3 rounded-full text-xs font-bold uppercase tracking-widest transition-all duration-300 border ${
              activeIdx === i
                ? `${s.accent} shadow-lg shadow-current/30 scale-105 backdrop-blur-sm`
                : "border-border/30 bg-background/40 hover:bg-foreground/10 hover:border-foreground/20 text-muted-foreground"
            } ${activeIdx === i ? "text-foreground" : "text-muted-foreground"}`}
          >
            {s.title}
          </button>
        ))}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: Content */}
        <div class="lg:col-span-5 flex flex-col justify-center space-y-8 bg-background/40 backdrop-blur-2xl rounded-[2.5rem] p-10 md:p-12 border border-border/30 shadow-2xl relative overflow-hidden transition-colors duration-1000">
          <div
            class="absolute inset-0 opacity-40 pointer-events-none transition-all duration-1000"
            style={{ background: active.background }}
          />
          <div class="relative z-10 space-y-6">
            <h2 class="text-3xl md:text-4xl font-serif font-black text-foreground">
              {active.title}
            </h2>
            <p class="text-lg text-muted-foreground leading-relaxed">
              {active.description}
            </p>

            <div class="pt-6">
              <p class="text-[10px] font-black uppercase tracking-[0.2em] text-foreground/50 mb-4">
                Platform Capabilities Deployed
              </p>
              <div class="flex flex-wrap gap-2">
                {active.features.map((f) => (
                  <span
                    key={f}
                    class="px-3 py-1.5 rounded-lg border border-border/40 bg-background/60 text-xs font-bold"
                  >
                    {f}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Abstract UI Representation */}
        <div class="lg:col-span-7 h-[400px] md:h-[500px] bg-background/40 backdrop-blur-2xl rounded-[2.5rem] relative overflow-hidden border border-border/30 shadow-2xl transition-colors duration-1000 p-8 flex items-center justify-center">
          <div
            class="absolute inset-0 opacity-30 pointer-events-none transition-all duration-1000"
            style={{ background: active.background }}
          />

          <div class="relative z-10 w-full max-w-md bg-background/80 backdrop-blur-3xl rounded-[2rem] border border-border/20 shadow-2xl p-6 overflow-hidden">
            {active.illustration === "compliance" && (
              <div class="space-y-5 animate-fade-in">
                <div class="flex items-center gap-3 mb-4">
                  <div class="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-500 flex items-center justify-center">
                    <svg
                      viewBox="0 0 24 24"
                      class="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 12h6M9 16h6M9 8h6M7 20h10a2 2 0 002-2V6a2 2 0 00-2-2H7a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                  <div>
                    <div class="text-sm font-bold">Supplier tracking</div>
                    <div class="text-[10px] text-muted-foreground uppercase tracking-widest">
                      Watch the bar fill as each step completes
                    </div>
                  </div>
                </div>
                <div class="space-y-4">
                  <div class="flex items-center justify-between text-xs text-muted-foreground uppercase tracking-[0.18em]">
                    <span>Current step</span>
                    <span class="font-bold text-foreground">
                      {complianceSteps[step].label}
                    </span>
                  </div>
                  <div class="h-4 rounded-full bg-foreground/10 overflow-hidden">
                    <div
                      class="h-full rounded-full bg-emerald-500/70 transition-all duration-700"
                      style={{ width: complianceSteps[step].width }}
                    />
                  </div>
                </div>
                <div class="grid grid-cols-3 gap-3 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  {complianceSteps.map((item, idx) => (
                    <div
                      key={item.label}
                      class={`rounded-xl border px-2 py-2 text-center ${
                        idx === step
                          ? "border-emerald-500/40 bg-emerald-500/10 text-foreground"
                          : "border-border/20 bg-background/60"
                      }`}
                    >
                      {item.label}
                    </div>
                  ))}
                </div>
                <div class="text-xs uppercase tracking-[0.2em] text-foreground/50">
                  This panel updates automatically every few seconds.
                </div>
              </div>
            )}

            {active.illustration === "negotiation" && (
              <div class="space-y-4 animate-fade-in">
                <div class="flex items-center gap-3 mb-4">
                  <div class="w-10 h-10 rounded-xl bg-primary/20 text-primary flex items-center justify-center">
                    <svg
                      viewBox="0 0 24 24"
                      class="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M7 8h10M7 12h8M7 16h6"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                  <div>
                    <div class="text-sm font-bold">Deal coordination</div>
                    <div class="text-[10px] text-muted-foreground uppercase tracking-widest">
                      Active chat actions move across the screen
                    </div>
                  </div>
                </div>
                <div class="relative h-40 overflow-hidden rounded-[1.5rem] bg-background/70 border border-border/20 p-4 flex items-center">
                  <div
                    class="w-[70%] rounded-2xl bg-primary/15 border border-primary/30 p-4 text-sm text-foreground shadow-lg shadow-primary/10 transition-all duration-700"
                    style={{
                      transform: `translateX(${negotiationPositions[step]})`,
                    }}
                  >
                    {negotiationMessages[step]}
                  </div>
                </div>
                <div class="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-foreground/50">
                  {negotiationMessages.map((_, idx) => (
                    <span
                      key={idx}
                      class={`h-2 w-2 rounded-full ${
                        idx === step ? "bg-primary" : "bg-border"
                      }`}
                    />
                  ))}
                  Current chat step updates automatically.
                </div>
              </div>
            )}

            {active.illustration === "governance" && (
              <div class="space-y-4 animate-fade-in">
                <div class="flex items-center gap-3 mb-6">
                  <div class="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-500 flex items-center justify-center">
                    <svg
                      viewBox="0 0 24 24"
                      class="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 11c1.657 0 3-1.343 3-3V5a3 3 0 00-6 0v3c0 1.657 1.343 3 3 3z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M5 11h14a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2z"
                      />
                    </svg>
                  </div>
                  <div>
                    <div class="text-sm font-bold">Approval trail</div>
                    <div class="text-[10px] text-muted-foreground uppercase tracking-widest">
                      Every edit and signature in one clean view
                    </div>
                  </div>
                </div>
                <div class="space-y-4">
                  {currentGovernance.map((stage, idx) => (
                    <div key={stage.label} class="flex items-center gap-3">
                      <div
                        class={`w-4 h-4 rounded-full transition-all duration-500 ${
                          stage.active
                            ? "bg-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.35)]"
                            : "bg-border"
                        }`}
                      />
                      <div
                        class={`flex-1 rounded-2xl border p-3 transition-all duration-500 ${
                          stage.active
                            ? "border-amber-500/40 bg-amber-500/10 text-foreground"
                            : "border-border/20 bg-background/40 text-muted-foreground"
                        }`}
                      >
                        <div class="text-xs uppercase tracking-[0.18em]">
                          {stage.label}
                        </div>
                        {stage.active && (
                          <div class="mt-2 text-[11px] text-muted-foreground">
                            Next step is final sign-off.
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
