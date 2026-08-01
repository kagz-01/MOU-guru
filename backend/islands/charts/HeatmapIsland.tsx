import { useState } from "preact/hooks";

interface HeatmapDay {
  date: string;
  count: number;
  overdue: number;
}

interface HeatmapIslandProps {
  data: HeatmapDay[];
  startDate: Date;
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function HeatmapIsland({ data, startDate }: HeatmapIslandProps) {
  const [hoveredDay, setHoveredDay] = useState<HeatmapDay | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  const weeks: HeatmapDay[][] = [];
  const lookup = new Map(data.map((d) => [d.date, d]));

  // Build 8 weeks of grid
  for (let w = 0; w < 8; w++) {
    const week: HeatmapDay[] = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + w * 7 + d);
      const key = date.toISOString().slice(0, 10);
      week.push(lookup.get(key) || { date: key, count: 0, overdue: 0 });
    }
    weeks.push(week);
  }

  const maxCount = Math.max(...data.map((d) => d.count), 1);

  const handleMouseMove = (e: MouseEvent) => {
    setTooltipPos({ x: e.clientX, y: e.clientY });
  };

  const getIntensity = (day: HeatmapDay) => {
    if (day.count === 0) return 0;
    return day.count / maxCount;
  };

  const getCellColor = (day: HeatmapDay) => {
    const intensity = getIntensity(day);
    if (day.overdue > 0) {
      return `rgba(220, 38, 38, ${Math.max(intensity * 0.8, 0.15)})`;
    }
    if (day.count > 0) {
      return `rgba(22, 163, 74, ${Math.max(intensity * 0.7, 0.1)})`;
    }
    return "rgba(148, 163, 184, 0.05)";
  };

  const formatDisplayDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return `${DAYS[date.getDay()]}, ${
      MONTHS[date.getMonth()]
    } ${date.getDate()}`;
  };

  return (
    <div class="overflow-x-auto" onMouseMove={handleMouseMove}>
      {/* Day labels */}
      <div class="flex gap-1 mb-2">
        <div class="w-8" /> {/* Spacer for week labels */}
        {DAYS.map((day) => (
          <div
            key={day}
            class="w-5 h-4 flex items-center justify-center text-[8px] font-mono text-muted-foreground"
          >
            {day.charAt(0)}
          </div>
        ))}
      </div>

      {/* Heatmap grid */}
      <div class="flex gap-1">
        {weeks.map((week, wi) => (
          <div key={wi} class="flex flex-col gap-1">
            {/* Week number label */}
            <div class="w-8 h-5 flex items-center justify-end pr-1 text-[8px] font-mono text-muted-foreground/50">
              W{wi + 1}
            </div>
            {week.map((day, _di) => {
              const isHovered = hoveredDay?.date === day.date;
              const hasData = day.count > 0;

              return (
                <div
                  key={day.date}
                  class="w-5 h-5 rounded-[3px] transition-all duration-200 relative cursor-pointer"
                  style={{
                    backgroundColor: getCellColor(day),
                    transform: isHovered ? "scale(1.3)" : "scale(1)",
                    boxShadow: isHovered
                      ? `0 0 12px ${
                        day.overdue > 0
                          ? "rgba(220,38,38,0.5)"
                          : "rgba(22,163,74,0.5)"
                      }`
                      : "none",
                    zIndex: isHovered ? 10 : 1,
                  }}
                  onMouseEnter={() => setHoveredDay(day)}
                  onMouseLeave={() => setHoveredDay(null)}
                >
                  {/* Inner indicator dot for days with data */}
                  {hasData && !isHovered && (
                    <div
                      class="absolute inset-1 rounded-full"
                      style={{
                        backgroundColor: day.overdue > 0
                          ? "rgba(220,38,38,0.6)"
                          : "rgba(22,163,74,0.5)",
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Legend */}
      <div class="flex items-center gap-5 mt-4 pt-3 border-t border-border/10">
        <div class="flex items-center gap-1.5">
          <div class="w-3 h-3 rounded-[2px] bg-border/10" />
          <span class="text-[9px] text-muted-foreground">No obligations</span>
        </div>
        <div class="flex items-center gap-1.5">
          <div class="w-3 h-3 rounded-[2px] bg-green-500/30" />
          <span class="text-[9px] text-muted-foreground">On track</span>
        </div>
        <div class="flex items-center gap-1.5">
          <div class="w-3 h-3 rounded-[2px] bg-red-500/40" />
          <span class="text-[9px] text-muted-foreground">Has overdue</span>
        </div>
        <div class="ml-auto flex items-center gap-2">
          <span class="text-[9px] text-muted-foreground">Intensity:</span>
          <div class="flex gap-0.5">
            {[0.1, 0.3, 0.5, 0.7, 0.9].map((opacity) => (
              <div
                key={opacity}
                class="w-3 h-3 rounded-[2px]"
                style={{ backgroundColor: `rgba(22, 163, 74, ${opacity})` }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Floating Tooltip */}
      {hoveredDay && (
        <div
          class="fixed z-[100] pointer-events-none px-4 py-3 rounded-xl shadow-2xl border border-border/30 backdrop-blur-xl"
          style={{
            left: `${tooltipPos.x + 16}px`,
            top: `${tooltipPos.y - 12}px`,
            backgroundColor: "hsl(var(--background) / 0.98)",
            minWidth: "180px",
          }}
        >
          <div class="text-[11px] font-bold text-foreground mb-2 pb-2 border-b border-border/20">
            {formatDisplayDate(hoveredDay.date)}
          </div>
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <span class="text-[10px] text-muted-foreground">Due</span>
              <span class="text-sm font-black font-mono text-foreground">
                {hoveredDay.count}
              </span>
            </div>
            {hoveredDay.overdue > 0 && (
              <div class="flex items-center justify-between">
                <span class="text-[10px] text-red-500">Overdue</span>
                <span class="text-sm font-black font-mono text-red-500">
                  {hoveredDay.overdue}
                </span>
              </div>
            )}
            {hoveredDay.count === 0 && (
              <div class="text-[10px] text-muted-foreground italic">
                No obligations
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
