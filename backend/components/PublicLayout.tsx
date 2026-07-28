// components/PublicLayout.tsx
import { ComponentChildren } from "preact";
import { useState } from "preact/hooks";
import ThemeToggle from "../islands/ThemeToggle.tsx";

type PublicLayoutProps = {
  children: ComponentChildren;
};

function BrandMark() {
  return (
    <a
      href="/"
      class="flex flex-col items-center justify-center shrink-0 hover:scale-105 transition-transform group"
    >
      <img
        src="/logo.png"
        alt="MOU-Guru"
        class="h-16 w-16 object-contain rounded-xl shadow-lg shadow-black/10 mb-1"
      />
      <span class="text-[8px] font-bold uppercase tracking-widest text-primary group-hover:text-foreground transition-colors">
        Protocol. Precision. Partnership.
      </span>
    </a>
  );
}

export default function PublicLayout({ children }: PublicLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: "Platform", href: "/" },
    { label: "Solutions", href: "/solutions" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ];

  return (
    <div class="flex flex-col min-h-screen selection:bg-primary selection:text-primary-foreground font-sans bg-background">
      {/* Header */}
      <div class="sticky top-0 z-50 bg-background/70 backdrop-blur-xl border-b border-border/10 dark:border-border/5 shadow-sm">
        <header class="flex items-center justify-between px-6 md:px-12 py-4 max-w-7xl mx-auto">
          <BrandMark />

          {/* Desktop nav */}
          <div class="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                class="text-sm font-bold uppercase tracking-widest hover:text-primary transition-colors"
              >
                {link.label}
              </a>
            ))}
            <div class="h-6 w-px bg-border" />
            <ThemeToggle />
            <a href="/login" class="btn-outline rounded-full px-6 py-2 text-xs">
              Portal Login
            </a>
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            class="md:hidden p-2 rounded-lg hover:bg-primary/5 transition-colors"
            aria-label="Toggle menu"
          >
            <svg
              class="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width={2}
            >
              {mobileOpen
                ? (
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                )
                : (
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
            </svg>
          </button>
        </header>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div class="md:hidden border-t border-border/10 bg-background/95 backdrop-blur-xl">
            <div class="px-6 py-4 space-y-1">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  class="block py-3 text-sm font-bold uppercase tracking-widest hover:text-primary transition-colors border-b border-border/10"
                  onClick={() => setMobileOpen(false)}
                >
                  {link.label}
                </a>
              ))}
              <div class="pt-3 flex items-center gap-4">
                <ThemeToggle />
                <a
                  href="/login"
                  class="btn-outline rounded-full px-6 py-2 text-xs flex-1 text-center"
                >
                  Portal Login
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      <main class="flex-1 overflow-x-hidden">
        {children}
      </main>

      {/* Clean Minimal Footer */}
      <footer class="bg-background border-t border-border/40 pt-16 pb-8 px-8 md:px-12">
        <div class="max-w-7xl mx-auto">
          {/* Top Row: Logo + Nav Columns */}
          <div class="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-12 md:gap-24 mb-16">
            {/* Brand Block — logo only, no name text */}
            <div class="space-y-5 max-w-xs">
              <a
                href="/"
                class="inline-block hover:opacity-80 transition-opacity"
              >
                <img
                  src="/logo.png"
                  alt="MOU-Guru"
                  class="h-14 w-14 object-contain rounded-xl shadow-lg shadow-primary/10"
                />
              </a>
              <p class="text-xs font-bold uppercase tracking-[0.25em] text-muted-foreground leading-relaxed">
                Protocol. Precision. Partnership.
              </p>
              <p class="text-sm text-muted-foreground font-medium leading-relaxed max-w-[220px]">
                The autonomous engine for institutional trust.
              </p>
            </div>

            {/* Nav Columns */}
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-8 md:gap-12 justify-end text-xs">
              <div class="space-y-4">
                <p class="font-bold uppercase tracking-[0.2em] text-muted-foreground/50 text-[10px]">
                  Navigate
                </p>
                <div class="space-y-3 flex flex-col">
                  <a
                    href="/"
                    class="font-bold uppercase tracking-widest text-foreground/60 hover:text-primary transition-colors"
                  >
                    Platform
                  </a>
                  <a
                    href="/solutions"
                    class="font-bold uppercase tracking-widest text-foreground/60 hover:text-primary transition-colors"
                  >
                    Solutions
                  </a>
                  <a
                    href="/about"
                    class="font-bold uppercase tracking-widest text-foreground/60 hover:text-primary transition-colors"
                  >
                    About
                  </a>
                  <a
                    href="/contact"
                    class="font-bold uppercase tracking-widest text-foreground/60 hover:text-primary transition-colors"
                  >
                    Contact
                  </a>
                </div>
              </div>
              <div class="space-y-4">
                <p class="font-bold uppercase tracking-[0.2em] text-muted-foreground/50 text-[10px]">
                  Platform
                </p>
                <div class="space-y-3 flex flex-col">
                  <a
                    href="#"
                    class="font-bold uppercase tracking-widest text-foreground/60 hover:text-primary transition-colors"
                  >
                    E-Signatures
                  </a>
                  <a
                    href="#"
                    class="font-bold uppercase tracking-widest text-foreground/60 hover:text-primary transition-colors"
                  >
                    Audit Trail
                  </a>
                  <a
                    href="#"
                    class="font-bold uppercase tracking-widest text-foreground/60 hover:text-primary transition-colors"
                  >
                    AI Insights
                  </a>
                  <a
                    href="/login"
                    class="font-bold uppercase tracking-widest text-foreground/60 hover:text-primary transition-colors"
                  >
                    Portal Login
                  </a>
                </div>
              </div>
              <div class="space-y-4">
                <p class="font-bold uppercase tracking-[0.2em] text-muted-foreground/50 text-[10px]">
                  Legal
                </p>
                <div class="space-y-3 flex flex-col">
                  <a
                    href="#"
                    class="font-bold uppercase tracking-widest text-foreground/60 hover:text-primary transition-colors"
                  >
                    Terms
                  </a>
                  <a
                    href="#"
                    class="font-bold uppercase tracking-widest text-foreground/60 hover:text-primary transition-colors"
                  >
                    Privacy
                  </a>
                  <a
                    href="#"
                    class="font-bold uppercase tracking-widest text-foreground/60 hover:text-primary transition-colors"
                  >
                    Compliance
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Row: Copyright + Social Icons */}
          <div class="border-t border-border/40 pt-8 flex flex-col sm:flex-row items-center justify-between gap-6">
            <p class="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/40">
              &copy; {new Date().getFullYear()} MOU-Guru Ltd. — Nairobi, Kenya
            </p>

            {/* Social Icons */}
            <div class="flex items-center gap-3">
              {/* Instagram */}
              <a
                href="#"
                aria-label="Instagram"
                class="w-9 h-9 rounded-full border border-border/60 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary transition-all hover:scale-110"
              >
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              </a>
              {/* X / Twitter */}
              <a
                href="#"
                aria-label="X (Twitter)"
                class="w-9 h-9 rounded-full border border-border/60 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary transition-all hover:scale-110"
              >
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              {/* TikTok */}
              <a
                href="#"
                aria-label="TikTok"
                class="w-9 h-9 rounded-full border border-border/60 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary transition-all hover:scale-110"
              >
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.32 6.32 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.18 8.18 0 004.78 1.52V6.76a4.85 4.85 0 01-1.01-.07z" />
                </svg>
              </a>
              {/* WhatsApp */}
              <a
                href="#"
                aria-label="WhatsApp"
                class="w-9 h-9 rounded-full border border-border/60 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary transition-all hover:scale-110"
              >
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
              </a>
              {/* LinkedIn */}
              <a
                href="#"
                aria-label="LinkedIn"
                class="w-9 h-9 rounded-full border border-border/60 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary transition-all hover:scale-110"
              >
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
