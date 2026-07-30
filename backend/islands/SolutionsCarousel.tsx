import { useEffect, useState, useRef } from "preact/hooks";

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
    description:
      "Follow every edit and sign-off in one simple history.",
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
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  // Auto advance solution and simulate activity
  useEffect(() => {
    const solutionTimer = setInterval(() => {
      if (!isPaused) setActiveIdx((prev) => (prev + 1) % SOLUTIONS.length);
    }, 9000);
    const activityTimer = setInterval(() => {
      setStep((prev) => (prev + 1) % 3);
    }, 1800);
    return () => {
      clearInterval(solutionTimer);
      clearInterval(activityTimer);
    };
  }, [isPaused]);

  // Scroll the active card into center view when it changes
  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;
    const cards = el.querySelectorAll<HTMLElement>("[data-card]");
    const target = cards[activeIdx];
    if (target) {
      const left = target.offsetLeft - (el.clientWidth - target.clientWidth) / 2;
      el.scrollTo({ left, behavior: "smooth" });
    }
  }, [activeIdx]);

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
          <button type="button"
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
        <div class="lg:col-span-7 h-[400px] md:h-[460px] bg-background/40 backdrop-blur-2xl rounded-[2.5rem] relative overflow-hidden border border-border/30 shadow-2xl transition-colors duration-1000 p-6">
          <div
            class="absolute inset-0 opacity-30 pointer-events-none transition-all duration-1000"
            style={{ background: active.background }}
          />

          <div class="relative z-10 w-full h-full flex flex-col">
            <div class="flex items-center justify-between mb-4">
              <div class="text-sm font-bold uppercase tracking-widest text-muted-foreground">Showcase</div>
              <div class="flex items-center gap-2">
                <button
                  aria-label="Prev"
                  class="btn ghost rounded-full p-2"
                  onClick={() => {
                    const prev = (activeIdx - 1 + SOLUTIONS.length) % SOLUTIONS.length;
                    setActiveIdx(prev);
                  }}
                >
                  ‹
                </button>
                <button
                  aria-label="Next"
                  class="btn ghost rounded-full p-2"
                  onClick={() => {
                    const next = (activeIdx + 1) % SOLUTIONS.length;
                    setActiveIdx(next);
                  }}
                >
                  ›
                </button>
              </div>
            </div>

            <div class="flex-1 flex items-center">
              <div
                ref={(el) => (carouselRef.current = el)}
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
                class="w-full overflow-x-auto hide-scrollbar snap-x snap-mandatory flex gap-4 py-4"
                role="listbox"
                aria-label="Solutions carousel"
              >
                {SOLUTIONS.map((s, i) => (
                  <div
                    data-card
                    role="option"
                    aria-selected={activeIdx === i}
                    key={s.id}
                    onClick={() => setActiveIdx(i)}
                    class={`min-w-[220px] sm:min-w-[260px] md:min-w-[300px] lg:min-w-[320px] snap-center rounded-2xl p-4 border border-border/20 bg-background/80 shadow-md cursor-pointer transition-transform duration-300 ${activeIdx === i ? "scale-105 shadow-lg" : "hover:scale-102"}`}
                  >
                    <div class="flex items-start gap-3">
                      <div class={`w-10 h-10 rounded-lg flex items-center justify-center ${s.accent}`}> 
                        <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div class="flex-1">
                        <div class="text-sm font-bold text-foreground">{s.title}</div>
                        <div class="text-xs text-muted-foreground mt-1">{s.description}</div>
                        <div class="mt-3 flex flex-wrap gap-2">
                          {s.features.map((f) => (
                            <span key={f} class="text-[11px] px-2 py-1 rounded-md bg-background/60 border border-border/20">{f}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
