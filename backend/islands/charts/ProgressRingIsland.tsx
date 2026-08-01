import { useEffect, useState } from "preact/hooks";

interface ProgressRingIslandProps {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
  showDetails?: boolean;
  completedCount?: number;
  dueSoonCount?: number;
  overdueCount?: number;
}

export default function ProgressRingIsland({
  value,
  max,
  size = 140,
  strokeWidth = 12,
  color = "#16a34a",
  label,
  showDetails = false,
  completedCount = 0,
  dueSoonCount = 0,
  overdueCount = 0,
}: ProgressRingIslandProps) {
  const [mounted, setMounted] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    // Trigger animation after mount
    const timer = setTimeout(() => setMounted(true), 100);
    return () => clearTimeout(timer);
  }, []);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const percent = max > 0 ? value / max : 0;
  const targetOffset = circumference * (1 - percent);
  const currentOffset = mounted ? targetOffset : circumference;

  const getColor = () => {
    if (percent >= 0.7) return "#16a34a";
    if (percent >= 0.4) return "#f59e0b";
    return "#dc2626";
  };

  const ringColor = color === "#16a34a" ? getColor() : color;

  return (
    <div class="flex flex-col items-center gap-4">
      <div
        class="relative"
        style={{ width: `${size}px`, height: `${size}px` }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Background track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            stroke-width={strokeWidth}
            class="text-border/15"
          />

          {/* Progress arc */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={ringColor}
            stroke-width={hovered ? strokeWidth + 2 : strokeWidth}
            stroke-dasharray={circumference}
            stroke-dashoffset={currentOffset}
            stroke-linecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            style={{
              transition:
                "stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1), stroke-width 0.3s ease, filter 0.3s ease",
              filter: hovered
                ? `drop-shadow(0 0 12px ${ringColor}80)`
                : `drop-shadow(0 0 4px ${ringColor}40)`,
            }}
          />

          {/* Glow effect at the end of the arc */}
          {mounted && percent > 0 && (
            <circle
              cx={size / 2 +
                radius * Math.cos(-Math.PI / 2 + percent * 2 * Math.PI)}
              cy={size / 2 +
                radius * Math.sin(-Math.PI / 2 + percent * 2 * Math.PI)}
              r={strokeWidth / 2 + 2}
              fill={ringColor}
              opacity={0.4}
              style={{
                transition: "all 1.2s cubic-bezier(0.4, 0, 0.2, 1)",
                filter: "blur(4px)",
              }}
            />
          )}

          {/* Center percentage */}
          <text
            x="50%"
            y="46%"
            text-anchor="middle"
            dominant-baseline="central"
            class="fill-foreground font-mono font-black"
            font-size={size * 0.2}
            style={{
              transition: "all 0.3s ease",
              opacity: hovered ? 0.4 : 1,
            }}
          >
            {Math.round(percent * 100)}%
          </text>

          {/* Label */}
          {label && (
            <text
              x="50%"
              y="64%"
              text-anchor="middle"
              class="fill-muted-foreground"
              font-size="9"
              letter-spacing="0.15em"
              style={{
                transition: "all 0.3s ease",
                opacity: hovered ? 0.4 : 1,
              }}
            >
              {label.toUpperCase()}
            </text>
          )}
        </svg>

        {/* Hover tooltip */}
        {hovered && (
          <div
            class="absolute inset-0 flex items-center justify-center rounded-full"
            style={{
              backgroundColor: "hsl(var(--background) / 0.95)",
              backdropFilter: "blur(8px)",
            }}
          >
            <div class="text-center">
              <div
                class="text-lg font-black font-mono"
                style={{ color: ringColor }}
              >
                {value}/{max}
              </div>
              <div class="text-[9px] text-muted-foreground uppercase tracking-wider">
                {label || "Score"}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Detail cards */}
      {showDetails && (
        <div class="grid grid-cols-3 gap-3 w-full">
          <div class="text-center p-2 rounded-lg bg-green-500/5 border border-green-500/10">
            <p class="text-base font-black text-green-500 font-mono">
              {completedCount}
            </p>
            <p class="text-[8px] uppercase tracking-widest text-muted-foreground mt-0.5">
              Done
            </p>
          </div>
          <div class="text-center p-2 rounded-lg bg-amber-500/5 border border-amber-500/10">
            <p class="text-base font-black text-amber-500 font-mono">
              {dueSoonCount}
            </p>
            <p class="text-[8px] uppercase tracking-widest text-muted-foreground mt-0.5">
              Due Soon
            </p>
          </div>
          <div class="text-center p-2 rounded-lg bg-red-500/5 border border-red-500/10">
            <p class="text-base font-black text-red-500 font-mono">
              {overdueCount}
            </p>
            <p class="text-[8px] uppercase tracking-widest text-muted-foreground mt-0.5">
              Overdue
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
