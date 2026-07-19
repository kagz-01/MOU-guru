import { askGeminiJSON } from "./llm.ts";
import { getMOUById, MOU } from "../../database/models/mou.ts";
import {
  getObligationsByMOU,
  Obligation,
} from "../../database/models/obligation.ts";
import {
  getPartiesByMOU,
  MOUPartyDetail,
} from "../../database/models/mou_parties.ts";
import { queryObject } from "../../database/connection.ts";
import { DisputeSimulation } from "../../database/models/engine_views.ts";
import {
  getAllPersistedExperienceStates,
  saveExperienceState,
} from "../../database/models/experience.ts";
import { publishExperienceUpdate } from "./experience_events.ts";

export type ExperiencePalette = {
  primary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
};

export type ExperienceTile = {
  title: string;
  subtitle: string;
  urgency: "low" | "medium" | "high";
  target: string;
  actionLabel: string;
};

export type ExperienceProfile = {
  mood: "calm" | "urgent" | "confident" | "advisory" | "alert";
  palette: ExperiencePalette;
  tone: "operational" | "collaborative" | "risk-aware";
  theme: "sage" | "ember" | "ocean" | "charcoal" | "neutral";
  workflowFocus: string;
  message: string;
  nextSteps: string[];
  workflowTiles: ExperienceTile[];
  signalFlags: {
    overdue: boolean;
    expiring: boolean;
    finalized: boolean;
    blocked: boolean;
  };
};

const EXPERIENCE_PALETTE_MAP: Record<
  ExperienceProfile["theme"],
  ExperiencePalette
