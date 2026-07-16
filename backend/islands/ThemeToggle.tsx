import { useEffect, useState, useRef } from "preact/hooks";

const THEMES = [
  { id: "executive", name: "The Executive" },
  { id: "terminal", name: "The Terminal" },
  { id: "chancellor", name: "The Chancellor" },
  { id: "catalyst", name: "The Catalyst" },
];

export default function ThemeToggle() {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<"light" | "dark">("dark");
  const [activeTheme, setActiveTheme] = useState("executive");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initial load
    const savedMode = localStorage.getItem("mode") as "light" | "dark" | null;
    const initialMode = savedMode || (globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const savedTheme = localStorage.getItem("theme") || "executive";
    
    setMode(initialMode);
    setActiveTheme(savedTheme);
    
    document.documentElement.classList.toggle("dark", initialMode === "dark");
    document.documentElement.setAttribute("data-theme", savedTheme);

    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleMode = () => {
    const newMode = mode === "light" ? "dark" : "light";
    setMode(newMode);
    document.documentElement.classList.toggle("dark", newMode === "dark");
    localStorage.setItem("mode", newMode);
  };

  const selectTheme = (themeId: string) => {
    setActiveTheme(themeId);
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
        {THEMES.find(t => t.id === activeTheme)?.name.split(' ')[1]}
      </button>

      {isOpen && (
        <div class="absolute right-0 top-full mt-2 w-56 glass-card z-50 animate-fade-in p-3 rounded-2xl">
          
          <div class="px-2 py-2 mb-2 border-b-2 border-border flex justify-between items-center">
            <span class="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Mode</span>
            <button 
              type="button"
              onClick={toggleMode}
              class="flex items-center gap-2 text-xs font-bold uppercase hover:text-primary transition-colors"
            >
              {mode === 'dark' ? '☀ Light' : '☾ Dark'}
            </button>
          </div>

          <span class="px-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground block mb-2">Palette</span>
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
