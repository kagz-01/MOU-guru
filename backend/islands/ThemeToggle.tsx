import { useEffect, useState, useRef } from "preact/hooks";

const THEMES = [
  { id: "dark", name: "Deep Space" },
  { id: "semi-dark", name: "Indigo Slate" },
  { id: "semi-light", name: "Soft Parchment" },
  { id: "light", name: "Stark White" },
];

export default function ThemeToggle() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTheme, setActiveTheme] = useState("semi-dark");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initial load
    const savedTheme = localStorage.getItem("theme") || "semi-dark";
    
    setActiveTheme(savedTheme);
    
    const isDarkMode = savedTheme === "dark" || savedTheme === "semi-dark";
    document.documentElement.classList.toggle("dark", isDarkMode);
    document.documentElement.setAttribute("data-theme", savedTheme);

    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectTheme = (themeId: string) => {
    setActiveTheme(themeId);
    
    const isDarkMode = themeId === "dark" || themeId === "semi-dark";
    document.documentElement.classList.toggle("dark", isDarkMode);
    document.documentElement.setAttribute("data-theme", themeId);
    
    localStorage.setItem("theme", themeId);
    setIsOpen(false);
  };

  return (
    <div class="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        class="flex items-center gap-2 px-4 py-2 border border-border/50 rounded-full hover:bg-primary/10 hover:border-primary/30 transition-colors font-bold uppercase tracking-wider text-[10px]"
      >
        <div class="w-2 h-2 bg-primary rounded-full animate-pulse" />
        {THEMES.find(t => t.id === activeTheme)?.name || "Theme"}
      </button>

      {isOpen && (
        <div class="absolute right-0 top-full mt-2 w-56 glass-card z-50 animate-fade-in p-3 rounded-2xl">
          <span class="px-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground block mb-2">Atmosphere</span>
          <div class="flex flex-col gap-1">
            {THEMES.map((t) => (
              <button
                type="button"
                key={t.id}
                onClick={() => selectTheme(t.id)}
                class={`text-left px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors ${
                  activeTheme === t.id 
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" 
                    : "hover:bg-primary/5 text-foreground hover:text-primary"
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
