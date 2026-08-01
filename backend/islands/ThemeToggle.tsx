import { useEffect, useState } from "preact/hooks";

// Cycle: Black → Charcoal → Cream → White → Black
const THEMES = [
  {
    id: "dark",
    label: "Black",
    icon: (
      // Filled square — void / pure black
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="w-4 h-4"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <rect x="3" y="3" width="18" height="18" rx="3" />
      </svg>
    ),
  },
  {
    id: "semi-dark",
    label: "Charcoal",
    icon: (
      // Half-filled circle — charcoal
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="w-4 h-4"
        viewBox="0 0 24 24"
      >
        <circle
          cx="12"
          cy="12"
          r="9"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        />
        <path d="M12 3a9 9 0 0 1 0 18V3z" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: "semi-light",
    label: "Cream",
    icon: (
      // Circle with warm fill — cream
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="w-4 h-4"
        viewBox="0 0 24 24"
      >
        <circle
          cx="12"
          cy="12"
          r="9"
          fill="currentColor"
          opacity="0.3"
          stroke="currentColor"
          stroke-width="2"
        />
        <circle cx="12" cy="12" r="4" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: "light",
    label: "White",
    icon: (
      // Open circle — white / empty
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="w-4 h-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <circle cx="12" cy="12" r="9" />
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
      class="relative group flex items-center gap-2 px-3 py-1.5 rounded-full border border-border/60 hover:border-primary/60 hover:bg-primary/8 transition-all duration-300 text-foreground hover:text-primary"
    >
      <span key={current.id} class="animate-[fadeIn_0.2s_ease]">
        {current.icon}
      </span>
      <span class="text-[10px] font-bold uppercase tracking-[0.2em] hidden sm:inline">
        {current.label}
      </span>

      {/* Tooltip on mobile */}
      <span class="sm:hidden pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-foreground/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-background opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-lg">
        {current.label}
      </span>
    </button>
  );
}
