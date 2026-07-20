import { ComponentChildren } from "preact";
import ThemeToggle from "../islands/ThemeToggle.tsx";
import NotificationBell from "../islands/NotificationBell.tsx";
import {
  IconDashboard,
  IconDocument,
  IconHandshake,
  IconTarget,
  IconUsers,
} from "./Icons.tsx";
import { ExperienceProfile } from "../engine/experience.ts";
import { getExperienceTheme } from "./experienceTheme.ts";

type AppLayoutProps = {
  children: ComponentChildren;
  user?: {
    name: string;
    role: string;
  };
  active?: string;
  experience?: ExperienceProfile;
};

export default function AppLayout(
  { children, user, active = "dashboard", experience }: AppLayoutProps,
) {
  const navItems = [
    {
      label: "Home",
      href: "/dashboard",
      id: "dashboard",
      icon: <IconDashboard class="w-6 h-6" />,
    },
    {
      label: "Agreements",
      href: "/mou",
      id: "mous",
      icon: <IconDocument class="w-6 h-6" />,
    },
    {
      label: "Partners",
      href: "/parties",
      id: "parties",
      icon: <IconHandshake class="w-6 h-6" />,
    },
    {
      label: "Analytics",
      href: "/analytics",
      id: "analytics",
      icon: (
        <svg
          class="w-6 h-6"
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
    {
      label: "AI Insights",
      href: "/synthesis",
      id: "synthesis",
      icon: <IconTarget class="w-6 h-6" />,
    },
    {
      label: "Smart Search",
      href: "/search",
      id: "search",
      icon: (
        <svg
          class="w-6 h-6"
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
      ),
    },
  ];

  if (user?.role === "admin" || user?.role === "superadmin") {
    navItems.push({
      label: "Manage Users",
      href: "/admin/users",
      id: "users",
      icon: <IconUsers class="w-6 h-6" />,
    });
    navItems.push({
      label: "Organization Profile",
      href: "/settings/organization",
      id: "organization",
      icon: (
        <svg
          class="w-6 h-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width={2}
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M4 6h16M4 10h16M7 14h10M7 18h7"
          />
        </svg>
      ),
    });
    navItems.push({
      label: "Partner Settings",
      href: "/settings/partners",
      id: "partner_settings",
      icon: <IconHandshake class="w-6 h-6" />,
    });
    navItems.push({
      label: "Reports",
      href: "/reports",
      id: "reports",
      icon: <IconDocument class="w-6 h-6" />,
    });
  }

  const palette = experience
    ? experience.palette
    : getExperienceTheme("neutral");
  const headerMessage = experience?.message ??
    "Steady workflow, no urgent action required.";
  const headerFocus = experience?.workflowFocus ??
    "Maintain protocol coverage and stay aligned with existing obligations.";
  const pageStyle = {
    background: palette.background,
    color: palette.text,
    ["--accent" as const]: palette.accent,
    ["--surface" as const]: palette.surface,
    ["--text-muted" as const]: palette.muted,
    ["--card-border" as const]: palette.border,
    ["--primary" as const]: palette.primary,
    ["--background" as const]: palette.background,
  };

  return (
    <div
      class="min-h-screen text-foreground transition-colors duration-300 motion-safe:transition"
      style={pageStyle}
    >
      <header
        class="border-b border-border/50 py-6 px-6 md:px-10"
        style={{ background: "var(--surface)" }}
      >
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <a
              href="/"
              class="w-10 h-10 bg-primary/10 flex items-center justify-center rounded-xl border border-primary/20 hover:border-primary/50 transition-colors overflow-hidden"
            >
              <img
                src="/logo.png"
                alt="MOU-Guru"
                class="w-full h-full object-cover p-1"
              />
            </a>
            <span class="text-xs font-bold uppercase tracking-widest text-muted-foreground hidden md:block">
              MOU-Guru
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-4">
            <div class="flex flex-col items-end">
              <span class="font-bold text-sm leading-none">{user?.name}</span>
              <span class="text-[10px] uppercase tracking-widest text-primary font-black mt-1">
                [ {user?.role} ]
              </span>
            </div>
            <div class="h-6 w-px bg-border mx-2" />
            <NotificationBell />
            <div class="h-6 w-px bg-border mx-2" />
            <ThemeToggle />
            <div class="h-6 w-px bg-border mx-2" />
            <a
              href="/logout"
              class="text-xs border border-border px-4 py-2 rounded-full font-bold uppercase tracking-wider text-muted-foreground hover:bg-rose-500 hover:text-white hover:border-rose-500 transition-colors"
            >
              Sign Out
            </a>
          </div>
        </div>

        {experience && (
          <div
            class="mt-6 rounded-[1.75rem] border p-6 shadow-[0_20px_60px_-35px_rgba(15,23,42,0.85)]"
            style={{
              borderColor: "var(--accent)",
              background: "rgba(255,255,255,0.05)",
            }}
          >
            <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <p class="text-[10px] uppercase tracking-[0.35em] text-[var(--text-muted)] mb-2">
                  Experience directive
                </p>
                <h2
                  id="experience-banner-title"
                  class="text-xl font-bold text-foreground mb-2"
                >
                  {experience.mood === "urgent" ||
                      experience.tone === "risk-aware"
                    ? "Action signal"
                    : "Operational outlook"}
                </h2>
                <p
                  id="experience-banner-message"
                  class="text-sm text-[var(--text-muted)] max-w-3xl"
                >
                  {headerMessage}
                </p>
              </div>
              <div class="text-right">
                <p class="text-[10px] uppercase tracking-[0.35em] text-[var(--text-muted)] mb-2">
                  Workflow focus
                </p>
                <p
                  id="experience-banner-focus"
                  class="font-semibold text-foreground"
                >
                  {headerFocus}
                </p>
              </div>
            </div>
          </div>
        )}
      </header>

      <div class="flex flex-1 overflow-hidden">
        {/* Smooth Navigation Sidebar */}
        <nav class="w-[280px] bg-background/50 backdrop-blur-sm border-r border-border/50 py-8 px-6 hidden md:block overflow-y-auto">
          <h2 class="text-[10px] font-bold font-sans uppercase tracking-[0.2em] text-muted-foreground mb-6 opacity-60 px-4">
            Navigation
          </h2>
          <ul class="space-y-2">
            {navItems.map((item) => (
              <li key={item.id}>
                <a
                  href={item.href}
                  class={`flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all duration-300 cursor-pointer group ${
                    active === item.id
                      ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                      : "bg-transparent text-muted-foreground hover:bg-primary/5 hover:text-foreground"
                  }`}
                >
                  <span
                    class={`opacity-90 ${
                      active === item.id
                        ? "text-primary-foreground"
                        : "group-hover:text-primary"
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span class="font-bold uppercase tracking-wider text-sm">
                    {item.label}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Main Content Area */}
        <main class="flex-1 p-6 md:p-10 lg:p-12 animate-fade-in overflow-y-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}

{/* aria-label */}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
