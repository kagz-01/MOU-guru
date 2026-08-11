import { JSX } from "preact";

interface SSOButtonProps {
  href?: string;
  icon: JSX.Element;
  label: string;
  comingSoon?: boolean;
}

export function SSOButton({ href, icon, label, comingSoon }: SSOButtonProps) {
  if (comingSoon) {
    return (
      <div class="relative flex items-center justify-center gap-3 w-full px-4 py-3 rounded-xl border border-border/30 bg-muted/20 cursor-not-allowed opacity-60 font-semibold text-sm text-muted-foreground select-none">
        {icon}
        <span>{label}</span>
        <span class="absolute right-3 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-full bg-border/40 text-muted-foreground text-[9px] font-black uppercase tracking-widest border border-border/30">
          Soon
        </span>
      </div>
    );
  }

  return (
    <a
      href={href}
      class="flex items-center justify-center gap-3 w-full px-4 py-3 rounded-xl border border-border/50 bg-background hover:bg-muted/60 hover:border-border transition-all duration-200 font-semibold text-sm text-foreground group"
    >
      {icon}
      <span>{label}</span>
    </a>
  );
}
