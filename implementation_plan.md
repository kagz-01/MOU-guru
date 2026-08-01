# Dashboard Redesign — The Command Centre

## The Problem with the Current Dashboard

The current dashboard is **a navigation panel masquerading as a command centre**. Every element on it is either:
1. A static number that doesn't tell you *what to do* about it, or
2. A large button grid that already exists in the sidebar navigation

A user who lands on the dashboard learns nothing actionable. They see "5 overdue obligations" but have no idea *which* ones, *who owns them*, or *how urgent they are*. The "Action Hub" is a duplicate of the sidebar menu. The "Risk Alerts" sidebar shows raw AI analysis text with no visual hierarchy.

**The core question a dashboard must answer:** *"What needs my attention right now, and in what order?"*

---

## Psychological Framework — The Three Mental Modes

A person arriving at the dashboard is in one of three mental states:

| Mode | Question they are asking | What we must show |
|---|---|---|
| **Triage** | "Is anything on fire?" | Critical alerts, overdue items — immediately, above the fold |
| **Orientation** | "What's the big picture today?" | Portfolio health, trends, upcoming deadlines |
| **Execution** | "What's my next action?" | Specific tasks, agreements awaiting action, 1-click shortcuts |

**The current dashboard serves none of these states well.** We will redesign it to flow naturally through all three — top to bottom, most urgent to least urgent.

---

## Layout Architecture — Top to Bottom Priority

```
┌─────────────────────────────────────────────────────────┐
│  ZONE 1: Identity Bar (slim, always on top)             │
│  Name greeting · Org type · Wallet tokens · New MOU CTA │
├─────────────────────────────────────────────────────────┤
│  ZONE 2: Triage Strip (the "fire alarm" zone)           │
│  [Overdue] [Expiring in 7 days] [Pending my signature]  │
│  → These are clickable chips that open filtered views   │
├──────────────────────┬──────────────────────────────────┤
│  ZONE 3: Portfolio   │  ZONE 4: Activity Feed           │
│  Health Pulse        │  (real-time sidebar)             │
│  - Donut: status mix │  - Chronological event log       │
│  - Completion rate   │  - Signature received            │
│  - Trend arrows      │  - Obligation completed          │
│  - Expiry timeline   │  - Reminder sent                 │
├──────────────────────┴──────────────────────────────────┤
│  ZONE 5: My Active Work Queue                           │
│  Agreements I own or am party to that need action       │
│  Compact card grid — sortable by urgency / status       │
├─────────────────────────────────────────────────────────┤
│  ZONE 6: Intelligence Glance                            │
│  Mini AI Synthesis summary (1-click to full page)       │
│  + Recent risk alerts                                   │
└─────────────────────────────────────────────────────────┘
```

---

## Zone-by-Zone Design Decisions

### Zone 1 — Identity Bar
**Why**: Personalisation anchors confidence. Knowing the system recognises your context (role, org type) reduces cognitive load.

- Left: Organisation type badge + "Good morning/afternoon, [Name]" greeting
- Centre: Today's date with a smart note ("3 items need your attention today")
- Right: Wallet token balance chip + **"New Agreement"** primary CTA

---

### Zone 2 — Triage Strip *(the most critical new feature)*
**Why**: The `overdue_obligations`, `expiring_soon`, and `pending_signatures` stats currently sit in the grid with no visual urgency or call to action. We make them scannable danger chips.

Each chip is:
- Color-coded by severity (rose = critical, amber = warning, primary = info)
- Shows the count
- Is **clickable** — navigates to a pre-filtered list page

```
🔴 3 Overdue Obligations    🟡 2 Expiring This Week    🔵 1 Awaiting Your Signature
```

If all chips are zero → render a calm green "All clear" state instead.

---

### Zone 3 — Portfolio Health Pulse (12-col left, ~7 cols)
**Why**: The current 6-box stat grid presents numbers but tells no story. We replace it with a visual narrative of your portfolio's health.

**Components:**
1. **Donut ring** — agreement status breakdown (Active / Draft / Pending / Expired) with the total count in the centre
2. **Completion Rate bar** — large, animated, color-coded (green ≥ 70%, amber 40–69%, red < 40%)
3. **Month-over-month trend** — small arrows showing if active MOUs / obligations are growing or shrinking vs last month
4. **Expiry Timeline strip** — a simple 3-month mini-timeline showing when agreements expire, with dots per month

---

