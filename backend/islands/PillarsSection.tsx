// No hooks needed — all animations are pure CSS

// Pillar 1: Animated AI scan lines moving across a document
function ProtocolAnimation() {
  return (
    <div class="relative w-20 h-20 shrink-0 flex items-center justify-center">
      <div class="absolute inset-0 bg-primary/10 rounded-2xl animate-pulse" />
      <div class="relative w-full h-full rounded-2xl border border-primary/30 overflow-hidden flex flex-col gap-1.5 p-2.5">
        {[0,1,2,3,4].map((i) => (
          <div key={i} class="relative h-1.5 rounded-full bg-primary/10 overflow-hidden">
            <div
              class="absolute inset-y-0 left-0 bg-primary rounded-full"
              style={{
                animation: `scanLine 2.4s ease-in-out ${i * 0.3}s infinite`,
                width: `${60 + i * 8}%`,
              }}
            />
          </div>
        ))}
        <div class="absolute bottom-2 right-2 w-4 h-4 rounded-full bg-primary/30 flex items-center justify-center animate-pulse">
          <div class="w-2 h-2 rounded-full bg-primary" />
        </div>
      </div>
    </div>
  );
}

// Pillar 2: Rotating hexagon chain (cryptographic anchor)
function PrecisionAnimation() {
  return (
    <div class="relative w-20 h-20 shrink-0 flex items-center justify-center">
      <div class="absolute inset-0 bg-emerald-500/10 rounded-2xl animate-pulse" />
      <div class="relative w-16 h-16 flex items-center justify-center">
        <svg
          viewBox="0 0 64 64"
          class="w-full h-full animate-[spin_8s_linear_infinite]"
        >
          <polygon
            points="32,4 56,18 56,46 32,60 8,46 8,18"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            class="text-primary/40"
          />
          <polygon
            points="32,12 50,22 50,42 32,52 14,42 14,22"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            class="text-primary/70"
          />
          <circle cx="32" cy="32" r="6" fill="currentColor" class="text-primary" />
        </svg>
      </div>
    </div>
  );
}

// Pillar 3: Two orbiting nodes connecting (partnership)
function TrustAnimation() {
  return (
    <div class="relative w-20 h-20 shrink-0 flex items-center justify-center overflow-hidden">
      <div class="absolute inset-0 bg-emerald-500/10 rounded-2xl animate-pulse" />
      <div class="relative w-16 h-16">
        {/* Orbit ring */}
        <div class="absolute inset-0 rounded-full border border-emerald-500/30 border-dashed animate-[spin_6s_linear_infinite]" />
        {/* Left node */}
        <div class="absolute top-1/2 left-0 -translate-y-1/2 w-4 h-4 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] animate-[ping_2s_ease-out_infinite]" />
        {/* Right node */}
        <div class="absolute top-1/2 right-0 -translate-y-1/2 w-4 h-4 rounded-full bg-primary shadow-[0_0_8px_var(--primary)] animate-[ping_2s_ease-out_0.6s_infinite]" />
        {/* Center link */}
        <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white/80 shadow-[0_0_6px_rgba(255,255,255,0.8)]" />
      </div>
    </div>
  );
}

export default function PillarsSection() {
  return (
    <section class="w-full max-w-5xl mx-auto space-y-6">
      <div class="space-y-3 mb-10">
        <span class="text-xs font-bold uppercase tracking-[0.25em] text-primary">Our Approach</span>
        <h2 class="text-3xl md:text-4xl font-serif font-black text-foreground tracking-tight">
          Protocol. Precision. Partnership.
        </h2>
        <p class="text-muted-foreground font-medium max-w-xl">
          Three interdependent pillars that transform how institutions honor their commitments.
        </p>
      </div>

      {/* Compact Cards Row */}
      <div class="grid grid-cols-1 md:grid-cols-3 gap-5">

        {/* Card 1 — Protocol */}
        <div class="glass-card p-6 rounded-[1.5rem] flex flex-col gap-5 border border-border/40 hover:border-primary/30 transition-all duration-300 hover:-translate-y-1">
          <div class="flex items-start gap-4">
            <ProtocolAnimation />
            <div class="space-y-1.5 flex-1 min-w-0">
              <span class="text-[10px] font-black uppercase tracking-[0.2em] text-primary">01</span>
              <h3 class="text-lg font-serif font-black text-foreground leading-tight">
                The Autonomous Transformation
              </h3>
            </div>
          </div>
          <p class="text-sm font-medium text-muted-foreground leading-relaxed">
            We don't store documents; we activate them. MOU-Guru transforms static legal PDFs into living, breathing protocols monitored without human intervention.
          </p>
        </div>

        {/* Card 2 — Precision (highlighted center card) */}
        <div class="glass-card p-6 rounded-[1.5rem] flex flex-col gap-5 border border-primary/30 bg-primary/5 hover:border-primary/60 transition-all duration-300 hover:-translate-y-1 shadow-lg shadow-primary/10">
          <div class="flex items-start gap-4">
            <PrecisionAnimation />
            <div class="space-y-1.5 flex-1 min-w-0">
              <span class="text-[10px] font-black uppercase tracking-[0.2em] text-primary">02</span>
              <h3 class="text-lg font-serif font-black text-foreground leading-tight">
                Cryptographic Accountability
              </h3>
            </div>
          </div>
          <p class="text-sm font-medium text-muted-foreground leading-relaxed">
            Every obligation is immutably anchored to the blockchain — a mathematically undeniable trail of who promised what, and when. Flawless execution, zero disputes.
          </p>
        </div>

        {/* Card 3 — Partnership */}
        <div class="glass-card p-6 rounded-[1.5rem] flex flex-col gap-5 border border-border/40 hover:border-emerald-500/30 transition-all duration-300 hover:-translate-y-1">
          <div class="flex items-start gap-4">
            <TrustAnimation />
            <div class="space-y-1.5 flex-1 min-w-0">
              <span class="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-500">03</span>
              <h3 class="text-lg font-serif font-black text-foreground leading-tight">
                The Ultimate Trust Layer
              </h3>
            </div>
          </div>
          <p class="text-sm font-medium text-muted-foreground leading-relaxed">
            Whether you manage cross-border mandates or enterprise supply chains, MOU-Guru is your institutional trust layer — ensuring promises are not just made, but met.
          </p>
        </div>

      </div>
    </section>
  );
}