> = {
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

export const DEFAULT_EXPERIENCE_PROFILE: ExperienceProfile = {
  mood: "calm",
  palette: EXPERIENCE_PALETTE_MAP.neutral,
  tone: "operational",
  theme: "neutral",
  workflowFocus:
    "Maintain protocol coverage and stay aligned with existing obligations.",
  message: "Steady workflow, no urgent action required.",
  nextSteps: [
    "Review upcoming milestones",
    "Confirm party coverage",
    "Monitor risk signals",
  ],
  workflowTiles: [
    {
      title: "Review Parties",
      subtitle: "Confirm stakeholder assignments and protocol exposure.",
      urgency: "medium",
      target: "/mou",
      actionLabel: "Review now",
    },
    {
      title: "Update Milestones",
      subtitle: "Keep deliverables aligned with the current execution plan.",
      urgency: "low",
      target: "/mou",
      actionLabel: "Update timeline",
    },
    {
      title: "Upload Documents",
      subtitle: "Add the latest agreements, amendments, or verification files.",
      urgency: "low",
      target: "/mou",
      actionLabel: "Attach evidence",
    },
  ],
  signalFlags: {
    overdue: false,
    expiring: false,
    finalized: false,
    blocked: false,
  },
};

export type ExperienceContext = {
  mou: MOU;
  obligations: Obligation[];
  parties: MOUPartyDetail[];
  simulations: DisputeSimulation[];
  currentUserRole?: string;
  recentActivity?: string[];
};

function getPaletteForTheme(
  theme: ExperienceProfile["theme"],
): ExperiencePalette {
  return EXPERIENCE_PALETTE_MAP[theme] ?? EXPERIENCE_PALETTE_MAP.neutral;
}

function buildExperiencePrompt(context: ExperienceContext): string {
  const {
    mou,
    obligations,
    parties,
    simulations,
    currentUserRole,
    recentActivity,
  } = context;

  const overdue =
    obligations.filter((o) =>
      o.status !== "Completed" && new Date(o.due_date).getTime() < Date.now()
    ).length;
  const dueSoon = obligations.filter((o) => {
    const due = new Date(o.due_date).getTime();
    return due >= Date.now() && due <= Date.now() + 1000 * 60 * 60 * 24 * 30;
  }).length;
  const _missingParties = parties.length === 0;
  const riskCount = simulations.length;
  const finalized = mou.is_finalized;
  const recentActivityLines = recentActivity && recentActivity.length
    ? recentActivity.map((item) => `- ${item}`).join("\n")
    : "- none";

  return `You are an AI experience director for an agreement operations system. Create a compact experience profile for a protocol dashboard.

Context:
- title: ${mou.title}
- reference_no: ${mou.reference_no}
- status: ${mou.status}
- start_date: ${mou.start_date?.toISOString() ?? "N/A"}
- end_date: ${mou.end_date?.toISOString() ?? "N/A"}
- confidentiality_level: ${mou.confidentiality_level}
- governing_law: ${mou.governing_law || "unspecified"}
- obligations tracked: ${obligations.length}
- overdue obligations: ${overdue}
- due soon obligations: ${dueSoon}
- party connections: ${parties.length}
- risk simulations logged: ${riskCount}
- finalized: ${finalized}
- current_user_role: ${currentUserRole ?? "unknown"}
- recent_activity:
${recentActivityLines}

Respond with valid JSON only in this format:
{
  "mood": "calm|urgent|confident|advisory|alert",
  "tone": "operational|collaborative|risk-aware",
  "theme": "sage|ember|ocean|charcoal|neutral",
  "palette": {
    "primary": "#...",
    "accent": "#...",
    "background": "#...",
    "surface": "#...",
    "text": "#...",
    "muted": "#...",
    "border": "#..."
  },
  "workflowFocus": "short statement",
  "message": "short banner message",
  "nextSteps": ["...", "..."],
  "workflowTiles": [
    {
      "title": "...",
      "subtitle": "...",
      "urgency": "low|medium|high",
      "target": "/mou/{id}/...",
      "actionLabel": "..."
    }
  ],
  "signalFlags": {
    "overdue": true|false,
    "expiring": true|false,
    "finalized": true|false,
    "blocked": true|false
  }
}

Generate a profile that maps the current operational state to a UI mood, palette, and adaptive workflow steps. Use red/orange for urgent status, blue/green for calm, and choose a palette that matches the tone. Prioritize overdue and expiring items in the workflow suggestions if they exist.
`;
}

export async function generateExperienceProfile(
  context: ExperienceContext,
): Promise<ExperienceProfile> {
  const profile = await askGeminiJSON<ExperienceProfile>(
    buildExperiencePrompt(context),
    DEFAULT_EXPERIENCE_PROFILE,
  );

  const merged: ExperienceProfile = {
    ...DEFAULT_EXPERIENCE_PROFILE,
    ...profile,
    palette: profile.palette ??
      getPaletteForTheme(profile.theme ?? DEFAULT_EXPERIENCE_PROFILE.theme),
    workflowTiles: profile.workflowTiles?.length
      ? profile.workflowTiles
      : DEFAULT_EXPERIENCE_PROFILE.workflowTiles,
    signalFlags: {
      ...DEFAULT_EXPERIENCE_PROFILE.signalFlags,
      ...profile.signalFlags,
    },
  };

  // Persist the generated experience profile for runtime recovery and cross-component sync.
  if (context.mou?.mou_id) {
    await saveExperienceState(
      context.mou.mou_id,
      merged as unknown as Record<string, unknown>,
    );
    publishExperienceUpdate(context.mou.mou_id, merged);
  }

  return merged;
}

export async function refreshExperienceForMOU(
  mouId: string,
  currentUserRole?: string,
): Promise<ExperienceProfile> {
  const mou = await getMOUById(mouId);
  if (!mou) {
    throw new Error(`MOU ${mouId} not found`);
  }
  const obligations = await getObligationsByMOU(mouId);
  const parties = await getPartiesByMOU(mouId);
  const simulations = await queryObject<DisputeSimulation>(
    `SELECT * FROM dispute_simulations WHERE mou_id = $1 ORDER BY created_at DESC`,
    [mouId],
  );

  return await generateExperienceProfile({
    mou,
    obligations,
    parties,
    simulations,
    currentUserRole,
    recentActivity: [],
  });
}

export async function publishPersistedExperienceStates(): Promise<void> {
  const states = await getAllPersistedExperienceStates();
  for (const state of states) {
    publishExperienceUpdate(state.mou_id, state.profile_json);
  }
}
