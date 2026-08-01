import { useState } from "preact/hooks";

interface BarChartData {
  label: string;
  value: number;
  secondaryValue?: number;
}

interface BarChartIslandProps {
  data: BarChartData[];
  title: string;
  height?: number;
  primaryColor?: string;
  secondaryColor?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  showValues?: boolean;
}

export default function BarChartIsland({
  data,
  title,
  height = 160,
  primaryColor = "#3b82f6",
  secondaryColor = "#16a34a",
  primaryLabel = "Created",
  secondaryLabel = "Completed",
  showValues = true,
}: BarChartIslandProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  if (data.length === 0) {
    return (
      <div class="flex flex-col gap-4">
        <h4 class="text-xs font-bold uppercase tracking-[0.25em] text-muted-foreground">
          {title}
        </h4>
        <div
          class="flex items-center justify-center rounded-xl bg-background/50 border border-border/10"
          style={{ height: `${height}px` }}
        >
          <p class="text-muted-foreground italic text-sm">No data available</p>
        </div>
      </div>
    );
  }

  const maxValue = Math.max(
    ...data.map((d) => Math.max(d.value, d.secondaryValue || 0)),
    1,
  );

  const hasSecondary = data.some((d) => d.secondaryValue !== undefined);

  const handleMouseMove = (e: MouseEvent) => {
    setTooltipPos({ x: e.clientX, y: e.clientY });
  };

  return (
    <div class="flex flex-col gap-4" onMouseMove={handleMouseMove}>
      <h4 class="text-xs font-bold uppercase tracking-[0.25em] text-muted-foreground">
        {title}
      </h4>

      <div class="flex items-end gap-1.5" style={{ height: `${height}px` }}>
        {data.map((item, i) => {
          const isHovered = hoveredIndex === i;
          const heightPct = (item.value / maxValue) * 100;
          const secondaryHeightPct = item.secondaryValue
            ? (item.secondaryValue / maxValue) * 100
            : 0;

          return (
            <div
              key={item.label}
              class="flex-1 flex flex-col items-center gap-1 group cursor-pointer"
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {/* Tooltip */}
              {isHovered && (
                <div
                  class="fixed z-[100] pointer-events-none px-3 py-2 rounded-lg shadow-xl border border-border/30 backdrop-blur-md"
                  style={{
                    left: `${tooltipPos.x + 12}px`,
                    top: `${tooltipPos.y - 8}px`,
                    backgroundColor: "hsl(var(--background) / 0.98)",
                    transform: "translate(-50%, -100%)",
                  }}
                >
                  <div class="text-[11px] font-bold text-foreground mb-1 pb-1 border-b border-border/20">
                    {item.label}
                  </div>
                  <div class="space-y-1">
                    <div class="flex items-center gap-2">
                      <div
                        class="w-2 h-2 rounded-full"
                        style={{ backgroundColor: primaryColor }}
                      />
                      <span class="text-[10px] text-muted-foreground">
                        {primaryLabel}:
                      </span>
                      <span class="text-xs font-black font-mono text-foreground">
                        {item.value}
                      </span>
                    </div>
                    {item.secondaryValue !== undefined && (
                      <div class="flex items-center gap-2">
                        <div
                          class="w-2 h-2 rounded-full"
                          style={{ backgroundColor: secondaryColor }}
                        />
                        <span class="text-[10px] text-muted-foreground">
                          {secondaryLabel}:
                        </span>
                        <span class="text-xs font-black font-mono text-foreground">
                          {item.secondaryValue}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Bar container */}
              <div class="flex-1 w-full flex flex-col justify-end relative">
                {/* Value label */}
                {showValues && isHovered && (
                  <span class="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-mono text-foreground font-bold whitespace-nowrap">
                    {item.value}
                  </span>
                )}

                {/* Bars */}
                <div class="flex gap-0.5 h-full items-end">
                  {/* Primary bar */}
                  <div
                    class="flex-1 rounded-t-sm transition-all duration-300 border border-white/10"
                    style={{
                      height: `${Math.max(heightPct, 2)}%`,
                      backgroundColor: isHovered
                        ? primaryColor
                        : `${primaryColor}99`,
                      boxShadow: isHovered
                        ? `0 0 12px ${primaryColor}60`
                        : "none",
                    }}
                  />

                  {/* Secondary bar */}
                  {hasSecondary && (
                    <div
                      class="flex-1 rounded-t-sm transition-all duration-300 border border-white/10"
                      style={{
                        height: `${Math.max(secondaryHeightPct, 2)}%`,
                        backgroundColor: isHovered
                          ? secondaryColor
                          : `${secondaryColor}99`,
                        boxShadow: isHovered
                          ? `0 0 12px ${secondaryColor}60`
                          : "none",
                      }}
                    />
                  )}
                </div>
              </div>

              {/* Label */}
              <span
                class="text-[8px] font-mono uppercase transition-colors duration-200"
                style={{
                  color: isHovered
                    ? "hsl(var(--foreground))"
                    : "hsl(var(--muted-foreground))",
                }}
              >
                {item.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      {hasSecondary && (
        <div class="flex items-center justify-center gap-5 pt-2 border-t border-border/10">
          <div class="flex items-center gap-2">
            <div
              class="w-3 h-2 rounded-sm"
              style={{ backgroundColor: primaryColor }}
            />
            <span class="text-[9px] text-muted-foreground">{primaryLabel}</span>
          </div>
          <div class="flex items-center gap-2">
            <div
              class="w-3 h-2 rounded-sm"
              style={{ backgroundColor: secondaryColor }}
            />
            <span class="text-[9px] text-muted-foreground">
              {secondaryLabel}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
