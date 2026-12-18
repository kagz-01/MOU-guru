type MouPageTabsProps = {
  mouId: string;
  active: string;
  counts?: {
    dueSoon?: number;
    overdue?: number;
    pending?: number;
    parties?: number;
  };
};

const tabs = [
  {
    label: "Overview",
    href: (id: string) => `/mou/${id}`,
    id: "Overview",
    icon: "🗂",
  },
  {
    label: "Parties",
    href: (id: string) => `/mou/${id}/parties`,
    id: "Parties",
    icon: "👥",
  },
  {
    label: "Milestones",
    href: (id: string) => `/mou/${id}/milestones`,
    id: "Milestones",
    icon: "📅",
  },
  {
    label: "Documents",
    href: (id: string) => `/mou/${id}/attachments`,
    id: "Documents",
    icon: "📎",
  },
  {
    label: "Edit",
    href: (id: string) => `/mou/${id}/edit`,
    id: "Edit",
    icon: "✏️",
  },
];

export default function MouPageTabs(
  { mouId, active, counts }: MouPageTabsProps,
) {
  return (
    <div class="sticky top-14 z-30 -mx-4 md:static md:mx-0 mb-5 md:mb-8 px-4 md:px-0 py-2 md:py-0 bg-background/95 md:bg-transparent backdrop-blur-xl md:backdrop-blur-none border-b border-border/20 md:border-0">
      {/* Glassmorphic floating tab bar */}
      <div class="flex md:inline-flex gap-1.5 p-1.5 rounded-[2rem] bg-background/60 backdrop-blur-2xl border border-border/30 shadow-xl overflow-x-auto md:overflow-visible scrollbar-none">
        {tabs.map((tab) => {
          const isActive = active === tab.id;

          const badge =
            tab.id === "Milestones" && (counts?.overdue || counts?.dueSoon)
              ? counts?.overdue
                ? {
                  label: `${counts.overdue}`,
                  color: "bg-rose-500 text-white",
                }
                : {
                  label: `${counts.dueSoon}`,
                  color: "bg-amber-500 text-white",
                }
              : tab.id === "Parties" && typeof counts?.parties === "number"
              ? {
                label: `${counts.parties}`,
                color: "bg-primary/20 text-primary",
              }
              : null;

          return (
            <a
              key={tab.id}
              href={tab.href(mouId)}
              class={`relative shrink-0 flex items-center gap-2 px-4 sm:px-5 min-h-11 sm:min-h-0 py-2.5 rounded-[1.5rem] text-[10px] sm:text-[11px] font-black uppercase tracking-widest transition-all duration-300 ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/60"
              }`}
            >
              <span class="text-sm leading-none">{tab.icon}</span>
              <span>{tab.label}</span>
              {badge && (
                <span
                  class={`min-w-[1.2rem] h-5 px-1.5 rounded-full text-[9px] font-black flex items-center justify-center ${badge.color}`}
                >
                  {badge.label}
                </span>
              )}
              {isActive && (
                <span class="absolute inset-0 rounded-[1.5rem] ring-1 ring-primary/40 pointer-events-none" />
              )}
            </a>
          );
        })}
      </div>
    </div>
  );
}
