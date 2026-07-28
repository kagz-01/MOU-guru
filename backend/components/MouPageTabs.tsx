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
  { label: "Overview", href: (id: string) => `/mou/${id}`, id: "Overview" },
  {
    label: "Parties",
    href: (id: string) => `/mou/${id}/parties`,
    id: "Parties",
  },
  {
    label: "Milestones",
    href: (id: string) => `/mou/${id}/milestones`,
    id: "Milestones",
  },
  {
    label: "Documents",
    href: (id: string) => `/mou/${id}/attachments`,
    id: "Documents",
  },
  { label: "Edit", href: (id: string) => `/mou/${id}/edit`, id: "Edit" },
];

export default function MouPageTabs(
  { mouId, active, counts }: MouPageTabsProps,
) {
  return (
    <div class="mb-6 flex flex-wrap gap-3">
      {tabs.map((tab) => {
        const milestoneBadge =
          tab.id === "Milestones" && (counts?.overdue || counts?.dueSoon)
            ? counts?.overdue
              ? `${counts.overdue} overdue`
              : `${counts.dueSoon} due soon`
            : null;
        const partiesBadge =
          tab.id === "Parties" && typeof counts?.parties === "number"
            ? `${counts.parties} parties`
            : null;

        return (
          <a
            key={tab.id}
            href={tab.href(mouId)}
            class={`rounded-full border px-4 py-2 text-sm font-semibold transition-all ${
              active === tab.id
                ? "bg-primary text-primary-foreground border-primary shadow-sm shadow-primary/10"
                : "bg-background/90 text-muted-foreground border-border hover:bg-primary/10 hover:text-foreground"
            }`}
          >
            <span class="inline-flex items-center gap-2">
              {tab.label}
              {(milestoneBadge || partiesBadge)
                ? (
                  <span class="rounded-full bg-foreground/5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground border border-border/10">
                    {milestoneBadge ?? partiesBadge}
                  </span>
                )
                : null}
            </span>
          </a>
        );
      })}
    </div>
  );
}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
