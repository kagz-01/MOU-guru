import { ComponentChildren } from "preact";
import LanguageToggle from "../islands/LanguageToggle.tsx";

interface AuthLayoutProps {
  children: ComponentChildren;
  title: string;
  subtitle: string;
}

export default function AuthLayout(
  { children, title, subtitle }: AuthLayoutProps,
) {
  return (
    <div class="min-h-screen w-full flex font-sans">
      {/* Left Branding Side (Hidden on Mobile) */}
      <div class="hidden lg:flex flex-1 bg-primary text-primary-foreground flex-col relative overflow-hidden">
        {/* Background Accents */}
        <div class="absolute top-0 right-0 w-[500px] h-[500px] bg-white/5 rounded-full blur-[100px] pointer-events-none translate-x-1/3 -translate-y-1/3" />
        <div class="absolute bottom-0 left-0 w-[600px] h-[600px] bg-black/10 rounded-full blur-[120px] pointer-events-none -translate-x-1/3 translate-y-1/3" />

        <div class="p-12 relative z-10 flex-1 flex flex-col items-center justify-center text-center">
          <div class="flex items-center gap-3 mb-8">
            <div class="bg-white p-2 rounded-xl">
              <img
                src="/logo.png"
                alt="MOU-Guru Logo"
                class="h-8 w-8 object-contain"
              />
            </div>
            <span class="text-2xl font-black tracking-tighter uppercase">
              MOU-Guru
            </span>
          </div>

          <h1 class="text-4xl lg:text-5xl font-black tracking-tight mb-4 max-w-lg">
            {title}
          </h1>
          <p class="text-lg text-primary-foreground/80 mb-12 max-w-md">
            {subtitle}
          </p>

          {/* Custom generated illustration */}
          <div class="relative w-full max-w-xl aspect-[4/3] transform transition-transform duration-700 hover:scale-105">
            <img
              src="/mou-guru-illustration.png"
              alt="MOU-Guru Protocol Intelligence"
              class="w-full h-full object-contain filter drop-shadow-2xl"
            />
          </div>
        </div>
      </div>

      {/* Right Form Side */}
      <div class="flex-1 bg-background flex flex-col relative">
        {/* Dotted pattern background */}
        <div
          class="absolute inset-0 opacity-[0.15] pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(circle at center, currentColor 1px, transparent 1px)",
            backgroundSize: "16px 16px",
          }}
        />

        {/* Top bar (Language Toggle) */}
        <div class="absolute top-6 right-6 z-20">
          <LanguageToggle />
        </div>

        {/* Form Container */}
        <div class="flex-1 overflow-y-auto p-6 md:p-12 lg:p-24 relative z-10 flex flex-col items-center justify-center">
          <div class="w-full max-w-xl mx-auto">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
