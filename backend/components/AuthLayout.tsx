import { ComponentChildren } from "preact";
import LanguageToggle from "../islands/LanguageToggle.tsx";

interface AuthLayoutProps {
  children: ComponentChildren;
  title: string;
  subtitle: string;
  /** "login" or "signup" — drives the left panel copy */
  mode?: "login" | "signup";
}

const loginProof = [
  { icon: "📄", text: "Every agreement hashed and timestamped" },
  { icon: "⚡", text: "Milestone alerts fire automatically" },
  { icon: "🔐", text: "Immutable audit trail from draft to sign" },
  { icon: "🤝", text: "All parties in one shared workspace" },
];

const signupProof = [
  { icon: "🚀", text: "First MOU live in under 24 hours" },
  { icon: "🏛️", text: "Built for public sector & enterprise" },
  { icon: "📡", text: "Real-time milestone monitoring" },
  { icon: "✅", text: "No PDF. No WhatsApp. No excuses." },
];

export default function AuthLayout(
  { children, mode = "login" }: AuthLayoutProps,
) {
  const proof = mode === "signup" ? signupProof : loginProof;

  return (
    <div class="min-h-screen w-full flex font-sans">
      {/* ── LEFT BRANDING PANEL ── */}
      <div class="hidden lg:flex w-[45%] shrink-0 bg-[#09090b] text-white flex-col relative overflow-hidden border-r border-white/5">
        {/* Subtle grid overlay */}
        <div
          class="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        {/* Glow orbs */}
        <div class="absolute top-0 right-0 w-[400px] h-[400px] bg-primary/20 rounded-full blur-[120px] pointer-events-none translate-x-1/3 -translate-y-1/3" />
        <div class="absolute bottom-0 left-0 w-[350px] h-[350px] bg-primary/10 rounded-full blur-[100px] pointer-events-none -translate-x-1/4 translate-y-1/4" />

        <div class="relative z-10 flex flex-col h-full p-12">
          {/* Logo */}
          <a href="/" class="inline-flex items-center gap-3 group mb-auto">
            <div class="bg-white/10 border border-white/15 p-2 rounded-xl group-hover:border-primary/50 transition-colors">
              <img
                src="/logo.png"
                alt="MOU-Guru Logo"
                class="h-7 w-7 object-contain"
              />
            </div>
            <span class="text-base font-black tracking-tighter uppercase text-white/90">
              MOU-Guru
            </span>
          </a>

          {/* Core message */}
          <div class="flex-1 flex flex-col justify-center py-12 space-y-6">
            <p class="text-[10px] uppercase tracking-[0.4em] text-white/30 font-bold">
              {mode === "signup" ? "Join the platform" : "Welcome back"}
            </p>
            <h2 class="text-4xl xl:text-5xl font-serif font-black leading-[1.05] text-white">
              {mode === "signup"
                ? (
                  <>
                    Your agreements deserve<br />
                    <span class="text-primary">better infrastructure.</span>
                  </>
                )
                : (
                  <>
                    Your agreements are<br />
                    <span class="text-primary">waiting for you.</span>
                  </>
                )}
            </h2>
            <p class="text-base text-white/50 leading-7 max-w-sm">
              {mode === "signup"
                ? "Every institution that moves significant agreements still runs on email threads and shared drives. That changes today."
                : "Every deadline tracked. Every approval logged. Every signed agreement anchored and provable."}
            </p>
          </div>

          {/* Proof tiles */}
          <div class="space-y-3 pb-4">
            <p class="text-[9px] uppercase tracking-[0.35em] text-white/25 font-bold mb-4">
              What's waiting inside
            </p>
            {proof.map((item) => (
              <div
                key={item.text}
                class="flex items-center gap-3 group"
              >
                <div class="w-8 h-8 rounded-lg bg-white/5 border border-white/8 flex items-center justify-center text-sm shrink-0 group-hover:border-primary/30 group-hover:bg-primary/10 transition-colors">
                  {item.icon}
                </div>
                <span class="text-sm text-white/50 group-hover:text-white/75 transition-colors">
                  {item.text}
                </span>
              </div>
            ))}
          </div>

          {/* Bottom tagline */}
          <div class="pt-8 border-t border-white/8">
            <p class="text-[10px] uppercase tracking-[0.3em] text-white/20">
              Protocol · Precision · Partnership
            </p>
          </div>
        </div>
      </div>

      {/* ── RIGHT FORM PANEL ── */}
      <div class="flex-1 bg-background flex flex-col relative">
        {/* Subtle dot grid */}
        <div
          class="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(circle at center, currentColor 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        />

        {/* Top bar */}
        <div class="absolute top-3 sm:top-6 left-3 sm:left-6 z-20">
          <a
            href="/"
            class="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border/40 bg-background/80 backdrop-blur-sm text-xs font-bold text-muted-foreground hover:text-foreground hover:border-primary/40 transition-all duration-200 group"
          >
            <svg
              class="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2.5"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Back to home
          </a>
        </div>
        <div class="absolute top-3 sm:top-6 right-3 sm:right-6 z-20">
          <LanguageToggle />
        </div>

        {/* Form container */}
        <div class="flex-1 overflow-y-auto flex flex-col items-center justify-start sm:justify-center p-4 sm:p-6 pt-16 sm:pt-20 pb-8 sm:pb-12 relative z-10">
          <div class="w-full max-w-md">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
