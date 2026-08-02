import { JSX } from "preact";

export function SSOButton(
  { href, icon, label }: {
    href: string;
    icon: JSX.Element;
    label: string;
  },
) {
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
