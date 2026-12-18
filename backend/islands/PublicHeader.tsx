// islands/PublicHeader.tsx
import { useEffect, useState } from "preact/hooks";
import ThemeToggle from "./ThemeToggle.tsx";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Solutions", href: "/solutions" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export default function PublicHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [currentPath, setCurrentPath] = useState("/");

  useEffect(() => {
    setCurrentPath(globalThis.location?.pathname ?? "/");
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      <header class="flex items-center justify-between px-3 sm:px-6 md:px-8 lg:px-12 xl:px-16 h-14 md:h-20 w-full max-w-[1600px] mx-auto">
        <a
          href="/"
          class="flex items-center gap-2 shrink-0 hover:opacity-90 transition-opacity group"
        >
          <img
            src="/logo.png"
            alt="MOU-Guru"
            class="h-10 w-10 md:h-14 md:w-14 object-contain rounded-lg md:rounded-xl"
          />
          <span class="hidden sm:block text-[9px] md:text-[10px] font-black uppercase tracking-[0.18em] text-primary group-hover:text-foreground transition-colors">
            MOU-Guru
          </span>
        </a>

        {/* Desktop nav */}
        <div class="hidden md:flex items-center gap-8">
          {navLinks.map((link) => {
            const isActive = currentPath === link.href ||
              (link.href !== "/" && currentPath.startsWith(link.href));
            return (
              <a
                key={link.href}
                href={link.href}
                class={`relative text-sm font-bold uppercase tracking-widest transition-colors duration-200 ${
                  isActive
                    ? "text-primary"
                    : "hover:text-primary text-foreground/70"
                }`}
              >
                {link.label}
                {isActive && (
                  <span class="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary" />
                )}
              </a>
            );
          })}
          <div class="h-6 w-px bg-border" />
          <ThemeToggle />
          <a href="/login" class="btn-outline rounded-full px-6 py-2 text-xs">
            Portal Login
          </a>
        </div>

        {/* Mobile hamburger */}
        <button
          type="button"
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
        <div class="fixed inset-x-0 top-14 bottom-0 z-50 md:hidden bg-background/98 backdrop-blur-xl border-t border-border/20 pb-[env(safe-area-inset-bottom)]">
          <nav aria-label="Mobile navigation" class="px-4 py-5 space-y-1">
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
            <div class="pt-5 flex items-center gap-3">
              <ThemeToggle />
              <a
                href="/login"
                class="btn rounded-xl px-6 py-3 text-sm flex-1 text-center"
              >
                Portal Login
              </a>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
