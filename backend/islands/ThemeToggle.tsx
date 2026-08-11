import { useEffect, useState } from "preact/hooks";

// Cycle: Crescent → Half Moon → Full Moon → Sun → Crescent
const THEMES = [
  {
    id: "dark",
    label: "Crescent",
    icon: (
      // Crescent moon — darkest
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="w-4 h-4"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10c0-1.85-.51-3.58-1.39-5.06C19.07 8.19 16.22 10 13 10c-4.42 0-8-3.58-8-8 0 0 3.58 0 7 .67A9.96 9.96 0 0 1 12 2z" />
      </svg>
    ),
  },
  {
    id: "semi-dark",
    label: "Half Moon",
    icon: (
      // Half moon — second darkest
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="w-4 h-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path d="M12 2v20a10 10 0 1 1 0-20z" fill="currentColor" />
        <circle cx="12" cy="12" r="10" />
      </svg>
    ),
  },
  {
    id: "semi-light",
    label: "Full Moon",
    icon: (
      // Full moon — bright cream
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="w-4 h-4"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <circle cx="12" cy="12" r="10" />
      </svg>
    ),
  },
  {
    id: "light",
    label: "Sun",
    icon: (
      // Sun — brightest
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="w-4 h-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
      >
        <circle cx="12" cy="12" r="5" fill="currentColor" />
        <line x1="12" y1="1" x2="12" y2="3" />
        <line x1="12" y1="21" x2="12" y2="23" />
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
        <line x1="1" y1="12" x2="3" y2="12" />
        <line x1="21" y1="12" x2="23" y2="12" />
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
      </svg>
    ),
  },
];

export default function ThemeToggle() {
  const [activeTheme, setActiveTheme] = useState("dark");

  useEffect(() => {
    const saved = localStorage.getItem("theme") || "dark";
    applyTheme(saved);
    setActiveTheme(saved);
  }, []);

  function applyTheme(themeId: string) {
    const isDark = themeId === "dark" || themeId === "semi-dark";
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.setAttribute("data-theme", themeId);
    localStorage.setItem("theme", themeId);
  }

  function cycleTheme() {
    const idx = THEMES.findIndex((t) => t.id === activeTheme);
    const next = THEMES[(idx + 1) % THEMES.length];
    setActiveTheme(next.id);
    applyTheme(next.id);
  }

  const current = THEMES.find((t) => t.id === activeTheme) ?? THEMES[0];

  return (
    <button
      type="button"
      onClick={cycleTheme}
      title={`Theme: ${current.label} — click to switch`}
      class="relative group flex items-center gap-2 px-3 py-1.5 rounded-full border border-border/80 bg-background/80 shadow-sm hover:border-primary/60 hover:bg-primary/5 transition-all duration-300 text-foreground hover:text-primary"
    >
      <span key={current.id} class="animate-[fadeIn_0.2s_ease]">
        {current.icon}
      </span>

      {/* Tooltip on mobile */}
      <span class="sm:hidden pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-foreground/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-background opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-lg">
        {current.label}
      </span>
    </button>
  );
}
