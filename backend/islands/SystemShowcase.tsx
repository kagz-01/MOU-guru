import { useState, useEffect } from "preact/hooks";

// --- System UI Mocks for the Left Window ---

function ProtocolUI() {
  return (
    <div class="flex flex-col gap-4 p-6 h-full animate-fade-in font-mono text-xs">
      <div class="flex items-center gap-2 mb-2 text-primary">
        <svg class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83"/></svg>
        <span>AI PARSER ACTIVE // SCANNING DOCUMENT</span>
      </div>
      <div class="glass-card p-4 rounded-lg bg-black/40 border-primary/20 space-y-3 relative overflow-hidden">
        <div class="absolute inset-0 bg-gradient-to-b from-primary/10 to-transparent animate-[slideDown_2s_ease-in-out_infinite]" />
        <p class="text-muted-foreground">...The supplier agrees to deliver the materials no later than <span class="bg-primary/20 text-primary px-1 rounded animate-pulse">Q3 2026</span>. Failure to comply will result in a <span class="bg-rose-500/20 text-rose-400 px-1 rounded animate-pulse">5% penalty</span>...</p>
      </div>
      <div class="space-y-2 mt-4">
        <div class="flex justify-between items-center text-[10px] text-muted-foreground border-b border-white/5 pb-2">
          <span>EXTRACTED OBLIGATION</span>
          <span>CONFIDENCE: 98.4%</span>
        </div>
        <div class="flex justify-between text-primary">
          <span>Deadline: Q3 2026</span>
          <span class="px-2 py-0.5 bg-primary/10 rounded">TRACKED</span>
        </div>
        <div class="flex justify-between text-rose-400">
          <span>Penalty: 5%</span>
          <span class="px-2 py-0.5 bg-rose-500/10 rounded">CONDITIONAL</span>
        </div>
      </div>
    </div>
  );
}

function PrecisionUI() {
  return (
    <div class="flex flex-col gap-4 p-6 h-full animate-fade-in font-mono text-xs">
      <div class="flex items-center gap-2 mb-2 text-accent">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        <span>CRYPTOGRAPHIC ANCHORING // STANDBY</span>
      </div>
      <div class="space-y-4">
        {[
          { label: "OBLIGATION HASH", val: "0x8f2a...c9b4", color: "text-accent" },
          { label: "TIMESTAMP", val: "2026-07-17 14:32:01", color: "text-muted-foreground" },
          { label: "BLOCK HEIGHT", val: "18,493,201", color: "text-emerald-400" },
        ].map((item, i) => (
          <div key={i} class="glass-card p-3 rounded-lg bg-black/40 border-accent/20 flex justify-between items-center">
            <span class="text-muted-foreground">{item.label}</span>
            <span class={`${item.color} font-bold`}>{item.val}</span>
          </div>
        ))}
      </div>
      <div class="mt-4 p-4 rounded-lg bg-accent/5 border border-accent/20 flex items-center justify-center gap-3">
        <div class="w-2 h-2 bg-accent rounded-full animate-ping" />
        <span class="text-accent tracking-widest">IMMUTABLE STATE CONFIRMED</span>
      </div>
    </div>
  );
}

