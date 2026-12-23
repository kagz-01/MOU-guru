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

  useEffect(() => {
    if (!mobileOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    globalThis.addEventListener("keydown", closeOnEscape);
    return () => globalThis.removeEventListener("keydown", closeOnEscape);
  }, [mobileOpen]);

  return (
    <>
      <header class="fixed inset-x-0 top-0 z-50 md:relative md:z-auto flex items-center justify-between px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 h-16 md:h-[72px] w-full max-w-[1600px] mx-auto bg-background/95 backdrop-blur-xl border-b border-border/10 dark:border-border/5 shadow-sm">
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

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          class="fixed inset-x-0 z-50 md:hidden bg-background border-t border-border/20 overflow-y-auto pb-[env(safe-area-inset-bottom)]"
          style={{ top: "64px", height: "calc(100dvh - 64px)" }}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <nav aria-label="Mobile navigation" class="px-5 pt-4 pb-6 space-y-1">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                class="flex items-center min-h-14 px-3 text-base font-semibold normal-case tracking-normal hover:text-primary transition-colors border-b border-border/10"
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <div class="pt-5">
              <a
                href="/login"
                class="ui-action btn rounded-xl px-6 py-3.5 text-sm w-full inline-flex justify-center"
                onClick={() => setMobileOpen(false)}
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
