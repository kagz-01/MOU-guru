import { useEffect, useState } from "preact/hooks";
import { ExperienceProfile } from "../engine/experience.ts";

function applyPalette(palette: Record<string, string>) {
  const root = document.documentElement;
  root.style.setProperty("--accent", palette.accent);
  root.style.setProperty("--secondary", palette.surface);
  root.style.setProperty("--muted", palette.muted);
  root.style.setProperty("--border", palette.border);
  root.style.setProperty("--primary", palette.primary);
  root.style.setProperty("--background", palette.background);
  root.style.background = palette.background;
  root.style.color = palette.text;
}

function syncLayoutExperience(experience: ExperienceProfile) {
  const title = document.getElementById("experience-banner-title");
  const message = document.getElementById("experience-banner-message");
  const focus = document.getElementById("experience-banner-focus");

  if (title) {
    title.textContent =
      experience.mood === "urgent" || experience.tone === "risk-aware"
        ? "Action signal"
        : "Operational outlook";
  }
  if (message) {
    message.textContent = experience.message;
  }
  if (focus) {
    focus.textContent = experience.workflowFocus;
  }
}

export default function ExperienceRefreshIsland(props: {
  mouId: string;
  initialExperience: ExperienceProfile;
  onRefresh?: (experience: ExperienceProfile) => void;
}) {
  const [experience, setExperience] = useState(props.initialExperience);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    applyPalette(experience.palette as Record<string, string>);
    syncLayoutExperience(experience);
  }, [experience]);

  useEffect(() => {
    let source: EventSource | null = null;
    let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
    let reconnectAttempts = 0;
    const maxReconnectAttempts = 5;

    const connect = () => {
      source = new EventSource(`/api/mou/${props.mouId}/experience_sse`);

      source.addEventListener("experience:update", (event: MessageEvent) => {
        try {
          const updated = JSON.parse(event.data) as ExperienceProfile;
          setExperience(updated);
          props.onRefresh?.(updated);
          reconnectAttempts = 0;
        } catch {
          // Ignore malformed SSE payloads.
        }
      });

      source.onerror = () => {
        source?.close();
        if (reconnectAttempts < maxReconnectAttempts) {
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000);
          reconnectTimeout = setTimeout(() => {
            reconnectAttempts++;
            connect();
          }, delay);
        }
      };
    };

    connect();

    return () => {
      source?.close();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
    };
  }, [props.mouId]);

  const refreshExperience = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/mou/${props.mouId}/experience?force=true`);
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(
          errorData?.error || "Failed to refresh experience profile",
        );
      }
      const updated = await res.json() as ExperienceProfile;
      setExperience(updated);
      props.onRefresh?.(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div class="rounded-3xl border border-[var(--border)] bg-[var(--secondary)] p-5 shadow-sm transition-colors duration-300">
      <div class="flex items-center justify-between gap-4 mb-4">
        <div>
          <p class="text-[10px] uppercase tracking-[0.35em] text-[var(--muted-foreground)]">
            Experience State
          </p>
          <h3 class="text-base font-semibold text-foreground">
            Live orchestration profile
          </h3>
        </div>
        <button
          type="button"
          onClick={refreshExperience}
          class="rounded-full border border-[var(--accent)] px-4 py-2 text-sm font-semibold transition hover:bg-[var(--accent)]/10 disabled:opacity-50"
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div class="mb-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div class="grid gap-3 sm:grid-cols-2 mb-5">
        <div class="rounded-3xl border border-[var(--border)] p-4 bg-background/10">
          <p class="text-[10px] uppercase tracking-[0.35em] text-[var(--muted-foreground)]">
            Mood & tone
          </p>
          <p class="mt-2 font-semibold text-foreground">{experience.mood}</p>
          <p class="text-xs text-[var(--muted-foreground)]">
            {experience.tone}
          </p>
        </div>
        <div class="rounded-3xl border border-[var(--border)] p-4 bg-background/10">
          <p class="text-[10px] uppercase tracking-[0.35em] text-[var(--muted-foreground)]">
            Workflow focus
          </p>
          <p class="mt-2 font-semibold text-foreground leading-snug">
            {experience.workflowFocus}
          </p>
        </div>
      </div>

      <div class="grid gap-3">
        {(experience.workflowTiles ?? []).map((tile) => {
          const urgencyStyle = tile.urgency === "high"
            ? "border-rose-400/40 bg-rose-500/10 hover:bg-rose-500/15"
            : tile.urgency === "medium"
            ? "border-amber-400/30 bg-amber-400/10 hover:bg-amber-400/15"
            : "border-[var(--accent)]/20 bg-[var(--accent)]/10 hover:bg-[var(--accent)]/15";

          return (
            <a
              key={tile.title}
              href={tile.target}
              class={`group flex flex-col gap-3 rounded-3xl border p-4 transition duration-300 ${urgencyStyle}`}
            >
              <div class="flex items-center justify-between gap-3">
                <p class="text-sm font-semibold text-foreground">
                  {tile.title}
                </p>
                <span class="rounded-full bg-[var(--accent)]/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.28em] text-[var(--accent)]">
                  {tile.actionLabel}
                </span>
              </div>
              <p class="text-xs text-[var(--muted-foreground)] leading-relaxed">
                {tile.subtitle}
              </p>
            </a>
          );
        })}
      </div>
    </div>
  );
}