function TrustUI() {
  return (
    <div class="flex flex-col gap-4 p-6 h-full animate-fade-in font-sans">
      <div class="flex items-center gap-2 mb-2 text-emerald-400 text-xs font-mono font-bold uppercase tracking-widest">
        <div class="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
        <span>Operations Dashboard</span>
      </div>
      
      <div class="grid grid-cols-2 gap-4">
        <div class="glass-card p-4 rounded-xl bg-black/40 border-emerald-500/20">
          <div class="text-[10px] text-muted-foreground uppercase font-bold mb-1">Active MOUs</div>
          <div class="text-3xl font-black text-foreground">24</div>
        </div>
        <div class="glass-card p-4 rounded-xl bg-black/40 border-amber-500/20">
          <div class="text-[10px] text-muted-foreground uppercase font-bold mb-1">Pending Actions</div>
          <div class="text-3xl font-black text-amber-400">3</div>
        </div>
      </div>

      <div class="mt-2 glass-card rounded-xl bg-black/40 border-white/5 overflow-hidden">
        <div class="px-4 py-2 border-b border-white/5 text-[10px] uppercase font-bold text-muted-foreground bg-white/5">
          Recent Activity
        </div>
        <div class="p-4 flex flex-col gap-3 text-xs">
          <div class="flex items-center gap-3">
            <div class="w-2 h-2 rounded-full bg-emerald-400" />
            <div class="flex-1 text-muted-foreground">Supplier Alpha <span class="text-foreground">fulfilled Q3 Delivery</span></div>
          </div>
          <div class="flex items-center gap-3">
            <div class="w-2 h-2 rounded-full bg-amber-400" />
            <div class="flex-1 text-muted-foreground">Ministry Beta <span class="text-foreground">reviewing draft</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Data for Pillars ---

const PILLARS = [
  {
    id: 0,
    title: "Autonomous Transformation",
    desc: "We don't store documents; we activate them. MOU-Guru transforms static legal PDFs into living protocols monitored by our AI engine.",
    color: "primary",
  },
  {
    id: 1,
    title: "Cryptographic Accountability",
    desc: "Ambiguity is the enemy. Every extracted obligation is immutably anchored to the blockchain, providing an undeniable trail.",
    color: "accent",
  },
  {
    id: 2,
    title: "The Ultimate Trust Layer",
    desc: "Whether managing cross-border mandates or enterprise supply chains, MOU-Guru ensures institutional promises are met.",
    color: "emerald-500",
  }
];

export default function SystemShowcase() {
  const [active, setActive] = useState(0);

  // Auto-switch every 5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % PILLARS.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section class="w-full max-w-6xl mx-auto py-24 px-4 sm:px-6">
      
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
        
        {/* LEFT: MOU-GAE Window */}
        <div class="relative h-[450px] w-full glass-card border border-white/10 dark:border-white/5 rounded-[2.5rem] flex flex-col overflow-hidden shadow-2xl transition-all duration-500">
          {/* Mac-style Window Header */}
          <div class="h-12 border-b border-white/5 bg-black/20 backdrop-blur-md flex items-center px-6 justify-between">
            <div class="flex gap-2.5">
              <div class="w-3 h-3 bg-rose-500/80 rounded-full" />
              <div class="w-3 h-3 bg-amber-500/80 rounded-full" />
              <div class="w-3 h-3 bg-emerald-500/80 rounded-full" />
            </div>
            <span class="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">MOU-GAE Core</span>
          </div>
          
          {/* Window Body */}
          <div class="flex-1 bg-black/60 relative overflow-hidden">
            {active === 0 && <ProtocolUI />}
            {active === 1 && <PrecisionUI />}
            {active === 2 && <TrustUI />}
          </div>
        </div>

        {/* RIGHT: Zigzag Pillars */}
        <div class="flex flex-col gap-6 relative">
          {PILLARS.map((p, i) => {
            const isActive = active === i;
            // Zigzag logic: middle item gets ml-12 on large screens
            const zigzagClass = i === 1 ? "lg:ml-12" : "lg:mr-12";
            
            return (
              <button
                type="button"
                key={p.id}
                onClick={() => setActive(i)}
                class={`text-left p-6 rounded-[2rem] border transition-all duration-500 glass-card ${zigzagClass} ${
                  isActive 
                    ? `border-${p.color}/50 bg-${p.color}/10 shadow-[0_10px_30px_rgba(0,0,0,0.1)] scale-100 opacity-100` 
                    : `border-transparent bg-transparent opacity-50 scale-95 hover:opacity-80`
                }`}
              >
                <div class="flex items-start gap-4">
                  <div class={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center font-black text-sm transition-colors ${
                    isActive ? `bg-${p.color} text-background` : `bg-white/10 text-muted-foreground`
                  }`}>
                    0{i + 1}
                  </div>
                  <div class="space-y-2 pt-1">
                    <h3 class={`text-xl font-serif font-black transition-colors ${isActive ? `text-foreground` : `text-muted-foreground`}`}>
                      {p.title}
                    </h3>
                    {isActive && (
                      <p class="text-sm font-medium text-muted-foreground leading-relaxed animate-fade-in">
                        {p.desc}
                      </p>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
