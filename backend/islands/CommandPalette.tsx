// islands/CommandPalette.tsx — Global ⌘K Command Palette
import { useEffect, useRef, useState } from "preact/hooks";
import {
  BarChart2,
  Bell,
  Brain,
  ClipboardList,
  CreditCard,
  FileText,
  Handshake,
  LayoutDashboard,
  Link,
  LogOut,
  Plus,
  Search,
  Shield,
  Users,
} from "lucide-preact";

interface Command {
  id: string;
  label: string;
  description?: string;
  icon: any;
  href?: string;
  group: string;
  shortcut?: string;
}

const STATIC_COMMANDS: Command[] = [
  // Navigate
  {
    id: "dashboard",
    label: "Go to Dashboard",
    icon: <LayoutDashboard class="w-4 h-4" />,
    href: "/dashboard",
    group: "Navigate",
    shortcut: "D",
  },
  {
    id: "mou-list",
    label: "View All Agreements",
    icon: <FileText class="w-4 h-4" />,
    href: "/mou",
    group: "Navigate",
  },
  {
    id: "partners",
    label: "Partner Directory",
    icon: <Handshake class="w-4 h-4" />,
    href: "/parties",
    group: "Navigate",
  },
  {
    id: "analytics",
    label: "Analytics",
    icon: <BarChart2 class="w-4 h-4" />,
    href: "/analytics",
    group: "Navigate",
  },
  {
    id: "reminders",
    label: "Global Reminders",
    icon: <Bell class="w-4 h-4" />,
    href: "/reminders",
    group: "Navigate",
  },
  {
    id: "reports",
    label: "Reports",
    icon: <ClipboardList class="w-4 h-4" />,
    href: "/reports",
    group: "Navigate",
  },
  {
    id: "search",
    label: "Semantic Search",
    icon: <Search class="w-4 h-4" />,
    href: "/search",
    group: "Navigate",
  },
  {
    id: "synthesis",
    label: "AI Insights",
    icon: <Brain class="w-4 h-4" />,
    href: "/synthesis",
    group: "Navigate",
  },
  // Actions
  {
    id: "new-mou",
    label: "Create New Agreement",
    icon: <Plus class="w-4 h-4" />,
    href: "/mou/new",
    group: "Actions",
    shortcut: "N",
  },
  // Settings
  {
    id: "billing",
    label: "Billing & Plans",
    icon: <CreditCard class="w-4 h-4" />,
    href: "/settings/billing",
    group: "Settings",
  },
  {
    id: "team",
    label: "Team & Access",
    icon: <Users class="w-4 h-4" />,
    href: "/settings/team",
    group: "Settings",
  },
  {
    id: "notifications",
    label: "Notification Settings",
    icon: <Bell class="w-4 h-4" />,
    href: "/settings/notifications",
    group: "Settings",
  },
  {
    id: "compliance",
    label: "Compliance",
    icon: <Shield class="w-4 h-4" />,
    href: "/settings/compliance",
    group: "Settings",
  },
  {
    id: "integrations",
    label: "Integrations",
    icon: <Link class="w-4 h-4" />,
    href: "/settings/integrations",
    group: "Settings",
  },
  // Account
  {
    id: "logout",
    label: "Sign Out",
    icon: <LogOut class="w-4 h-4" />,
    href: "/logout",
    group: "Account",
  },
];

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
        setQuery("");
        setSelectedIndex(0);
      }
      if (e.key === "Escape") setOpen(false);
    };
    globalThis.addEventListener("keydown", handler);
    return () => globalThis.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  const filtered = query.trim()
    ? STATIC_COMMANDS.filter((c) =>
      c.label.toLowerCase().includes(query.toLowerCase()) ||
      c.group.toLowerCase().includes(query.toLowerCase())
    )
    : STATIC_COMMANDS;

  const groups = filtered.reduce<Record<string, Command[]>>((acc, cmd) => {
    if (!acc[cmd.group]) acc[cmd.group] = [];
    acc[cmd.group].push(cmd);
    return acc;
  }, {});

  const flat = Object.values(groups).flat();

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, flat.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      const cmd = flat[selectedIndex];
      if (cmd?.href) {
        globalThis.location.href = cmd.href;
        setOpen(false);
      }
    }
  };

  return (
    <>
      {/* Trigger button — replaces the old search link in AppLayout */}
      <button
        type="button"
        id="cmd-palette-trigger"
        onClick={() => {
          setOpen(true);
          setQuery("");
        }}
        class="hidden md:flex items-center gap-2 px-4 py-1.5 rounded-full border border-border/40 bg-background/50 text-muted-foreground text-xs hover:border-primary/30 hover:bg-background/70 transition-all group backdrop-blur-sm w-full max-w-md"
        aria-label="Open command palette (⌘K)"
      >
        <svg
          class="w-3.5 h-3.5 shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width={2}
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
          />
        </svg>
        <span class="flex-1 text-left">Jump to anything...</span>
        <kbd class="px-1.5 py-0.5 rounded bg-border/30 text-[9px] font-black tracking-widest text-muted-foreground/50 shrink-0">
          ⌘K
        </kbd>
      </button>

      {/* Overlay */}
      {open && (
        <div class="fixed inset-0 z-[9999] flex items-start justify-center pt-[12vh] px-4">
          <div
            class="absolute inset-0 bg-background/80 backdrop-blur-xl"
            onClick={() => setOpen(false)}
          />
          <div class="relative w-full max-w-2xl">
            <div class="rounded-[2rem] bg-background/70 backdrop-blur-2xl border border-border/30 shadow-2xl overflow-hidden">
              {/* Search bar */}
              <div class="flex items-center gap-3 px-5 py-4 border-b border-border/20">
                <svg
                  class="w-5 h-5 text-primary shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width={2}
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
                  />
                </svg>
                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Search pages, actions, settings..."
                  value={query}
                  onInput={(e) => {
                    setQuery(e.currentTarget.value);
                    setSelectedIndex(0);
                  }}
                  onKeyDown={handleKeyDown}
                  class="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground/50 text-base focus:outline-none"
                />
                <kbd
                  class="px-2 py-1 rounded-lg bg-border/20 text-[10px] font-black text-muted-foreground/50 shrink-0 cursor-pointer hover:bg-rose-500/10 hover:text-rose-400 transition-colors"
                  onClick={() => setOpen(false)}
                >
                  ESC
                </kbd>
              </div>

              {/* Results */}
              <div class="max-h-[50vh] overflow-y-auto py-3 px-2">
                {flat.length === 0
                  ? (
                    <div class="py-12 text-center text-muted-foreground text-sm">
                      No results for &ldquo;{query}&rdquo;
                    </div>
                  )
                  : Object.entries(groups).map(([groupName, cmds]) => {
                    let flatOffset = 0;
                    for (const [gn, gc] of Object.entries(groups)) {
                      if (gn === groupName) break;
                      flatOffset += gc.length;
                    }
                    return (
                      <div key={groupName} class="mb-3">
                        <p class="text-[9px] font-black uppercase tracking-widest text-muted-foreground/50 px-3 mb-2">
                          {groupName}
                        </p>
                        {cmds.map((cmd, i) => {
                          const globalI = flatOffset + i;
                          const isSelected = globalI === selectedIndex;
                          return (
                            <a
                              key={cmd.id}
                              href={cmd.href ?? "#"}
                              onClick={() => setOpen(false)}
                              onMouseEnter={() => setSelectedIndex(globalI)}
                              class={`flex items-center gap-4 px-4 py-3 rounded-[1.25rem] transition-all duration-150 group ${
                                isSelected
                                  ? "bg-primary/10 border border-primary/20"
                                  : "hover:bg-background/60 border border-transparent"
                              }`}
                            >
                              <span class="w-9 h-9 rounded-[0.875rem] bg-background/60 border border-border/30 flex items-center justify-center text-lg shrink-0 shadow-inner">
                                {cmd.icon}
                              </span>
                              <div class="flex-1 min-w-0">
                                <p
                                  class={`text-sm font-bold truncate transition-colors ${
                                    isSelected
                                      ? "text-foreground"
                                      : "text-muted-foreground group-hover:text-foreground"
                                  }`}
                                >
                                  {cmd.label}
                                </p>
                              </div>
                              {cmd.shortcut && (
                                <kbd class="shrink-0 px-2 py-0.5 rounded-lg bg-border/20 text-[9px] font-black text-muted-foreground/50 tracking-widest">
                                  ⌘{cmd.shortcut}
                                </kbd>
                              )}
                              {isSelected && (
                                <svg
                                  class="w-4 h-4 text-primary shrink-0"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                  stroke-width={2}
                                >
                                  <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    d="M9 5l7 7-7 7"
                                  />
                                </svg>
                              )}
                            </a>
                          );
                        })}
                      </div>
                    );
                  })}
              </div>

              {/* Footer */}
              <div class="flex items-center justify-between px-5 py-3 border-t border-border/10 text-[10px] text-muted-foreground/40 font-black uppercase tracking-widest">
                <div class="flex items-center gap-4">
                  <span class="flex items-center gap-1.5">
                    <kbd class="px-1.5 py-0.5 rounded bg-border/20">↑↓</kbd>
                    {" "}
                    Navigate
                  </span>
                  <span class="flex items-center gap-1.5">
                    <kbd class="px-1.5 py-0.5 rounded bg-border/20">↵</kbd> Open
                  </span>
                </div>
                <span>{flat.length} results</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
