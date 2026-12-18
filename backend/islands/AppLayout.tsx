import { ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";
import ThemeToggle from "../islands/ThemeToggle.tsx";
import NotificationBell from "../islands/NotificationBell.tsx";
import SemanticSearch from "../islands/SemanticSearch.tsx";
import {
  IconDashboard,
  IconDocument,
  IconHandshake,
  IconTarget,
  IconUsers,
} from "../components/Icons.tsx";

type AppLayoutProps = {
  children: ComponentChildren;
  user?: {
    name: string;
    role: string;
  };
  active?: string;
};

interface NavItem {
  label: string;
  href: string;
  id: string;
  icon: ComponentChildren;
  badge?: number | string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export default function AppLayout(
  { children, user, active = "dashboard" }: AppLayoutProps,
) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const isAdmin = user?.role === "admin" || user?.role === "superadmin";

  const coreItems: NavItem[] = [
    {
      label: "Dashboard",
      href: "/dashboard",
      id: "dashboard",
      icon: <IconDashboard class="w-5 h-5" />,
    },
    {
      label: "Agreements",
      href: "/mou",
      id: "mous",
      icon: <IconDocument class="w-5 h-5" />,
    },
    {
      label: "Partners",
      href: "/parties",
      id: "parties",
      icon: <IconHandshake class="w-5 h-5" />,
    },
    {
      label: "Reports",
      href: "/reports",
      id: "reports",
      icon: (
        <svg
          class="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width={2}
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
      ),
    },
    {
      label: "Analytics",
      href: "/analytics",
      id: "analytics",
      icon: (
        <svg
          class="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width={2}
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          />
        </svg>
      ),
    },
  ];

  const intelItems: NavItem[] = [
    {
      label: "AI Synthesis",
      href: "/synthesis",
      id: "synthesis",
      icon: <IconTarget class="w-5 h-5" />,
    },
  ];

  // Personal settings — visible to ALL users
  const personalItems: NavItem[] = [
    {
      label: "Notifications",
      href: "/settings/notifications",
      id: "settings-notifications",
      badge: 3,
      icon: (
        <svg
          class="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width={2}
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
      ),
    },
    {
      label: "My Profile",
      href: "/settings/user",
      id: "settings-user",
      icon: (
        <svg
          class="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width={2}
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
          />
        </svg>
      ),
    },
  ];

  const adminItems: NavItem[] = isAdmin
    ? [
      {
        label: "Organization",
        href: "/settings/organization",
        id: "settings-organization",
        icon: (
          <svg
            class="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width={2}
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
            />
          </svg>
        ),
      },
      {
        label: "Team & Access",
        href: "/settings/team",
        id: "settings-team",
        icon: <IconUsers class="w-5 h-5" />,
      },
      {
        label: "Billing",
        href: "/settings/billing",
        id: "settings-billing",
        icon: (
          <svg
            class="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width={2}
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
            />
          </svg>
        ),
      },
      {
        label: "Compliance",
        href: "/settings/compliance",
        id: "settings-compliance",
        icon: (
          <svg
            class="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width={2}
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
            />
          </svg>
        ),
      },
      {
        label: "Integrations",
        href: "/settings/integrations",
        id: "settings-integrations",
        icon: (
          <svg
            class="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width={2}
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
            />
          </svg>
        ),
      },
    ]
    : [];

  const groups: NavGroup[] = [
    { title: "Workspace", items: coreItems },
    { title: "Intelligence", items: intelItems },
    { title: "My Settings", items: personalItems },
    ...(adminItems.length > 0 ? [{ title: "Admin", items: adminItems }] : []),
  ];

  const renderNavGroup = (group: NavGroup) => (
    <div class="mb-6">
      <p class="text-[9px] font-black uppercase tracking-[0.25em] text-muted-foreground/50 px-4 mb-3">
        {group.title}
      </p>
      <ul class="space-y-0.5">
        {group.items.map((item) => (
          <li key={item.id}>
            <a
              href={item.href}
              onClick={() => setMobileOpen(false)}
              class={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm ${
                active === item.id
                  ? "bg-primary text-primary-foreground font-black shadow-md shadow-primary/20"
                  : "text-muted-foreground hover:bg-primary/8 hover:text-foreground hover:translate-x-0.5"
              }`}
            >
              <span
                class={active === item.id
                  ? "text-primary-foreground"
                  : "opacity-70"}
              >
                {item.icon}
              </span>
              <span class="font-semibold tracking-wide flex-1">
                {item.label}
              </span>
              {item.badge && (
                <span class="inline-flex items-center justify-center min-w-[20px] h-[20px] text-[10px] font-black rounded-full bg-red-500 text-white animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.5)]">
                  {item.badge}
                </span>
              )}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );

  const sidebar = (
    <nav class="w-[240px] bg-background border-r border-border/50 py-6 px-4 overflow-y-auto flex-shrink-0">
      {groups.map((g) => renderNavGroup(g))}
    </nav>
  );

  return (
    <div class="min-h-screen text-foreground transition-colors duration-300 bg-background">
      {/* Header */}
      <header class="sticky top-0 z-40 border-b border-border/50 bg-background/90 backdrop-blur-xl">
        <div class="flex items-center justify-between px-3 sm:px-4 md:px-8 h-14 sm:h-16">
          {/* Left: hamburger + logo */}
          <div class="flex items-center gap-3">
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
            <a href="/" class="flex items-center gap-2.5 min-h-11">
              <div class="w-8 h-8 bg-primary/10 flex items-center justify-center rounded-lg border border-primary/20 overflow-hidden">
                <img
                  src="/logo.png"
                  alt="MOU-Guru"
                  class="w-full h-full object-cover p-0.5"
                />
              </div>
              <span class="font-black text-xs tracking-tight uppercase hidden lg:block">
                MOU-Guru
              </span>
            </a>
          </div>

          {/* Center: Search Centre trigger */}
          <div class="hidden md:flex flex-1 max-w-sm mx-6">
            <SemanticSearch />
          </div>

          {/* Right: user actions */}
          <div class="flex items-center gap-0.5 sm:gap-2 md:gap-3">
            <span class="hidden lg:block text-xs font-bold text-muted-foreground">
              {user?.name}
            </span>
            <span class="hidden lg:block text-[9px] uppercase tracking-widest text-primary font-black px-2 py-0.5 border border-primary/30 rounded">
              {user?.role}
            </span>
            <div class="hidden sm:block w-px h-5 bg-border" />
            <NotificationBell />
            <div class="hidden sm:block w-px h-5 bg-border" />
            <ThemeToggle />
            <div class="hidden sm:block w-px h-5 bg-border" />
            <a
              href="/logout"
              class="hidden md:inline-flex text-[10px] border border-border px-3 py-1.5 rounded-full font-bold uppercase tracking-wider text-muted-foreground hover:bg-rose-500 hover:text-white hover:border-rose-500 transition-colors"
            >
              Sign Out
            </a>
          </div>
        </div>
      </header>

      <div class="flex flex-1 min-h-[calc(100vh-3.5rem)]">
        {/* Desktop sidebar */}
        <div class="hidden md:block">
          {sidebar}
        </div>

        {/* Mobile drawer overlay */}
        {mobileOpen && (
          <div class="fixed inset-0 z-50 md:hidden">
            <div
              class="absolute inset-0 bg-background/60 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <div class="absolute left-0 top-0 bottom-0 w-[min(82vw,320px)] bg-background border-r border-border shadow-2xl overflow-y-auto pb-[env(safe-area-inset-bottom)]">
              <div class="sticky top-0 z-10 flex items-center justify-between px-4 py-3 border-b border-border bg-background/95 backdrop-blur-xl">
                <a
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  class="flex items-center gap-2.5 min-h-11"
                >
                  <div class="w-9 h-9 bg-primary/10 flex items-center justify-center rounded-lg border border-primary/20 overflow-hidden">
                    <img
                      src="/logo.png"
                      alt="MOU-Guru"
                      class="w-full h-full object-cover p-0.5"
                    />
                  </div>
                  <div>
                    <span class="block font-black text-sm uppercase">
                      MOU-Guru
                    </span>
                    <span class="block text-[9px] uppercase tracking-widest text-muted-foreground">
                      Workspace
                    </span>
                  </div>
                </a>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  class="p-2 rounded-lg hover:bg-primary/5"
                >
                  <svg
                    class="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    stroke-width={2}
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
              <div class="py-4 px-2">
                {groups.map((g) => renderNavGroup(g))}
              </div>
            </div>
          </div>
        )}

        {/* Main content */}
        <main class="flex-1 px-0 md:px-0 lg:px-0 animate-fade-in overflow-y-auto min-h-0 pb-24 md:pb-12">
          {children}
        </main>

        {/* Mobile bottom navigation */}
        <nav
          aria-label="Primary navigation"
          class="fixed bottom-0 left-0 right-0 z-40 md:hidden border-t border-border/70 bg-background/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
        >
          <div class="grid grid-cols-5 h-[68px] px-1">
            {[
              {
                id: "dashboard",
                label: "Home",
                href: "/dashboard",
                icon: <IconDashboard class="w-5 h-5" />,
              },
              {
                id: "mous",
                label: "Agreements",
                href: "/mou",
                icon: <IconDocument class="w-5 h-5" />,
              },
              {
                id: "parties",
                label: "Partners",
                href: "/parties",
                icon: <IconHandshake class="w-5 h-5" />,
              },
              {
                id: "reports",
                label: "Reports",
                href: "/reports",
                icon: <IconTarget class="w-5 h-5" />,
              },
            ].map((item) => (
              <a
                href={item.href}
                class={`flex min-w-0 flex-col items-center justify-center gap-1 text-[10px] font-bold transition-colors ${
                  active === item.id ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <span
                  class={`flex h-8 w-10 items-center justify-center rounded-xl ${
                    active === item.id ? "bg-primary/10" : ""
                  }`}
                >
                  {item.icon}
                </span>
                <span class="truncate max-w-full px-1">{item.label}</span>
              </a>
            ))}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              class="flex min-w-0 flex-col items-center justify-center gap-1 text-[10px] font-bold text-muted-foreground"
              aria-label="Open menu"
            >
              <span class="flex h-8 w-10 items-center justify-center rounded-xl">
                <svg
                  class="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width={2}
                  aria-hidden="true"
                >
                  <path stroke-linecap="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </span>
              <span>More</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
