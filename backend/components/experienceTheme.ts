import { ExperienceProfile } from "../engine/experience.ts";

type ExperiencePalette = {
  primary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
};

const paletteMap: Record<ExperienceProfile["theme"], ExperiencePalette> = {
  sage: {
    primary: "#10b981",
    accent: "#34d399",
    background: "#0f172a",
    surface: "rgba(15, 23, 42, 0.95)",
    text: "#f8fafc",
    muted: "#94a3b8",
    border: "rgba(16, 185, 129, 0.18)",
  },
  ember: {
    primary: "#f97316",
    accent: "#fb923c",
    background: "#131112",
    surface: "rgba(20, 20, 20, 0.96)",
    text: "#f8fafc",
    muted: "#cbd5e1",
    border: "rgba(249, 115, 22, 0.18)",
  },
  ocean: {
    primary: "#38bdf8",
    accent: "#60a5fa",
    background: "#0f172a",
    surface: "rgba(15, 23, 42, 0.95)",
    text: "#e2e8f0",
    muted: "#94a3b8",
    border: "rgba(56, 189, 248, 0.18)",
  },
  charcoal: {
    primary: "#a855f7",
    accent: "#c084fc",
    background: "#020617",
    surface: "rgba(10, 14, 23, 0.96)",
    text: "#f8fafc",
    muted: "#cbd5e1",
    border: "rgba(168, 85, 247, 0.18)",
  },
  neutral: {
    primary: "#7c3aed",
    accent: "#8b5cf6",
    background: "#0f172a",
    surface: "rgba(15, 23, 42, 0.95)",
    text: "#e2e8f0",
    muted: "#94a3b8",
    border: "rgba(124, 58, 237, 0.15)",
  },
};

export function getExperienceTheme(
  theme: ExperienceProfile["theme"],
): ExperiencePalette {
  return paletteMap[theme] ?? paletteMap.neutral;
}
