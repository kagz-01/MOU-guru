import { ComponentChildren } from "preact";
import { useState } from "preact/hooks";
import ThemeToggle from "../islands/ThemeToggle.tsx";
import NotificationBell from "../islands/NotificationBell.tsx";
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
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export default function AppLayout(
  { children, user, active = "dashboard" }: AppLayoutProps,
) {
  const [mobileOpen, setMobileOpen] = useState(false);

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
      label: "AI Insights",
      href: "/synthesis",
      id: "synthesis",
      icon: <IconTarget class="w-5 h-5" />,
    },
  ];

  const settingsItems: NavItem[] = isAdmin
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
        label: "Notifications",
        href: "/settings/notifications",
        id: "settings-notifications",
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
    { title: "Core", items: coreItems },
    { title: "Intelligence", items: intelItems },
    ...(settingsItems.length > 0
      ? [{ title: "Settings", items: settingsItems }]
      : []),
  ];

  const renderNavGroup = (group: NavGroup) => (
    <div class="mb-6">
      <p class="text-[9px] font-black uppercase tracking-[0.25em] text-muted-foreground/60 px-4 mb-3">
        {group.title}
      </p>
      <ul class="space-y-1">
        {group.items.map((item) => (
          <li key={item.id}>
            <a
              href={item.href}
              class={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200 text-sm ${
                active === item.id
                  ? "bg-primary text-primary-foreground font-bold"
                  : "text-muted-foreground hover:bg-primary/5 hover:text-foreground"
              }`}
            >
              <span class={active === item.id ? "text-primary-foreground" : ""}>
                {item.icon}
              </span>
              <span class="font-semibold tracking-wide">{item.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );

  const sidebar = (
    <nav class="w-[240px] bg-background border-r border-border/50 py-6 px-4 overflow-y-auto flex-shrink-0">
      <a href="/" class="flex items-center gap-3 px-4 mb-8">
        <div class="w-9 h-9 bg-primary/10 flex items-center justify-center rounded-lg border border-primary/20 overflow-hidden">
          <img
            src="/logo.png"
            alt="MOU-Guru"
            class="w-full h-full object-cover p-0.5"
          />
        </div>
        <span class="font-black text-sm tracking-tight uppercase">
          MOU-Guru
        </span>
      </a>
      {groups.map((g) => renderNavGroup(g))}
    </nav>
  );

  return (
    <div class="min-h-screen text-foreground transition-colors duration-300 bg-background">
      {/* Header */}
      <header class="sticky top-0 z-40 border-b border-border/50 bg-secondary/50 backdrop-blur-md">
        <div class="flex items-center justify-between px-4 md:px-8 h-14">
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
            <a href="/" class="hidden md:flex items-center gap-2.5">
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

          {/* Center: search */}
          <div class="hidden md:flex flex-1 max-w-md mx-8">
            <a
              href="/search"
              class="flex items-center gap-2 w-full px-4 py-1.5 rounded-full border border-border/50 bg-background/50 text-muted-foreground text-sm hover:border-primary/30 transition-colors"
            >
              <svg
                class="w-4 h-4"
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
              <span>Search agreements...</span>
            </a>
          </div>

          {/* Right: user actions */}
          <div class="flex items-center gap-2 md:gap-3">
            <span class="hidden lg:block text-xs font-bold text-muted-foreground">
              {user?.name}
            </span>
            <span class="hidden lg:block text-[9px] uppercase tracking-widest text-primary font-black px-2 py-0.5 border border-primary/30 rounded">
              {user?.role}
            </span>
            <div class="w-px h-5 bg-border" />
            <NotificationBell />
            <div class="w-px h-5 bg-border" />
            <ThemeToggle />
            <div class="w-px h-5 bg-border" />
            <a
              href="/logout"
              class="text-[10px] border border-border px-3 py-1.5 rounded-full font-bold uppercase tracking-wider text-muted-foreground hover:bg-rose-500 hover:text-white hover:border-rose-500 transition-colors"
            >
              Sign Out
            </a>
          </div>
        </div>
      </header>

      <div class="flex flex-1" style={{ height: "calc(100vh - 3.5rem)" }}>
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
            <div class="absolute left-0 top-0 bottom-0 w-[260px] bg-background border-r border-border shadow-2xl overflow-y-auto">
              <div class="flex items-center justify-between px-4 py-4 border-b border-border">
                <a href="/" class="flex items-center gap-2.5">
                  <div class="w-8 h-8 bg-primary/10 flex items-center justify-center rounded-lg border border-primary/20 overflow-hidden">
                    <img
                      src="/logo.png"
                      alt="MOU-Guru"
                      class="w-full h-full object-cover p-0.5"
                    />
                  </div>
                  <span class="font-black text-xs tracking-tight uppercase">
                    MOU-Guru
                  </span>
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
        <main class="flex-1 p-4 md:p-8 lg:p-10 animate-fade-in overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
