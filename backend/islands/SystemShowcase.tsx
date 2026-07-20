import { useEffect, useState } from "preact/hooks";
// --- System UI Mocks for the Left Window (Independent Engine) ---

function ProtocolUI() {
  return (
    <div class="flex flex-col gap-4 p-6 h-full animate-fade-in font-mono text-xs">
      <div class="flex items-center gap-2 mb-2 text-primary">
        <svg
          class="w-4 h-4 animate-spin"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
        </svg>
        <span>AI PARSER ACTIVE // SCANNING DOCUMENT</span>
      </div>
      <div class="glass-card p-4 rounded-lg bg-black/40 border-primary/20 space-y-3 relative overflow-hidden">
        <div class="absolute inset-0 bg-gradient-to-b from-primary/10 to-transparent animate-[slideDown_2s_ease-in-out_infinite]" />
        <p class="text-muted-foreground">
          ...The supplier agrees to deliver the materials no later than{" "}
          <span class="bg-primary/20 text-primary px-1 rounded animate-pulse">
            Q3 2026
          </span>. Failure to comply will result in a{" "}
          <span class="bg-rose-500/20 text-rose-400 px-1 rounded animate-pulse">
            5% penalty
          </span>...
        </p>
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
        <svg
          class="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
        <span>CRYPTOGRAPHIC ANCHORING // STANDBY</span>
      </div>
      <div class="space-y-4">
        {[
          {
            label: "OBLIGATION HASH",
            val: "0x8f2a...c9b4",
            color: "text-accent",
          },
          {
            label: "TIMESTAMP",
            val: "2026-07-17 14:32:01",
            color: "text-muted-foreground",
          },
          {
            label: "BLOCK HEIGHT",
            val: "18,493,201",
            color: "text-emerald-400",
          },
        ].map((item, i) => (
          <div
            key={i}
            class="glass-card p-3 rounded-lg bg-black/40 border-accent/20 flex justify-between items-center"
          >
            <span class="text-muted-foreground">{item.label}</span>
            <span class={`${item.color} font-bold`}>{item.val}</span>
          </div>
        ))}
      </div>
      <div class="mt-4 p-4 rounded-lg bg-accent/5 border border-accent/20 flex items-center justify-center gap-3">
        <div class="w-2 h-2 bg-accent rounded-full animate-ping" />
        <span class="text-accent tracking-widest">
          IMMUTABLE STATE CONFIRMED
        </span>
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
          <div class="text-[10px] text-muted-foreground uppercase font-bold mb-1">
            Active MOUs
          </div>
          <div class="text-3xl font-black text-foreground">24</div>
        </div>
        <div class="glass-card p-4 rounded-xl bg-black/40 border-amber-500/20">
          <div class="text-[10px] text-muted-foreground uppercase font-bold mb-1">
            Pending Actions
          </div>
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
            <div class="flex-1 text-muted-foreground">
              Supplier Alpha{" "}
              <span class="text-foreground">fulfilled Q3 Delivery</span>
            </div>
          </div>
          <div class="flex items-center gap-3">
            <div class="w-2 h-2 rounded-full bg-amber-400" />
            <div class="flex-1 text-muted-foreground">
              Ministry Beta <span class="text-foreground">reviewing draft</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Independent Pillar Animations for the Right Side ---

function ProtocolAnimation() {
  return (
    <div class="relative w-16 h-16 shrink-0 flex items-center justify-center">
      <div class="absolute inset-0 bg-primary/10 rounded-2xl animate-pulse" />
      <div class="relative w-full h-full rounded-2xl border border-primary/30 overflow-hidden flex flex-col gap-1 p-2">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            class="relative h-1 rounded-full bg-primary/10 overflow-hidden"
          >
            <div
              class="absolute inset-y-0 left-0 bg-primary rounded-full"
              style={{
                animation: `scanLine 2.4s ease-in-out ${i * 0.3}s infinite`,
                width: `${60 + i * 8}%`,
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function PrecisionAnimation() {
  return (
    <div class="relative w-16 h-16 shrink-0 flex items-center justify-center">
      <div class="absolute inset-0 bg-accent/10 rounded-2xl animate-pulse" />
      <div class="relative w-10 h-10 flex items-center justify-center">
        <svg
          viewBox="0 0 64 64"
          class="w-full h-full animate-[spin_8s_linear_infinite]"
        >
          <polygon
            points="32,4 56,18 56,46 32,60 8,46 8,18"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            class="text-accent/40"
          />
          <polygon
            points="32,12 50,22 50,42 32,52 14,42 14,22"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            class="text-accent/70"
          />
          <circle
            cx="32"
            cy="32"
            r="6"
            fill="currentColor"
            class="text-accent"
          />
        </svg>
      </div>
    </div>
  );
}

function TrustAnimation() {
  return (
    <div class="relative w-16 h-16 shrink-0 flex items-center justify-center overflow-hidden">
      <div class="absolute inset-0 bg-emerald-500/10 rounded-2xl animate-pulse" />
      <div class="relative w-10 h-10">
        <div class="absolute inset-0 rounded-full border border-emerald-500/30 border-dashed animate-[spin_6s_linear_infinite]" />
        <div class="absolute top-1/2 left-0 -translate-y-1/2 w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] animate-[ping_2s_ease-out_infinite]" />
        <div class="absolute top-1/2 right-0 -translate-y-1/2 w-3 h-3 rounded-full bg-primary shadow-[0_0_8px_var(--primary)] animate-[ping_2s_ease-out_0.6s_infinite]" />
        <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-white/80" />
      </div>
    </div>
  );
}

export default function SystemShowcase() {
  // The Engine (Left Side) runs independently
  const [engineState, setEngineState] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setEngineState((prev) => (prev + 1) % 3);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section class="w-full max-w-7xl mx-auto py-24 px-4 sm:px-6">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start">
        {/* LEFT: Independent MOU-GAE Engine Window */}
        <div class="sticky top-32 h-[500px] w-full glass-card border border-white/10 dark:border-white/5 rounded-[2.5rem] flex flex-col overflow-hidden shadow-2xl">
          {/* Mac-style Window Header */}
          <div class="h-12 border-b border-white/5 bg-black/20 backdrop-blur-md flex items-center px-6 justify-between">
            <div class="flex gap-2.5">
              <div class="w-3 h-3 bg-rose-500/80 rounded-full" />
              <div class="w-3 h-3 bg-amber-500/80 rounded-full" />
              <div class="w-3 h-3 bg-emerald-500/80 rounded-full" />
            </div>
            <span class="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
              MOU-GAE Core Intelligence
            </span>
          </div>

          {/* Window Body */}
          <div class="flex-1 bg-black/60 relative overflow-hidden">
            {engineState === 0 && <ProtocolUI />}
            {engineState === 1 && <PrecisionUI />}
            {engineState === 2 && <TrustUI />}
          </div>
        </div>

        {/* RIGHT: Independent Zigzag Pillars */}
        <div class="flex flex-col gap-10">
          <div class="space-y-3 mb-6">
            <span class="text-xs font-bold uppercase tracking-[0.25em] text-primary">
              Our Approach
            </span>
            <h2 class="text-4xl md:text-5xl font-serif font-black text-foreground tracking-tight">
              Protocol.<br />Precision.<br />Partnership.
            </h2>
          </div>

          {/* Card 1 */}
          <div class="glass-card p-8 rounded-[2rem] border border-border/40 hover:border-primary/30 transition-all duration-300 ml-0 mr-8">
            <div class="flex flex-col sm:flex-row items-start gap-6">
              <ProtocolAnimation />
              <div class="space-y-3">
                <div class="flex items-center gap-3">
                  <span class="text-sm font-black uppercase text-primary bg-primary/10 px-3 py-1 rounded-full">
                    01
                  </span>
                  <h3 class="text-2xl font-serif font-black text-foreground">
                    The Autonomous Transformation
                  </h3>
                </div>
                <p class="text-base font-medium text-muted-foreground leading-relaxed">
                  We don't store documents; we activate them. MOU-Guru
                  transforms static legal PDFs into living, breathing protocols
                  monitored continuously without human intervention.
                </p>
              </div>
            </div>
          </div>

          {/* Card 2 */}
          <div class="glass-card p-8 rounded-[2rem] border border-border/40 hover:border-accent/30 transition-all duration-300 ml-8 mr-0">
            <div class="flex flex-col sm:flex-row items-start gap-6">
              <PrecisionAnimation />
              <div class="space-y-3">
                <div class="flex items-center gap-3">
                  <span class="text-sm font-black uppercase text-accent bg-accent/10 px-3 py-1 rounded-full">
                    02
                  </span>
                  <h3 class="text-2xl font-serif font-black text-foreground">
                    Cryptographic Accountability
                  </h3>
                </div>
                <p class="text-base font-medium text-muted-foreground leading-relaxed">
                  Ambiguity is the enemy of enterprise partnerships. Every
                  extracted obligation is immutably anchored to the blockchain,
                  providing an undeniable trail of execution.
                </p>
              </div>
            </div>
          </div>

          {/* Card 3 */}
          <div class="glass-card p-8 rounded-[2rem] border border-border/40 hover:border-emerald-500/30 transition-all duration-300 ml-0 mr-8">
            <div class="flex flex-col sm:flex-row items-start gap-6">
              <TrustAnimation />
              <div class="space-y-3">
                <div class="flex items-center gap-3">
                  <span class="text-sm font-black uppercase text-emerald-500 bg-emerald-500/10 px-3 py-1 rounded-full">
                    03
                  </span>
                  <h3 class="text-2xl font-serif font-black text-foreground">
                    The Ultimate Trust Layer
                  </h3>
                </div>
                <p class="text-base font-medium text-muted-foreground leading-relaxed">
                  Whether managing cross-border mandates or securing enterprise
                  supply chains, MOU-Guru serves as your trust layer. We ensure
                  promises are not just made, but met.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

{/* aria-label */}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
