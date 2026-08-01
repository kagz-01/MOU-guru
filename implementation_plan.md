# Analytics Hub Redesign & Uplift

The current Analytics page (`backend/routes/analytics.tsx`) provides an excellent data foundation and live-sync capability, but it suffers from a few architectural and UX bottlenecks. The file is massive (1300+ lines), the custom SVG charts are static (no tooltips/interaction), and it lacks global filtering capabilities.

This plan details how we will give the Analytics Hub a premium, interactive, and modular uplift.

> [!IMPORTANT]
> **User Review Required**
> Please review the proposed changes below. Do you agree with adding a global date/department filter? Are there any specific new metrics you'd like added to this page while we are refactoring it?

## Proposed Changes

We will execute this uplift in three phases: Modularization, Interactivity, and Filtering.

---

### Phase 1: Component Extraction & Modularization
Currently, all chart components are hardcoded into the route file. We will extract them into dedicated islands to improve code readability and allow for client-side interactivity.

#### [NEW] `backend/islands/charts/DonutChartIsland.tsx`
Extract the donut chart and add a floating interactive HTML tooltip on segment hover.

#### [NEW] `backend/islands/charts/HeatmapIsland.tsx`
Extract the heatmap grid and replace the CSS-only hover tooltips with a smooth, cursor-following tooltip that displays exact obligation counts.

#### [NEW] `backend/islands/charts/ProgressRingIsland.tsx`
Extract the compliance progress ring and add micro-animations on load.

#### [NEW] `backend/islands/charts/BarChartIsland.tsx`
Create a new bar chart island to replace the hardcoded "Agreement Growth" and "Obligation Velocity" HTML bars.

---

### Phase 2: Global Filtering
Analytics are currently static to the lifetime of the tenant. We will add a global filter bar to slice data dynamically.

#### [NEW] `backend/islands/AnalyticsFilterIsland.tsx`
A glassmorphic control bar placed just beneath the header that allows users to:
- Select a Date Range (e.g., Last 30 Days, Year to Date, All Time).
- Filter by Department.
- Changing these will update the URL search params (e.g., `?range=30d&dept=legal`), triggering a server-side re-fetch of the data.

#### [MODIFY] `backend/routes/analytics.tsx`
- Update the `GET` handler to read `ctx.url.searchParams`.
- Apply date bounds and department filters to the 13 parallel SQL queries.
- Replace the inline chart rendering with the newly created Island components.

---

### Phase 3: Aesthetic Polish
- Add a "Export Dashboard" button to allow users to capture the analytics view.
- Enhance the KPI cards with hover elevation and subtle gradient shifts.
- Refine the empty states across all charts to look intentional and premium.

## Verification Plan
1. **Automated Verification**: Ensure TypeScript compiles without errors after component extraction.
2. **Manual Verification**: 
   - Verify tooltips trigger correctly on all charts without clipping.
   - Change the global date filter and ensure the SQL queries accurately reflect the new timeframe without breaking the live-sync feature.
