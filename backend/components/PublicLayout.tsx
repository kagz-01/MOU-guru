// components/PublicLayout.tsx
import { ComponentChildren } from "preact";
import ThemeToggle from "../islands/ThemeToggle.tsx";

type PublicLayoutProps = {
  children: ComponentChildren;
};

function BrandMark() {
  return (
    <a
      href="/dashboard"
      class="flex flex-col items-center justify-center shrink-0 hover:scale-105 transition-transform group"
    >
      <img
        src="/logo.png"
        alt="MOU-Guru"
        class="h-16 w-16 object-contain rounded-xl shadow-lg shadow-emerald-900/10 mb-1"
      />
      <span class="text-[8px] font-bold uppercase tracking-widest text-primary group-hover:text-foreground transition-colors">
        Protocol. Precision. Partnership.
      </span>
    </a>
  );
}

export default function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <div class="flex flex-col min-h-screen selection:bg-primary selection:text-primary-foreground font-sans bg-background">
      {/* Smooth Glass Marketing Header */}
      <div class="sticky top-0 z-50 bg-background/70 backdrop-blur-xl border-b border-white/10 dark:border-white/5 shadow-sm">
        <header class="flex items-center justify-between px-8 py-5 md:px-12 max-w-7xl mx-auto">
          <BrandMark />

          <div class="hidden md:flex items-center gap-12">
            <a
              href="/"
              class="text-sm font-bold uppercase tracking-widest hover:text-primary transition-colors"
            >
              Platform
            </a>
            <a
              href="/solutions"
              class="text-sm font-bold uppercase tracking-widest hover:text-primary transition-colors"
            >
              Solutions
            </a>
            <a
              href="/about"
              class="text-sm font-bold uppercase tracking-widest hover:text-primary transition-colors"
            >
              About
            </a>
            <a
              href="/contact"
              class="text-sm font-bold uppercase tracking-widest hover:text-primary transition-colors"
            >
              Contact
            </a>
            <div class="h-6 w-px bg-border mx-2"></div>
            <ThemeToggle />
            <a
              href="/login"
              class="ml-2 btn-outline rounded-full px-6 py-2.5 text-xs"
            >
              Portal Login
            </a>
          </div>
        </header>
      </div>

      <main class="flex-1 overflow-x-hidden">
        {children}
      </main>

      {/* Intentional Footer */}
      <footer class="bg-foreground text-background py-12 px-8 md:px-12 border-t-8 border-primary">
        <div class="w-full grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16">
          <div class="space-y-4">
            <div class="flex items-center gap-3 mb-6">
              <img
                src="/logo.png"
                alt="MOU-Guru"
                class="h-10 w-10 object-contain rounded-lg"
              />
              <div class="flex flex-col">
                <span class="text-lg font-serif tracking-tighter font-extrabold leading-none">
                  MOU Guru
                </span>
                <span class="text-[9px] font-bold uppercase tracking-widest text-primary">
                  Protocol. Precision. Partnership.
                </span>
              </div>
            </div>
            <p class="text-xs font-bold uppercase tracking-widest opacity-60 max-w-sm">
              Engineered for Trust. Powered by Autonomy.
            </p>
          </div>

          <div class="grid grid-cols-3 gap-8 md:justify-end text-xs font-bold uppercase tracking-widest opacity-80">
            <div class="space-y-3 flex flex-col">
              <p class="opacity-50 mb-2 pb-1 border-b border-background/20 inline-block text-[10px] tracking-widest">Navigate</p>
              <a href="/" class="hover:text-primary transition-colors">Platform</a>
              <a href="/solutions" class="hover:text-primary transition-colors">Solutions</a>
              <a href="/about" class="hover:text-primary transition-colors">About</a>
              <a href="/contact" class="hover:text-primary transition-colors">Contact</a>
            </div>
            <div class="space-y-3 flex flex-col">
              <p class="opacity-50 mb-2 pb-1 border-b border-background/20 inline-block text-[10px] tracking-widest">Platform</p>
              <a href="#" class="hover:text-primary transition-colors">E-Signatures</a>
              <a href="#" class="hover:text-primary transition-colors">Audit Trail</a>
              <a href="#" class="hover:text-primary transition-colors">AI Insights</a>
            </div>
            <div class="space-y-3 flex flex-col">
              <p class="opacity-50 mb-2 pb-1 border-b border-background/20 inline-block text-[10px] tracking-widest">Legal</p>
              <a href="#" class="hover:text-primary transition-colors">Terms</a>
              <a href="#" class="hover:text-primary transition-colors">Privacy</a>
              <a href="#" class="hover:text-primary transition-colors">Compliance</a>
            </div>
          </div>
        </div>

        <div class="w-full mt-12 pt-6 border-t border-background/20 flex flex-col md:flex-row justify-between items-center gap-4">
          <p class="text-[10px] font-bold uppercase tracking-widest opacity-40">
            &copy; {new Date().getFullYear()} MOU-Guru Ltd. All rights reserved.
          </p>
          <p class="text-[10px] font-bold uppercase tracking-widest opacity-40">
            Nairobi, Kenya — Protocol. Precision. Partnership.
          </p>
        </div>
      </footer>
    </div>
  );
}
