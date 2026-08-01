import { useRef, useState } from "preact/hooks";

interface DonutSegment {
  label: string;
  value: number;
}

interface DonutChartIslandProps {
  data: DonutSegment[];
  colors: string[];
  size?: number;
  strokeWidth?: number;
  title?: string;
}

export default function DonutChartIsland({
  data,
  colors,
  size = 200,
  strokeWidth = 28,
  title,
}: DonutChartIslandProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);

  const total = data.reduce((a, d) => a + d.value, 0);

  if (total === 0) {
    return (
      <div class="flex flex-col items-center gap-4">
        {title && (
          <h4 class="text-xs font-bold uppercase tracking-[0.25em] text-muted-foreground">
            {title}
          </h4>
        )}
        <div
          style={{ width: `${size}px`, height: `${size}px` }}
          class="rounded-full border-4 border-border/20 flex items-center justify-center bg-background/50"
        >
          <span class="text-xs text-muted-foreground font-medium">No data</span>
        </div>
      </div>
    );
  }

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const _innerRadius = radius - strokeWidth / 2;
  let cumulativePercent = 0;

  const handleMouseMove = (e: MouseEvent) => {
    if (svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      setTooltipPos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    }
  };

  return (
    <div class="flex flex-col items-center gap-4">
      {title && (
        <h4 class="text-xs font-bold uppercase tracking-[0.25em] text-muted-foreground">
          {title}
        </h4>
      )}
      <div class="relative" style={{ width: `${size}px`, height: `${size}px` }}>
        <svg
          ref={svgRef}
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoveredIndex(null)}
          class="drop-shadow-lg"
        >
          {/* Background circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            stroke-width={strokeWidth}
            class="text-border/10"
          />

          {/* Data segments */}
          {data.map((item, i) => {
            const percent = item.value / total;
            const strokeDasharray = `${circumference * percent} ${
              circumference * (1 - percent)
            }`;
            const rotation = cumulativePercent * 360 - 90;
            cumulativePercent += percent;
            const isHovered = hoveredIndex === i;
            const _scale = isHovered ? 1.05 : 1;
            const opacity = hoveredIndex === null || isHovered ? 1 : 0.6;

            return (
              <circle
                key={item.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={colors[i % colors.length]}
                stroke-width={isHovered ? strokeWidth + 4 : strokeWidth}
                stroke-dasharray={strokeDasharray}
                transform={`rotate(${rotation} ${size / 2} ${size / 2})`}
                style={{
                  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                  opacity,
                  transformOrigin: "center",
                  filter: isHovered
                    ? `drop-shadow(0 0 8px ${colors[i % colors.length]}80)`
                    : "none",
                }}
                onMouseEnter={() => setHoveredIndex(i)}
                class="cursor-pointer"
              />
            );
          })}

          {/* Center text */}
          <text
            x="50%"
            y="44%"
            text-anchor="middle"
            class="fill-foreground font-serif font-black"
            font-size="28"
            style={{
              transition: "all 0.3s ease",
              opacity: hoveredIndex === null ? 1 : 0.3,
            }}
          >
            {total}
          </text>
          <text
            x="50%"
            y="60%"
            text-anchor="middle"
            class="fill-muted-foreground"
            font-size="10"
            letter-spacing="0.15em"
            style={{
              transition: "all 0.3s ease",
              opacity: hoveredIndex === null ? 1 : 0.3,
            }}
          >
            TOTAL
          </text>

          {/* Hovered value in center */}
          {hoveredIndex !== null && (
            <>
              <text
                x="50%"
                y="44%"
                text-anchor="middle"
                fill={colors[hoveredIndex % colors.length]}
                font-size="24"
                font-weight="900"
                class="font-serif"
              >
                {data[hoveredIndex].value}
              </text>
              <text
                x="50%"
                y="60%"
                text-anchor="middle"
                class="fill-muted-foreground"
                font-size="9"
                letter-spacing="0.1em"
              >
                {data[hoveredIndex].label.toUpperCase()}
              </text>
            </>
          )}
        </svg>

        {/* Floating Tooltip */}
        {hoveredIndex !== null && (
          <div
            class="absolute z-50 pointer-events-none px-3 py-2 rounded-lg shadow-xl border border-border/30 backdrop-blur-md"
            style={{
              left: `${tooltipPos.x + 12}px`,
              top: `${tooltipPos.y - 8}px`,
              backgroundColor: "hsl(var(--background) / 0.95)",
              transform: "translate(-50%, -100%)",
            }}
          >
            <div class="flex items-center gap-2">
              <div
                class="w-2.5 h-2.5 rounded-full"
                style={{
                  backgroundColor: colors[hoveredIndex % colors.length],
                }}
              />
              <span class="text-xs font-bold text-foreground">
                {data[hoveredIndex].label}
              </span>
            </div>
            <div class="flex items-baseline gap-2 mt-1">
              <span class="text-lg font-black font-mono text-foreground">
                {data[hoveredIndex].value}
              </span>
              <span class="text-[10px] text-muted-foreground">
                ({Math.round((data[hoveredIndex].value / total) * 100)}%)
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      <div class="flex flex-wrap justify-center gap-x-4 gap-y-2">
        {data.map((item, i) => (
          <div
            key={item.label}
            class="flex items-center gap-2 cursor-pointer transition-all duration-200"
            style={{
              opacity: hoveredIndex === null || hoveredIndex === i ? 1 : 0.5,
            }}
            onMouseEnter={() => setHoveredIndex(i)}
            onMouseLeave={() => setHoveredIndex(null)}
          >
            <div
              class="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: colors[i % colors.length] }}
            />
            <span class="text-[11px] font-medium text-foreground">
              {item.label}
            </span>
            <span class="text-[10px] font-mono text-muted-foreground">
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
