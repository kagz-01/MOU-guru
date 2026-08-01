import { useEffect, useState } from "preact/hooks";

interface Department {
  department_id: string;
  name: string;
}

interface AnalyticsFilterIslandProps {
  departments: Department[];
  currentRange?: string;
  currentDept?: string;
}

const DATE_RANGES = [
  { value: "all", label: "All Time" },
  { value: "30d", label: "Last 30 Days" },
  { value: "90d", label: "Last 90 Days" },
  { value: "6m", label: "Last 6 Months" },
  { value: "1y", label: "Last Year" },
  { value: "ytd", label: "Year to Date" },
];

export default function AnalyticsFilterIsland({
  departments,
  currentRange = "all",
  currentDept = "",
}: AnalyticsFilterIslandProps) {
  const [selectedRange, setSelectedRange] = useState(currentRange);
  const [selectedDept, setSelectedDept] = useState(currentDept);
  const [isApplying, setIsApplying] = useState(false);

  // Apply filters when selection changes
  useEffect(() => {
    applyFilters();
  }, [selectedRange, selectedDept]);

  const applyFilters = () => {
    setIsApplying(true);

    const url = new URL(globalThis.location.href);
    const params = new URLSearchParams(url.search);

    // Update range param
    if (selectedRange && selectedRange !== "all") {
      params.set("range", selectedRange);
    } else {
      params.delete("range");
    }

    // Update department param
    if (selectedDept) {
      params.set("dept", selectedDept);
    } else {
      params.delete("dept");
    }

    // Navigate with new params
    const newUrl = `${url.pathname}?${params.toString()}`;
    globalThis.location.href = newUrl;
  };

  const handleRangeChange = (value: string) => {
    setSelectedRange(value);
  };

  const handleDeptChange = (value: string) => {
    setSelectedDept(value);
  };

  const hasActiveFilters = selectedRange !== "all" || selectedDept !== "";

  return (
    <div class="glass-card rounded-2xl px-5 py-3 shadow-lg border border-border/30 bg-background/50 backdrop-blur-xl">
      <div class="flex flex-wrap items-center gap-4">
        {/* Filter icon */}
        <div class="flex items-center gap-2">
          <svg
            class="w-4 h-4 text-muted-foreground"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
            />
          </svg>
          <span class="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
            Filters
          </span>
        </div>

        {/* Divider */}
        <div class="w-px h-5 bg-border/30" />

        {/* Date Range */}
        <div class="flex items-center gap-2">
          <label class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Period
          </label>
          <select
            value={selectedRange}
            onChange={(e) =>
              handleRangeChange((e.target as HTMLSelectElement).value)}
            class="px-3 py-1.5 text-xs font-medium bg-background/80 border border-border/30 rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all cursor-pointer hover:bg-background"
          >
            {DATE_RANGES.map((range) => (
              <option key={range.value} value={range.value}>
                {range.label}
              </option>
            ))}
          </select>
        </div>

        {/* Divider */}
        <div class="w-px h-5 bg-border/30" />

        {/* Department */}
        <div class="flex items-center gap-2">
          <label class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Department
          </label>
          <select
            value={selectedDept}
            onChange={(e) =>
              handleDeptChange((e.target as HTMLSelectElement).value)}
            class="px-3 py-1.5 text-xs font-medium bg-background/80 border border-border/30 rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all cursor-pointer hover:bg-background"
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept.department_id} value={dept.department_id}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>

        {/* Active filter indicator */}
        {hasActiveFilters && (
          <>
            <div class="w-px h-5 bg-border/30" />
            <button
              type="button"
              onClick={() => {
                setSelectedRange("all");
                setSelectedDept("");
              }}
              class="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-primary hover:text-primary/80 hover:bg-primary/5 rounded-lg transition-all"
            >
              <svg
                class="w-3 h-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
              Clear All
            </button>
          </>
        )}

        {/* Loading indicator */}
        {isApplying && (
          <div class="ml-auto flex items-center gap-2">
            <div class="w-3 h-3 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
            <span class="text-[10px] text-muted-foreground">Applying...</span>
          </div>
        )}
      </div>
    </div>
  );
}
