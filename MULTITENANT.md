# MOU-Guru: B2B Enterprise Multi-Tenant Architecture

> A deep technical and business explanation of how MOU-Guru isolates, secures,
> and scales across multiple organizations simultaneously.

---

## Table of Contents

1. [The Core Problem We're Solving](#1-the-core-problem-were-solving)
2. [What is Multi-Tenancy?](#2-what-is-multi-tenancy)
3. [The Tenant Hierarchy](#3-the-tenant-hierarchy)
4. [Role-Based Access Control (RBAC)](#4-role-based-access-control-rbac)
5. [The Data Isolation Model](#5-the-data-isolation-model)
6. [The Authentication & JWT Flow](#6-the-authentication--jwt-flow)
7. [External Party Collaboration](#7-external-party-collaboration)
8. [The Database Schema Logic](#8-the-database-schema-logic)
9. [Middleware Enforcement](#9-middleware-enforcement)
10. [Commercial Subscription Tiers](#10-commercial-subscription-tiers)
11. [Security Guarantees](#11-security-guarantees)
12. [Real-Time Collaboration & Chat Metrics](#12-real-time-collaboration--chat-metrics)
13. [Security Hardening Summary](#13-security-hardening-summary-v2026-07-29)
14. [Commits Reference](#14-commits-reference)

---

## 1. The Core Problem We're Solving

Imagine three completely different organizations all using MOU-Guru:

- **University of Nairobi** — managing 200 academic partnership MOUs
- **Kenya Revenue Authority** — managing 50 inter-agency MOUs
- **TechCorp Kenya Ltd** — managing 30 B2B vendor MOUs

Each of these organizations has sensitive legal data. A junior staff member at
TechCorp should **never, under any circumstances**, be able to see the
University's MOU content — even though they share the same database server.

This is the fundamental problem that **Multi-Tenancy** solves.

---

## 2. What is Multi-Tenancy?

Multi-tenancy is a software architecture where a **single deployed instance** of
an application serves **multiple independent organizations**, keeping their data
completely isolated from each other.

Think of it like an apartment building:

```
┌──────────────────────────────────────────────┐
│            MOU-Guru Platform                 │
│  (One codebase, one server, one database)    │
├──────────────┬───────────────┬───────────────┤
│  Apt 1       │  Apt 2        │  Apt 3        │
│  UoN         │  KRA          │  TechCorp     │
│  tenant_id:  │  tenant_id:   │  tenant_id:   │
│  uuid-a...   │  uuid-b...    │  uuid-c...    │
│              │               │               │
│  Their MOUs  │  Their MOUs   │  Their MOUs   │
│  Their users │  Their users  │  Their users  │
│  Their depts │  Their depts  │  Their depts  │
└──────────────┴───────────────┴───────────────┘
```

Each "apartment" is completely isolated. Tenants share the infrastructure costs
but **own their data exclusively**.

---

## 3. The Tenant Hierarchy

The architecture follows a strict parent-child ownership tree:

```
Tenant (Organization)
│
├── Departments
│   ├── Department A (e.g., "Law Faculty")
│   └── Department B (e.g., "Engineering Faculty")
│
├── Users
│   ├── User X  (role: admin, dept: Law Faculty)
│   └── User Y  (role: editor, dept: Engineering Faculty)
│
└── MOUs
    ├── MOU 001  (owned by: Law Faculty)
    │   ├── Obligations
    │   ├── Milestones
    │   ├── Parties
    │   └── Attachments
    └── MOU 002  (owned by: Engineering Faculty)
        └── ...
```

**Every single entity in the system has a `tenant_id`.** This means:

- A user in Law Faculty cannot view Engineering's MOUs
- An Admin can see all MOUs _within their own organization_
- A SuperAdmin (the SaaS operator) can see across all organizations

---

## 4. Role-Based Access Control (RBAC)

Roles are hierarchical. Each role inherits the permissions of the one below it.

### Role Definitions

| Role                 | Scope         | Capabilities                                                     |
| -------------------- | ------------- | ---------------------------------------------------------------- |
| `superadmin`         | All Tenants   | Platform management, billing, emergency access, suspend accounts |
| `admin`              | Own Tenant    | Invite users, manage departments, see all MOUs in their org      |
| `editor`             | Own Tenant    | Create/edit MOUs, trigger AI Synthesis, manage obligations       |
| `signatory`          | Assigned MOUs | Digitally sign specific MOUs they are assigned to                |
| `viewer`             | Own Tenant    | Read-only access to MOUs within their tenant                     |
| `guest_collaborator` | Single MOU    | Access only to the shared MOU portal (external parties)          |

### Granular Permission Scopes

Instead of simple role checks, we enforce security via action-based permissions
(RBAC Scopes):

```typescript
export type PermissionScope =
  | "mou:read"
  | "mou:write"
  | "mou:delete"
  | "users:read"
  | "users:invite"
  | "tenant:manage"
  | "synthesis:run";
```

| Action               | superadmin | admin | editor | signatory | viewer |
| -------------------- | ---------- | ----- | ------ | --------- | ------ |
| View all tenant MOUs | ✅         | ✅    | ✅     | ❌        | ✅     |
| Create MOU           | ✅         | ✅    | ✅     | ❌        | ❌     |
| Edit MOU core terms  | ✅         | ✅    | ✅     | ❌        | ❌     |
| Run AI Synthesis     | ✅         | ✅    | ✅     | ❌        | ❌     |
| Invite Users         | ✅         | ✅    | ❌     | ❌        | ❌     |
| Delete MOU           | ✅         | ✅    | ❌     | ❌        | ❌     |

The `requirePermission(user, 'users:invite')` guard verifies these specific
scopes on every protected API route.

---

## 4.5 Tenant Onboarding & Invitations

A key differentiator between a standard app and a true Multi-Tenant SaaS is how
organizations and users are onboarded:

### 1. Self-Service Tenant Creation

When a new organization signs up (`/signup`), they provide their **Organization
Name**. The API:

1. Generates a new isolated `Tenant` record.
2. Creates the `User` record linked to this `tenant_id`.
3. Assigns the `admin` role to the creator.

### 2. User Invitation Flow

Organization admins do not ask their staff or external counterparties to sign up
blindly. Instead:

1. Admin clicks **Invite Party** on the MOU dashboard.
2. The system generates an `invite_token` bound to that MOU and Role.
3. The invitee clicks the secure link.
4. If unauthenticated, the system securely redirects them to `/signup`,
   preserving the token via a URL `redirect` query parameter.
5. Once the account is created, the newly authenticated user is automatically
   routed back to the MOU and assigned to their isolated Party Role securely.

This ensures that external collaborators are always routed into the exact
isolated context they were invited to, without manual tenant assignment.

---

## 5. The Data Isolation Model

### Layer 1: Application Layer (TypeScript Models)

Every database query function now **requires** a `tenant_id` parameter. It is
structurally impossible to call `getAllMOUs()` without passing a tenant:

```typescript
// ❌ OLD (dangerous): could return any MOU from any org
async function getAllMOUs(): Promise<MOU[]>;

// ✅ NEW (safe): physically scoped to one tenant
async function getAllMOUs(tenantId: string): Promise<MOU[]>;
```

The SQL query generated becomes:

```sql
SELECT * FROM mous WHERE tenant_id = $1 ORDER BY created_at DESC
```

If a developer forgets to pass `tenantId`, TypeScript will refuse to compile.
This is **compile-time data isolation enforcement**.

### Layer 2: Middleware Layer (JWT + State)

When a user logs in, their `tenant_id` is baked into the JWT token:

```json
{
  "sub": "user_uuid_here",
  "email": "user@university.ac.ke",
  "role": "editor",
  "tenant_id": "uuid-of-university",
  "exp": 1752534000
}
```

The Deno Fresh `_middleware.ts` intercepts **every single request** before it
reaches a route. It:

1. Extracts the JWT from the cookie
2. Verifies the signature (HS512)
3. Injects `ctx.state.user.tenant_id` into the request context
4. All downstream routes use this value automatically

### Layer 3: Database Layer (Query-Level Filtering)

Tenant isolation at the database level is enforced through **mandatory
`tenant_id` filtering** on every query. There is no CockroachDB Row-Level
Security (RLS) configured — isolation relies on the application and middleware
layers above.

Every data access function requires a `tenant_id` parameter and includes it in
the `WHERE` clause:

```sql
SELECT * FROM mous WHERE tenant_id = $1 AND id = $2
SELECT * FROM app_users WHERE tenant_id = $1
```

This is the **query-level safety net**. The `requireMOUAccess()` guard
(`utils/mou_guard.ts`) validates that the requested MOU belongs to the user's
tenant before any operation proceeds.

---

## 6. The Authentication & JWT Flow

```
User visits /login
     │
     ▼
POST /api/auth/login
     │
     ▼
Verify password against bcrypt hash in app_users
     │
     ▼
createJWT(user) → encodes { user_id, email, role, tenant_id }
     │
     ▼
Set-Cookie: auth_token=<jwt>; HttpOnly; SameSite=Strict
     │
     ▼
User navigates to /dashboard
     │
     ▼
_middleware.ts intercepts the request
     │
     ├── Parse JWT from cookie header
     ├── Verify signature with JWT_SECRET
     └── Set ctx.state.user = { id, role, tenant_id, ... }
          │
          ▼
     dashboard.tsx handler receives ctx.state.user.tenant_id
          │
          ▼
     getAllMOUs(ctx.state.user.tenant_id) → tenant-scoped SQL
          │
          ▼
     Returns ONLY this user's organization's data
```

The `tenant_id` never comes from the URL or the request body. It **always**
comes from the server-signed JWT. This means a user cannot forge a different
`tenant_id` by manipulating the request.

---

## 7. External Party Collaboration

This is the most innovative design decision in the platform.

### The Privacy vs. Transparency Problem

When the University of Nairobi signs an MOU with Microsoft, both parties need
visibility into shared commitments. However:

- **University** must keep its internal risk scores, AI Synthesis notes, and
  compliance flags **private** from Microsoft.
- **Microsoft** must be able to see milestones, upload deliverables, and mark
  obligations as complete.

### The Solution: The Shared MOU Portal

External parties will get a `guest_collaborator` role that is scoped to a
**single MOU ID**, not an entire tenant:

```
Regular User JWT:
{ tenant_id: "univ-uuid", role: "editor" }
→ Access to all of University's MOUs

External Guest JWT:
{ mou_id: "mou-xyz-uuid", role: "guest_collaborator" }
→ Access ONLY to /mou/mou-xyz-uuid/shared-portal
→ Cannot see any other MOU
→ Cannot see the AI Synthesis tab
→ Cannot see internal risk scores
→ CAN see shared milestones, CAN upload evidence
```

This design gives external parties **maximum transparency** on shared work,
while giving the MOU owner **total control** over what is exposed.

---

## 8. The Database Schema Logic

### The Tenant as the Root Anchor

```sql
CREATE TABLE tenants (
  tenant_id  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       VARCHAR(255) NOT NULL,
  domain     VARCHAR(255) UNIQUE,       -- e.g., "university.ac.ke"
  subscription_tier VARCHAR(50)         -- 'free' | 'pro' | 'enterprise'
);
```

The `domain` field enables future **auto-tenant-detection**: when a user signs
up with `@university.ac.ke`, the system can automatically invite them into the
University's workspace.

### The Cascade Delete Chain

The foreign key constraints are designed so that if a Tenant is deleted,
**everything is cleaned up atomically**:

```
tenants (DELETE)
  └── departments (CASCADE)
  └── app_users (CASCADE)
  └── mous (CASCADE)
       └── obligations (CASCADE)
       └── milestones (CASCADE)
       └── attachments (CASCADE)
       └── reminders (CASCADE)
```

No orphaned data. No GDPR violations. Clean, compliant deletion.

### The Tenant Stats View

A special `tenant_mou_stats` view aggregates data per tenant for the dashboard
without leaking cross-tenant information:

```sql
CREATE VIEW tenant_mou_stats AS
SELECT
  tenant_id,
  COUNT(*) as total_mous,
  COUNT(*) FILTER (WHERE status = 'Active') as active_mous,
  COUNT(*) FILTER (WHERE status = 'Expired') as expired_mous
FROM mous
GROUP BY tenant_id;
```

Each organization only ever calls this with their own `tenant_id`, so they only
ever see their own aggregated statistics.

---

## 9. Middleware Enforcement

The `_middleware.ts` file is the **single choke point** for all authentication
and authorization. Here is its decision tree:

```
Incoming Request
      │
      ├─ Is it a public path? (/login, /signup, /static/*) → ALLOW
      │
      ├─ Is it an auth API? (/api/auth/*) → ALLOW
      │
      ├─ Is it a dev endpoint? (ALLOW_DEV_ENDPOINTS=true) → ALLOW
      │
      └─ Everything else:
            │
            ├─ Read auth_token cookie
            │
            ├─ No token? → REDIRECT to /login (303)
            │
            ├─ Invalid/expired token? → REDIRECT to /login (303)
            │
            ├─ Inject ctx.state.user = { id, role, tenant_id }
            │
            ├─ Is it a write request from a guest? → BLOCK (403)
            │
            ├─ Is it an /admin/* route + role ≠ admin? → BLOCK (403)
            │
            └─ PASS to route handler ✅
```

---

## 10. Commercial Subscription Tiers

The `subscription_tier` field on the Tenant model enables feature-gating for the
commercial SaaS model:

| Feature                      | `free`  | `pro`  | `enterprise` |
| ---------------------------- | ------- | ------ | ------------ |
| Max MOUs                     | 5       | 50     | Unlimited    |
| AI Synthesis calls/month     | 10      | 200    | Unlimited    |
| Users per org                | 3       | 25     | Unlimited    |
| Custom domain mapping        | ❌      | ❌     | ✅           |
| Query-Level Tenant Isolation | ✅      | ✅     | ✅           |
| Audit Log retention          | 30 days | 1 year | 7 years      |
| Dedicated SLA                | ❌      | ❌     | ✅           |
| White-label branding         | ❌      | ❌     | ✅           |
| External guest portal        | ❌      | ✅     | ✅           |

This creates a natural upsell funnel: organizations start for free, hit the
limits, and upgrade to unlock the advanced features they now depend on.

---

## 11. Security Guarantees

The multi-tenant architecture provides these specific, verifiable guarantees:

1. **Compile-Time Isolation:** TypeScript forces `tenant_id` as a required
   argument in every data function. The build fails if it's missing.

2. **Runtime Isolation:** The JWT middleware injects `tenant_id` from a
   server-signed token. Users cannot spoof or modify it.

3. **Query-Level Isolation:** Every database query requires a `tenant_id`
   parameter and filters on it. The `requireMOUAccess()` guard validates
   MOU-to-tenant ownership before any operation.

4. **Cryptographic Integrity:** JWTs are signed with `HS512`. Any tampering with
   the token payload invalidates the signature, causing immediate rejection at
   the middleware layer.

5. **Auditability:** Every user action is recorded in the `audit_logs` table
   with `user_id`, `tenant_id`, `ip_address`, and a structured `diff` of
   changes. Full forensic trail for compliance (GDPR, Data Protection Act).

6. **Zero Cross-Tenant Data Leakage:** Even in the event of a logic bug, the
   mandatory `tenant_id` query filtering and `requireMOUAccess()` guard act as a
   backstop.

## 12. Real-Time Collaboration & Chat Metrics

The MOU chat layer enables parallel multi-party communication with strong tenant
isolation. See [COMMUNICATION.md](./COMMUNICATION.md) for the full architecture.

### Communication Modes

- **Global chat** (no recipients): All parties on the MOU
- **Private messaging** (1:1 or 1:many): Only sender + listed recipients
- **Threaded replies** (`parent_comment_id`)
- **Clause-scoped** (`clause_reference`, `clause_anchor`)

### Engagement Metrics

Per-MOU and per-user metrics are tracked in `mou_comments_metrics` and
`user_comment_metrics` tables:

- Message counts (sent/received)
- Average response time
- Unresolved questions count
- Engagement score
- Per-clause activity breakdown

### Multi-Language Translation

Multi-party MOUs spanning English, Swahili, and other languages get on-demand
translation via **[LibreTranslate](https://libretranslate.com/)** (open-source,
self-hostable). Default behavior:

- `LIBRETRANSLATE_URL` env var set → use self-hosted instance
- Otherwise → use public `https://libretranslate.com/translate`

### Privacy & Security

- **Server-authoritative**: `party_id` never from client — derived from JWT
- **PII sanitization**: emails, phones, IDs masked before persistence
- **Rate limiting**: 10 messages/min per user per MOU
- **Audit logging**: every create/edit/delete logged to `audit_logs`

### Dashboard

The `ChatMetricsDashboard` island renders:

- KPI cards (messages, threads, unresolved, avg depth)
- Per-clause message density bar chart
- User engagement table with response times + scores

---

## 13. Security Hardening Summary (v2026-07-29)

All 40 architecture audit issues resolved (4 critical, 22 high, 14 medium).

### Critical Multi-Tenant Fixes

| Issue                                     | Fix                                                 | File                               |
| ----------------------------------------- | --------------------------------------------------- | ---------------------------------- |
| Cross-tenant data leaks (6 routes)        | Added `requireMOUAccess(mouId, tenantId)` guard     | `utils/mou_guard.ts`, 6 API routes |
| `getAllParties()` no tenant scoping       | Now requires `tenantId`, joins `mou_parties → mous` | `database/models/party.ts`         |
| `getMOUById()` no tenant for internal ops | Added `getMOUByIdInternal()` for trusted ops        | `database/models/mou.ts`           |

### High Multi-Tenant Fixes

| Issue                                   | Fix                                                    | File                                                      |
| --------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------- |
| SSE endpoints no auth/tenant check      | JWT verify + `getMOUById(id, tenantId)`                | `sign_sse.ts`, `experience_sse.ts`                        |
| Search used `DEFAULT_TENANT_ID`         | Now uses session `tenant_id` + JWT auth                | `api/search/index.ts`                                     |
| Synthesis used `DEFAULT_TENANT_ID`      | Now uses session `tenant_id` + JWT auth                | `api/synthesis/index.ts`                                  |
| Team usage used `DEFAULT_TENANT_ID`     | Now uses session `tenant_id` + JWT auth                | `api/team/usage.ts`                                       |
| Settings notifications type-confused    | Now uses `authenticateRequest()` for user_id           | `api/settings/notifications.ts`                           |
| Settings not persisted to DB            | New `tenant_settings` table + rewritten pages          | `tenant_setting.ts`, `compliance.tsx`, `integrations.tsx` |
| No session invalidation on deactivation | Token blacklist in `auth.ts` with TTL                  | `utils/auth.ts`                                           |
| `is_active` user check missing          | Middleware checks `app_users.is_active` with 60s cache | `_middleware.ts`                                          |
| Guest dashboard bypass `?guest=true`    | Removed from middleware                                | `_middleware.ts`                                          |
| `signatory` role had no permissions     | Added `["mou:read"]` permission scope                  | `utils/guards.ts`                                         |
| `guest_collaborator` not in DB schema   | Added to CHECK constraint in `app_users.role`          | `database/schema/schema.sql`                              |

### Middleware Enhancements

The `_middleware.ts` decision tree now includes:

```
Incoming Request
      │
      ├─ Is it a public path? (/login, /signup, /static/*) → ALLOW
      │
      ├─ Is it an auth API? (/api/auth/*) → Rate limit (60/min) → ALLOW
      │
      ├─ Is it a dev endpoint? (ALLOW_DEV_ENDPOINTS=true AND DENO_ENV≠production) → ALLOW
      │
      ├─ Is it /api/*? → Enforce 10MB request size limit
      │
      └─ Everything else:
            │
            ├─ Read auth_token cookie
            │
            ├─ No token? → REDIRECT to /login (303)
            │
            ├─ Invalid/expired token? → REDIRECT to /login (303)
            │
            ├─ Verify JWT signature (HS512)
            │
            ├─ Check token blacklist (deactivated users, logout)
            │
            ├─ Check user.is_active in DB (60s cache)
            │
            ├─ Inject ctx.state.user = { id, role, tenant_id }
            │
            ├─ Is it a write request from a guest? → BLOCK (403)
            │
            ├─ Is it an /admin/* route + role ≠ admin? → BLOCK (403)
            │
            └─ PASS to route handler ✅
```

---

## 14. Commits Reference

| Commit    | Description                                                      |
| --------- | ---------------------------------------------------------------- |
| `4a3c1c1` | Dispute simulation UI                                            |
| `d12a118` | Settings persistence, OTP bypass fix                             |
| `0aba617` | Amendments, team mgmt, KRA stamp                                 |
| `973b681` | Search, templates, reports, blockchain, parsing                  |
| `12df222` | Tenant guards, is_active check, mou_guard utility                |
| `53c0f11` | Token blacklist, auth rate limiting, logout API                  |
| `285fecf` | Formatting pass + hardening                                      |
| `1dc9b4f` | Remove guest bypass, request size limits, remove password bypass |

---

_This document was written as part of the MOU-Guru Final Year Project._
_Architecture designed for a production B2B SaaS deployment on CockroachDB +
Deno Fresh._
