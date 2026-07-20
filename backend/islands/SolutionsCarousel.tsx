import { useEffect, useState } from "preact/hooks";

const SOLUTIONS = [
  {
    id: "gov",
    title: "Government & Cross-Border Mandates",
    subtitle: "Public Sector Autonomy",
    description:
      "Diplomatic and inter-governmental MOUs often span decades and involve complex, multi-agency deliverables. MOU-Guru ensures that diplomatic promises are actively monitored, providing real-time alerts to designated officials before critical international deadlines are missed.",
    icon: (
      <svg
        class="w-8 h-8 text-primary"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        stroke-width="2"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
    visual: (
      <div class="relative w-full h-full flex items-center justify-center">
        <div class="absolute inset-0 bg-primary/10 rounded-full animate-pulse blur-3xl" />
        <div class="relative w-48 h-48 border-[1px] border-primary/30 rounded-full flex items-center justify-center shadow-[0_0_50px_var(--primary)] animate-[spin_20s_linear_infinite]">
          <div class="w-32 h-32 border border-primary/50 rounded-full flex items-center justify-center animate-[spin_10s_linear_infinite_reverse]">
            <div class="w-16 h-16 bg-primary/20 rounded-full backdrop-blur-sm border border-primary shadow-[0_0_20px_var(--primary)]" />
          </div>
        </div>
      </div>
    ),
  },
  {
    id: "b2b",
    title: "B2B Enterprise Supply Chains",
    subtitle: "Commercial Precision",
    description:
      "In enterprise supply chains, a missed vendor deliverable can cause cascading failures. Our autonomous engine tracks every service level agreement (SLA), automatically calculates penalty windows, and drafts compliance warnings without requiring your legal team to intervene.",
    icon: (
      <svg
        class="w-8 h-8 text-accent"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        stroke-width="2"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
        />
      </svg>
    ),
    visual: (
      <div class="relative w-full h-full flex items-center justify-center">
        <div class="absolute inset-0 bg-accent/10 rounded-full animate-pulse blur-3xl" />
        <div class="relative flex flex-col gap-4">
          <div class="w-48 h-12 glass-card border border-accent/40 rounded-xl flex items-center px-4 shadow-[0_0_20px_var(--accent)] animate-[slideRight_4s_ease-in-out_infinite]">
            <div class="w-3 h-3 bg-accent rounded-full animate-pulse" />
            <div class="ml-4 h-2 w-24 bg-accent/50 rounded-full" />
          </div>
          <div class="w-56 h-12 glass-card border border-accent/20 rounded-xl flex items-center px-4 animate-[slideRight_4s_ease-in-out_infinite_1s]">
            <div class="w-3 h-3 bg-accent/50 rounded-full" />
            <div class="ml-4 h-2 w-32 bg-accent/30 rounded-full" />
          </div>
          <div class="w-40 h-12 glass-card border border-accent/20 rounded-xl flex items-center px-4 animate-[slideRight_4s_ease-in-out_infinite_2s]">
            <div class="w-3 h-3 bg-accent/50 rounded-full" />
            <div class="ml-4 h-2 w-16 bg-accent/30 rounded-full" />
          </div>
        </div>
      </div>
    ),
  },
  {
    id: "ngo",
    title: "NGO & Grant Management",
    subtitle: "Transparent Execution",
    description:
      "Grant disbursements are heavily tied to performance milestones. MOU-Guru ingests grant agreements and autonomously tracks the recipient's reporting obligations, ensuring complete cryptographic transparency for institutional donors.",
    icon: (
      <svg
        class="w-8 h-8 text-emerald-500"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        stroke-width="2"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
    visual: (
      <div class="relative w-full h-full flex items-center justify-center">
        <div class="absolute inset-0 bg-emerald-500/10 rounded-full animate-pulse blur-3xl" />
        <div class="relative w-48 h-48 border-2 border-emerald-500/30 rotate-45 flex items-center justify-center shadow-[0_0_40px_rgba(16,185,129,0.3)] animate-pulse">
          <div class="w-32 h-32 border border-emerald-500/50 flex items-center justify-center -rotate-45">
            <div class="text-emerald-500 font-mono font-bold text-xs tracking-widest uppercase">
              Validated
            </div>
          </div>
        </div>
      </div>
    ),
  },
];

export default function SolutionsCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeSolution = SOLUTIONS[activeIndex];

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SOLUTIONS.length);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div class="w-full">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Visual Presentation Area */}
        <div class="lg:col-span-7 h-[400px] md:h-[500px] glass-card rounded-[2.5rem] relative overflow-hidden border border-white/10 dark:border-white/5 shadow-2xl transition-colors duration-1000 p-8">
          <div
            class="absolute inset-0 flex items-center justify-center opacity-100 transition-opacity duration-500"
            key={activeSolution.id}
          >
            {activeSolution.visual}
          </div>

          <div class="absolute bottom-8 left-8 right-8 flex gap-2">
            {SOLUTIONS.map((_s, i) => (
              <div class="h-1 flex-1 bg-muted rounded-full overflow-hidden">
                {i === activeIndex && (
                  <div class="h-full bg-primary animate-[slideRight_6s_linear_forwards]" />
                )}
                {i < activeIndex && <div class="h-full bg-primary" />}
              </div>
            ))}
          </div>
        </div>

        {/* Text Area & Controls */}
        <div class="lg:col-span-5 space-y-8 flex flex-col justify-center">
          <div
            class="space-y-4 min-h-[250px] transition-all duration-500"
            key={activeSolution.id + "-text"}
          >
            <div class="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
              {activeSolution.icon}
              <span class="ml-2">{activeSolution.subtitle}</span>
            </div>
            <h3 class="text-4xl md:text-5xl font-serif font-black tracking-tight text-foreground">
              {activeSolution.title}
            </h3>
            <p class="text-lg font-bold text-muted-foreground leading-relaxed pt-4">
              {activeSolution.description}
            </p>
          </div>

          <div class="flex flex-col gap-2 pt-4 border-t border-border/50">
            {SOLUTIONS.map((_s, i) => (
              <button
                type="button"
                onClick={() => setActiveIndex(i)}
                class={`text-left px-6 py-4 rounded-2xl transition-all duration-300 font-bold uppercase tracking-widest text-xs flex justify-between items-center ${
                  i === activeIndex
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20 scale-[1.02]"
                    : "hover:bg-primary/5 text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>{s.title}</span>
                {i === activeIndex && <span>&rarr;</span>}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

{/* aria-label */}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