### Zone 4 — Live Activity Feed (sidebar, ~5 cols)
**Why**: The current "Recent Risk Alerts" sidebar only shows AI simulation results. Most users never run simulations, so this is almost always empty. We replace it with a **real activity feed** drawing from notifications + audit events.

**Events shown:**
- ✍️ Signature received on [Agreement]
- ✅ Obligation "[Title]" marked completed
- 🔔 Reminder sent to [Party]
- 📋 Agreement [Title] moved to Active
- ⚠️ [Agreement] expires in 7 days

Each event is a compact row with a relative timestamp ("2 hours ago"). The island polls `/api/analytics/activity` every 30 seconds (reusing what `AnalyticsRefreshIsland` already does).

---

### Zone 5 — My Active Work Queue *(most actionable feature)*
**Why**: The hardest problem in any agreement management system is knowing *what you personally need to do next*. This zone is a filtered, user-scoped list of MOUs that have pending action from the logged-in user specifically.

**Logic:**
- Agreements where the user is a signatory AND their signature is pending
- Obligations assigned to the user's party that are due within 14 days
- Agreements the user created that are still in Draft

Displayed as **compact horizontal cards** (not full table rows):
```
[STATUS CHIP] Agreement Title          [PARTY]   [DUE DATE]   [Quick Action Button]
```

Quick action buttons:
- Draft → "Open Editor"
- Pending Signature → "Sign Now"
- Obligation due → "Mark Complete"

---

### Zone 6 — Intelligence Glance
**Why**: The AI Synthesis page is powerful but requires deliberate navigation. Many users never discover it. We surface a mini-summary here.

- Shows: Network Health Score ring + 1–2 top exposure titles
- CTA: "View Full Analysis →" navigates to `/synthesis`
- If no synthesis has run: shows a teaser card "Run AI Analysis" to encourage discovery

---

## Data Strategy

### Current data available (reuse existing)
| Data | Source |
|---|---|
| Stats (active, overdue, pending, expiring_soon) | `getTenantStats()` → `tenant_mou_stats` view |
| All MOUs | `getAccessibleMOUsForTenant()` |
| Activity feed | `/api/analytics/activity` (already exists) |
| Synthesis summary | Cache last report or call `/api/synthesis` |

### New data needed
| Data | New query needed? |
|---|---|
| MOUs awaiting *current user's* signature | Yes — filter `signed_state` by `user_id` |
| Obligations assigned to current user | Yes — filter `obligations` by `responsible_party_id` via party membership |
| Month-over-month trend | Yes — 2 counts (this month vs last month) added to stats query |

---

## New Files

### [MODIFY] `database/models/engine_views.ts`
- Extend `getTenantStats()` to also fetch `mous_this_month`, `mous_last_month`, `obligations_due_14d`

### [MODIFY] `backend/routes/dashboard.tsx`
- Add query for "My Work Queue" (user-scoped signatures + obligations)
- Add query for last synthesis score from `dispute_simulations`
- Pass all new data to the page component

### [NEW] `backend/islands/DashboardWorkQueue.tsx`
- Client-side island for the personal work queue with quick-action buttons
- Handles optimistic updates (e.g., marking obligation complete without full page reload)

### [NEW] `backend/islands/DashboardActivityFeed.tsx`
- Polls `/api/analytics/activity` every 30s
- Renders the live event timeline

### [MODIFY] `backend/routes/dashboard.tsx` (component)
- Full redesign of the JSX structure following the 6-zone layout
- Replace `StatCard` and `ActionCard` grids with new zone components

---

## Verification Plan

### Manual Verification
1. Log in as different org types (university, government, NGO) — verify the greeting changes
2. With overdue obligations in DB → verify Triage Strip shows red chips
3. With zero urgent items → verify "All clear" green state renders
4. Work Queue: verify only agreements *relevant to the logged-in user* appear
5. Activity Feed: trigger an action (e.g., approve an agreement) and verify the feed updates within 30s

> [!IMPORTANT]
> **Open Questions for Your Review:**
> 1. Should the Work Queue show *all* agreements in the tenant (admin view), or only agreements the user is personally involved in? Or should we have a toggle between both?
> 2. Should the Intelligence Glance run a new synthesis on page load, or always show the last cached result (which would be faster but possibly stale)?
> 3. For the Triage Strip — should clicking "3 Overdue Obligations" navigate to `/analytics` pre-filtered, or open a slide-out panel directly on the dashboard without leaving the page?
