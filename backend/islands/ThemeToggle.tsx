import { useEffect, useState } from "preact/hooks";

// Cycle order: dark → semi-dark → semi-light → light → dark
const THEMES = [
  {
    id: "dark",
    label: "Dark",
    // Full moon
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="w-5 h-5"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z" />
      </svg>
    ),
  },
  {
    id: "semi-dark",
    label: "Semi-Dark",
    // Half moon (crescent)
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="w-5 h-5"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M12 2a10 10 0 0 0 0 20V2z" />
      </svg>
    ),
  },
  {
    id: "semi-light",
    label: "Semi-Light",
    // Half sun — sun with half rays shown
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="w-5 h-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <circle cx="12" cy="12" r="4" />
        <line x1="12" y1="2" x2="12" y2="4" />
        <line x1="12" y1="20" x2="12" y2="22" />
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
        <line x1="2" y1="12" x2="4" y2="12" />
        {/* right side only — clipped visually by filled left half */}
        <path
          d="M12 2a10 10 0 0 1 0 20V2z"
          fill="currentColor"
          stroke="none"
          opacity="0.15"
        />
      </svg>
    ),
  },
  {
    id: "light",
    label: "Light",
    // Full sun
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="w-5 h-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <circle cx="12" cy="12" r="4" />
        <line x1="12" y1="2" x2="12" y2="4" />
        <line x1="12" y1="20" x2="12" y2="22" />
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
        <line x1="2" y1="12" x2="4" y2="12" />
        <line x1="20" y1="12" x2="22" y2="12" />
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
      </svg>
    ),
  },
];

export default function ThemeToggle() {
  const [activeTheme, setActiveTheme] = useState("semi-dark");

  useEffect(() => {
    const saved = localStorage.getItem("theme") || "semi-dark";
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
      title={`Atmosphere: ${current.label} — click to switch`}
      class="relative group w-9 h-9 flex items-center justify-center rounded-full border border-border/50 hover:border-primary/50 hover:bg-primary/10 transition-all duration-300 text-foreground hover:text-primary"
    >
      {/* Icon with smooth crossfade via key */}
      <span key={current.id} class="animate-[fadeIn_0.25s_ease]">
        {current.icon}
      </span>

      {/* Tooltip */}
      <span class="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-foreground/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-background opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-lg">
        {current.label}
      </span>
    </button>
  );
}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
