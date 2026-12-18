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
      <header class="flex items-center justify-between px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 h-16 md:h-[72px] w-full max-w-[1600px] mx-auto">
        <a
          href="/"
          class="flex items-center gap-2 shrink-0 hover:opacity-90 transition-opacity group"
        >
          <img
            src="/logo.png"
            alt="MOU-Guru"
            class="h-10 w-10 md:h-14 md:w-14 object-contain rounded-lg md:rounded-xl"
          />
          <span class="hidden sm:block text-sm font-extrabold tracking-tight text-foreground group-hover:text-primary transition-colors">
            MOU-Guru
          </span>
        </a>

        {/* Desktop nav */}
        <div class="hidden md:flex items-center gap-7">
          {navLinks.map((link) => {
            const isActive = currentPath === link.href ||
              (link.href !== "/" && currentPath.startsWith(link.href));
            return (
              <a
                key={link.href}
                href={link.href}
                class={`relative text-sm font-semibold tracking-normal transition-colors duration-200 ${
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
          <a
            href="/login"
            class="ui-action btn-outline rounded-xl px-5 py-2.5 inline-flex items-center"
          >
            Portal Login
          </a>
        </div>

        {/* Mobile actions */}
        <div class="md:hidden flex items-center gap-1">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            class="p-2.5 min-w-11 min-h-11 rounded-lg hover:bg-primary/5 transition-colors"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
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
        </div>
      </header>

      {/* Sticky mobile section navigation */}
      <nav
        aria-label="Public section navigation"
        class="md:hidden grid grid-cols-4 h-11 border-t border-border/10 bg-background/95 backdrop-blur-xl"
      >
        {navLinks.map((link) => {
          const isActive = currentPath === link.href ||
            (link.href !== "/" && currentPath.startsWith(link.href));
          return (
            <a
              key={link.href}
              href={link.href}
              aria-current={isActive ? "page" : undefined}
              class={`flex items-center justify-center border-b-2 px-1 text-[10px] font-semibold tracking-normal transition-colors ${
                isActive
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground"
              }`}
            >
              {link.label}
            </a>
          );
        })}
      </nav>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div class="fixed inset-x-0 top-[100px] bottom-0 z-50 md:hidden bg-background/98 backdrop-blur-xl border-t border-border/20 pb-[env(safe-area-inset-bottom)]">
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
              <span class="text-xs text-muted-foreground">Theme</span>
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
