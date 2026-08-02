export const RISK_CONFIG = {
  low: {
    text: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20",
    glow: "shadow-[0_0_30px_rgba(16,185,129,0.1)]",
    barWidth: "25%",
    label: "LOW",
  },
  medium: {
    text: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
    glow: "shadow-[0_0_30px_rgba(245,158,11,0.1)]",
    barWidth: "50%",
    label: "MEDIUM",
  },
  high: {
    text: "text-orange-400",
    bg: "bg-orange-500/10",
    border: "border-orange-500/20",
    glow: "shadow-[0_0_30px_rgba(249,115,22,0.15)]",
    barWidth: "75%",
    label: "HIGH",
  },
  critical: {
    text: "text-red-500",
    bg: "bg-red-500/10",
    border: "border-red-500/20",
    glow: "shadow-[0_0_30px_rgba(239,68,68,0.2)]",
    barWidth: "100%",
    label: "CRITICAL",
  },
} as const;

export type RiskLevel = keyof typeof RISK_CONFIG;
