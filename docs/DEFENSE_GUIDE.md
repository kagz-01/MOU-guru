# MOU-Guru — Complete Project Defense Guide

> A page-by-page, feature-by-feature walkthrough for presenting to a panel of lecturers.
> Every section maps to a real file in the codebase.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Technology Stack](#2-technology-stack)
3. [System Architecture](#3-system-architecture)
4. [Public Pages (Unauthenticated)](#4-public-pages-unauthenticated)
5. [Authentication & Onboarding](#5-authentication--onboarding)
6. [Dashboard](#6-dashboard)
7. [MOU Creation Wizard](#7-mou-creation-wizard)
8. [MOU Detail & Execution](#8-mou-detail--execution)
9. [MOU Editor](#9-mou-editor)
10. [Signing & Finalization](#10-signing--finalization)
11. [Blockchain Anchoring](#11-blockchain-anchoring)
12. [AI Engine (5-Agent System)](#12-ai-engine-5-agent-system)
13. [Template System](#13-template-system)
14. [Parties & Invitations](#14-parties--invitations)
15. [Identity Verification](#15-identity-verification)
16. [E-Stamp Compliance](#16-e-stamp-compliance)
17. [Payment & Billing (M-Pesa)](#17-payment--billing-m-pesa)
18. [Notifications & Delivery](#18-notifications--delivery)
19. [Analytics & Reports](#19-analytics--reports)
20. [Settings & Organization](#20-settings--organization)
21. [Database Design](#21-database-design)
22. [Security & Multi-Tenancy](#22-security--multi-tenancy)
23. [Key Legal Terms](#23-key-legal-terms)
24. [How to Present (Defense Script)](#24-how-to-present-defense-script)
25. [Common Panel Questions & Answers](#25-common-panel-questions--answers)

---

## 1. Project Overview

### What is MOU-Guru?

MOU-Guru is a **multi-tenant SaaS platform** that manages the entire lifecycle of Memoranda of Understanding (MOUs) — from creation through negotiation, signing, and cryptographic finalization.

### Problem It Solves

- MOUs are traditionally managed as **paper documents** — slow, insecure, no audit trail
- No standardization in MOU formats across Kenyan institutions
- No way to verify authenticity of signed agreements
- No real-time collaboration between parties
- No integration with local payment (M-Pesa) or compliance (KRA stamps)

### Solution

A cloud platform that:
1. **Creates** MOUs using AI-assisted templates
2. **Negotiates** terms in real-time between parties
3. **Signs** with per-clause digital signatures
4. **Seals** with post-quantum cryptographic hashes
5. **Anchors** on Polygon blockchain for immutable proof
6. **Complies** with Kenyan law (KRA stamps, data protection)

### Key Metrics

- **81,000+** lines of source code
- **100+** files across frontend, backend, database, AI, blockchain
- **27** routes/pages
- **61** interactive island components
- **26** API endpoint groups
- **15** backend services
- **28+** database models
- **5** AI agents in the orchestration pipeline

---

## 2. Technology Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| **Runtime** | Deno | Secure JavaScript/TypeScript runtime, built-in permissions |
| **Framework** | Fresh 1.7.3 | Full-stack framework with Preact SSR, zero-config |
| **Frontend** | Preact + Tailwind CSS | Lightweight React alternative, utility-first CSS |
| **Backend** | Deno Fresh server routes | No separate server needed — same codebase |
| **Database** | PostgreSQL (Supabase) | Relational DB with JSONB support, row-level security |
| **AI** | Google Gemini 1.5 Pro | Primary LLM for analysis, drafting, suggestions |
| **AI Fallback** | Ollama (llama3) | Local LLM fallback when Gemini is unavailable |
| **Embeddings** | Gemini text-embedding-004 | Vector embeddings for semantic search |
| **Blockchain** | Polygon Amoy Testnet | Low-cost L2 for hash anchoring |
| **Payments** | M-Pesa Daraja API | Kenya's mobile money — STK Push integration |
| **SMS** | Africa's Talking | SMS delivery for invites and notifications |
| **Email** | Resend | Transactional email delivery |
| **WhatsApp** | WhatsApp Business API | Partner invitations via WhatsApp |
| **Auth** | JWT (custom) + OAuth | Cookie-based JWT + Google/Microsoft/Apple OAuth |
| **PDF** | jsPDF (client-side) | Client-side PDF generation with signatures |

### Why Deno Fresh?

- **Server-side rendering (SSR)** — pages load fast, SEO-friendly
- **Islands architecture** — only interactive parts ship JavaScript to browser
- **TypeScript native** — no build step, full type safety
- **Built-in security** — permissions system, no node_modules vulnerabilities

---

## 3. System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    BROWSER (Preact)                      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐   │
│  │MouWizard │ │MOUEditor │ │MOUExec   │ │Templates │   │
│  │(Island)  │ │(Island)  │ │(Island)  │ │(Island)  │   │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘   │
│       │             │            │             │          │
│       └─────────────┴────────────┴─────────────┘          │
│                          │ fetch()                        │
├──────────────────────────┼──────────────────────────────┤
│                    DENO FRESH SERVER                      │
│  ┌───────────────────────┼──────────────────────────┐   │
│  │              API ROUTES (26 groups)                │   │
│  │  /api/mou/create  /api/mou/[id]/sign              │   │
│  │  /api/mou/[id]/finalize  /api/templates/*         │   │
│  │  /api/mou/analyze  /api/mou/simulate              │   │
│  └───────────────────────┬──────────────────────────┘   │
│                          │                               │
│  ┌───────────────────────┼──────────────────────────┐   │
│  │              SERVICES LAYER                       │   │
│  │  hybrid-ai.ts    identity.ts    blockchain.ts     │   │
│  │  delivery.ts     stamp.ts       daraja.ts         │   │
│  │  notifications.ts  templateGenerator.ts           │   │
│  └───────────────────────┬──────────────────────────┘   │
│                          │                               │
│  ┌───────────────────────┼──────────────────────────┐   │
│  │              AI ENGINE (5 Agents)                  │   │
│  │  RiskAssessor → Drafter → ObligationMiner         │   │
│  │  → StrategicAdvisor → CredibilityAssessor          │   │
│  └───────────────────────┬──────────────────────────┘   │
│                          │                               │
│  ┌───────────────────────┼──────────────────────────┐   │
│  │           DATABASE MODELS (28+)                    │   │
│  │  mou.ts  party.ts  template.ts  obligation.ts     │   │
│  │  wallet.ts  stamp.ts  comment.ts  user.ts         │   │
│  └───────────────────────┬──────────────────────────┘   │
├──────────────────────────┼──────────────────────────────┤
│                    POSTGRESQL (Supabase)                  │
│  mous | parties | mou_parties | templates | obligations  │
│  wallets | stamps | comments | audit_logs | users        │
├─────────────────────────────────────────────────────────┤
│                 EXTERNAL SERVICES                        │
│  Gemini AI │ Polygon │ M-Pesa │ Africa's Talking │ Resend│
└─────────────────────────────────────────────────────────┘
```

### Key Architectural Decisions

1. **Monorepo** — All code in one repository (easier deployment, type safety across layers)
2. **Islands Architecture** — Server renders HTML, only interactive widgets ship JS (fast initial load)
3. **Service Layer** — External integrations abstracted behind adapters (mock + live)
4. **Circuit Breakers** — Protect against cascading failures when external services are down
5. **Mock Adapters** — Every external service has a mock version for testing/development

---

## 4. Public Pages (Unauthenticated)

### Landing Page (`backend/routes/index.tsx` — 722 lines)

**What it shows:**
- Hero section with project tagline
- Feature overview (AI, blockchain, M-Pesa integration)
- Call-to-action buttons (Get Started, View Demo)

**How it works:**
- Server-rendered HTML for fast loading and SEO
- Tailwind CSS for responsive design
- No JavaScript shipped until user interacts

### About Page (`backend/routes/about.tsx` — 425 lines)

- Team information
- Project mission and vision
- Technology highlights

### Solutions Page (`backend/routes/solutions.tsx` — 246 lines)

- Use cases: Universities, Government, Startups, NGOs
- Feature comparison table

### Contact Page (`backend/routes/contact.tsx` — 362 lines)

- Contact form
- Integration with email delivery

### Terms of Service (`backend/routes/terms.tsx` — 284 lines)

- Legal terms for using the platform
- Data handling policies

**Panel talking point:** "The public pages are server-rendered for SEO and performance. We use Fresh's islands architecture so only interactive components ship JavaScript to the browser."

---

## 5. Authentication & Onboarding

### Login Page (`backend/routes/login.tsx` — 256 lines)

**Features:**
- Email + password login
- OAuth buttons (Google, Microsoft, Apple)
- Remember me checkbox
- Forgot password link
- Locale-aware (English, Spanish, French, Swahili)

**How it works:**
1. User enters credentials
2. Backend verifies against `app_users` table (bcrypt hash)
3. JWT token created and set as `auth_token` cookie
4. Redirect to dashboard

### Signup Page (`backend/routes/signup.tsx` — 374 lines)

**Steps:**
1. Enter email, password, full name
2. Select or create organization (tenant)
3. Choose subscription tier
4. Email verification sent via Resend
5. Account created with `member` role

### OAuth (`backend/services/oauth.ts` — 356 lines)

**Supported providers:**
- Google OAuth 2.0
- Microsoft OAuth 2.0
- Apple Sign-In

**Flow:**
1. User clicks "Sign in with Google"
2. Redirect to Google authorization URL
3. Google returns authorization code
4. Backend exchanges code for access token
5. Fetch user profile (email, name)
6. Create or link account in database
7. Set JWT cookie and redirect

### Forgot/Reset Password (`backend/routes/forgot.tsx`, `backend/routes/reset.tsx`)

- Password reset token generated (expires in 1 hour)
- Reset link sent via email
- Token verified, password updated

### Profile Completion (`backend/routes/complete-profile.tsx` — 198 lines)

- After OAuth, user may need to complete profile
- Set organization, role, preferences

**Panel talking point:** "We implement the adapter pattern for OAuth — each provider has a standardized interface, making it trivial to add new providers. The JWT is stored as an httpOnly cookie for XSS protection."

---

## 6. Dashboard

### Main Dashboard (`backend/routes/dashboard.tsx` — 731 lines)

**Widgets shown:**
- Total MOUs count
- Active agreements
- Pending signatures
- Upcoming expirations
- Recent activity feed
- Quick actions (Create MOU, View Templates)

**Data flow:**
1. Server queries database for user's tenant MOUs
2. Aggregates statistics (active, pending, expired)
3. Renders dashboard with Preact islands for interactivity
4. Islands fetch real-time updates via SSE

### Analytics Dashboard (`backend/routes/analytics.tsx` — 1077 lines)

**Charts and metrics:**
- MOU creation trends (bar chart)
- Status distribution (donut chart)
- Party involvement heatmap
- Risk score distribution
- AI analysis statistics
- Blockchain anchoring status

**Components:**
- `BarChartIsland.tsx` — Creation trends
- `DonutChartIsland.tsx` — Status breakdown
- `HeatmapIsland.tsx` — Party involvement
- `ProgressRingIsland.tsx` — Completion rates

**Panel talking point:** "The dashboard uses client-side islands for real-time updates while the initial data is server-rendered. Charts are built with custom Preact components — no heavy charting library needed."

---

## 7. MOU Creation Wizard

### Entry Points

1. **New MOU button** → `/mou/new` → `MouFlow.tsx`
2. **Public wizard** → `/mou/init` → `PublicMouWizard` (unauthenticated)
3. **Template selection** → picks template → pre-fills wizard

### Template Gallery (`backend/islands/TemplateGallery.tsx` — 969 lines)

**Features:**
- Browse built-in templates by category (NDA, Partnership, Service, JV, Supply)
- Upload existing MOU (PDF/DOCX/TXT) → AI parses it into a template
- AI template generation from natural language prompt
- Save custom templates to workspace
- Preview template content before using

**Categories available:**
- Agribusiness (6 templates)
- Chamas & Community (3 templates)
- Education (4 templates)
- Technology (5 templates)
- Government (4 templates)
- Healthcare (3 templates)
- Real Estate (3 templates)
- Finance (4 templates)
- And more...

### MouWizard (`backend/islands/MouWizard.tsx` — 1416 lines)

**Multi-step wizard with dynamic steps based on agreement type:**

#### Step 1: Agreement Type
- NDA, Partnership, Service Agreement, Joint Venture, Supply Agreement, Other
- Each type loads different field configurations

#### Step 2: Core Details
| Field | Validation |
|-------|-----------|
| Reference No | Required, unique per tenant |
| Title | Required, max 500 chars |
| Start Date | Required, must be future |
| End Date | Required, must be after start |
| Business Objective | Required |
| Party Names | At least 2 required |
| Governing Law | Required (default: Laws of Kenya) |

#### Step 3+: Dynamic Fields (based on agreement type)

**For NDA:**
- Confidentiality Duration
- Non-Compete Clause (toggle)
- Non-Solicitation Clause (toggle)
- IP Terms
- Termination Clause

**For Partnership:**
- Equity Split
- Capital Contributions
- Governance Structure
- Profit Sharing
- Decision Making Rules

**For Service Agreement:**
- SLA Metrics
- Payment Terms
- IP Terms
- Renewal Terms

#### Each field has:
- **Binding toggle** — marks the clause as requiring signatures
- **AI suggestion button** — generates suggested content via Gemini
- **Help text** — explains the legal significance

#### AI Features in Wizard:
1. **Field Suggestions** (`/api/mou/suggest`) — AI suggests values for each field
2. **Real-time Analysis** (`/api/mou/analyze`) — AI scores risk as you type
3. **Context Awareness** (`/api/mou/context`) — Uses previous MOUs for suggestions

#### Submission Flow:
1. Validate all required fields
2. POST to `/api/mou/create`
3. Backend creates MOU record + auto-links parties
4. AI runs hybrid analysis (risk scoring, obligation extraction)
5. Redirect to MOU detail page

**Panel talking point:** "The wizard uses a dynamic step system — the agreement type determines which fields appear. Each field has a binding toggle that controls whether it requires digital signatures during finalization."

---

## 8. MOU Detail & Execution

### MOU Detail Page (`backend/routes/mou/[id].tsx` — 969 lines)

**What it shows:**
- MOU metadata (title, parties, dates, status)
- Content HTML (rendered agreement text)
- Signature status per party
- Binding clauses highlighted
- Action buttons based on status and role

**Status-based UI:**
| Status | What user sees |
|--------|---------------|
| Draft | "Edit MOU" button, "Send for Approval" |
| Pending Approval | "Review" button, approval status per party |
| Active | "Download PDF", "View Signatures", blockchain proof |
| Expired | "Renew" button, read-only view |
| Terminated | Termination notice, read-only view |

### MOU Execution (`backend/islands/MOUEditor.tsx` — 636 lines, `MOUExecution.tsx` — 2849 lines)

**The execution page has 4 main sections:**

#### 1. Document Viewer
- Rendered HTML content of the MOU
- Highlighted binding clauses (from `binding_metadata`)
- Clause flags (AI or user-generated concerns)

#### 2. Party Status Panel
- Each party shown with:
  - Verification status (verified/unverified)
  - Approval status (pending/approved/rejected)
  - Signature status per binding clause
  - Completion percentage

#### 3. Signing Console
- Per-clause signing interface
- Each party signs specific clauses
- Real-time SSE updates when others sign
- Signature metadata captured (timestamp, IP, device)

#### 4. Finalization Panel
- Readiness check (all binding clauses signed?)
- Payment gate (if pay-per-document)
- Stamp gate (if e-stamp required)
- Verification gate (all parties verified?)
- "Cryptographic Finalization" button

**Panel talking point:** "The execution page is the heart of the system. It combines document viewing, real-time collaboration, and the finalization pipeline into a single interface. Real-time updates use Server-Sent Events."

---

## 9. MOU Editor

### Rich Text Editor (`backend/islands/MOUEditor.tsx` — 636 lines)

**Features:**
- **Formatting toolbar**: Bold, italic, underline, headings (H1-H3), lists
- **Auto-save**: Debounced 3 seconds after last edit
- **Manual save**: With version label (e.g., "Draft v2.1")
- **AI generation**: "M-Guru AI" button generates content from prompt
- **Clause flagging**: Right-click any clause to flag for review
- **Version history**: Sidebar showing all saved versions
- **Export**: Download as HTML file
- **Lock detection**: Read-only when status is not Draft/Pending Approval

**Content API (`backend/routes/api/mou/[id]/content.ts` — 126 lines):**

```
GET  /api/mou/:id/content  → Returns content_html + flags + versions
POST /api/mou/:id/content  → Saves content_html + creates version snapshot
```

**Version snapshots stored in `mou_versions` table:**
- `version_id` (UUID)
- `mou_id` (FK)
- `content_html` (full HTML snapshot)
- `version_label` (e.g., "Manual save 3:45 PM")
- `saved_by` (FK to user)
- `created_at` (timestamp)

**Panel talking point:** "The editor supports real-time collaboration with auto-save. Every save creates a version snapshot, enabling rollback. The AI integration allows generating MOU content directly from natural language prompts."

---

## 10. Signing & Finalization

### Signing System (`backend/routes/api/mou/[id]/sign.ts` — 271 lines)

**How signing works:**

1. **Party selects a binding clause** to sign
2. **System validates:**
   - User is authenticated
   - User belongs to a party assigned to this MOU
   - Party is verified (if verification required)
   - Smart variables are provided (if required)
3. **Signature recorded:**
   - `party_id`, `signer_name`, `clause`, `signed_at`
   - `signature_data` (base64 signature image)
   - `signature_metadata` (IP, device, timestamp)
4. **Real-time broadcast** via SSE to all connected clients
5. **Signed state updated** in `mous.signed_state` JSONB column

**Allowed clause fields for signing:**
```typescript
const allowedClauseFields = [
  "description",
  "governing_law",
  "ip_terms",
  "renewal_terms",
  "termination_clause",
];
```

### Finalization (`backend/routes/api/mou/[id]/finalize.ts` — 432 lines)

**The finalization pipeline has 8 gates:**

```
┌─────────────────────────────────────────┐
│         FINALIZATION PIPELINE            │
├─────────────────────────────────────────┤
│ 1. Authentication    ✓ JWT verified     │
│ 2. Idempotency       ✓ Already sealed?  │
│ 3. Authorization     ✓ Admin or party?  │
│ 4. Payment Gate      ✓ M-Pesa paid?     │
│ 5. Stamp Gate        ✓ KRA stamp?       │
│ 6. Verification Gate ✓ All parties ID'd │
│ 7. Approval Gate     ✓ All approved?    │
│ 8. Signature Gate    ✓ All signed?      │
├─────────────────────────────────────────┤
│ → Generate SHA-256 audit hash           │
│ → Submit to Polygon blockchain          │
│ → Set is_finalized = true               │
│ → Set status = "Active"                 │
│ → Return blockchain TX hash             │
└─────────────────────────────────────────┘
```

**What happens during finalization:**

1. **Merge signatures** — Combine incoming signatures with existing signed_state
2. **Generate audit hash** — `createImmutableAuditHash("mous", ...)` creates SHA-256 of the complete MOU state
3. **Blockchain submission** — Hash submitted to Polygon Amoy testnet via `MouRegistry` smart contract
4. **Database update** — `finalizeMOU()` sets:
   - `is_finalized = true`
   - `finalized_at = CURRENT_TIMESTAMP`
   - `pqc_hash = <sha256 hash>`
   - `version_no = version_no + 1`
5. **Status update** — `updateMOU()` sets `status = "Active"`
6. **Response** — Returns `pqc_hash`, `blockchain_tx_hash`, `signed_state`, `audit_entry`

**Panel talking point:** "Finalization is a multi-gate pipeline. No agreement can be sealed unless all conditions are met — payment, stamps, identity verification, approvals, and signatures. The blockchain anchor provides immutable proof that the agreement existed in this exact form at this exact time."

---

## 11. Blockchain Anchoring

### Smart Contract (`backend/services/blockchain.ts` — 139 lines)

**Network:** Polygon Amoy Testnet (Ethereum L2)

**Contract:** `MouRegistry`
- Function: `anchorMOU(mouId, sha256Hash)` — stores hash on-chain
- Function: `mouHashes(mouId)` — retrieves stored hash for verification

**Flow:**
```
1. MOU is finalized
2. Create canonical JSON of MOU state
3. Compute SHA-256 hash of JSON
4. Submit hash to Polygon via MouRegistry contract
5. Receive transaction hash (0x...)
6. Store tx hash in mous.blockchain_tx_hash
7. Return proof of existence
```

**Simulation mode:**
- When no blockchain wallet is configured, returns a mock transaction hash
- Allows development/testing without real blockchain interaction

**Verification:**
```
GET /api/mou/:id/verify → Calls contract.mouHashes(mouId)
                         → Compares with stored pqc_hash
                         → Returns match/mismatch
```

**Panel talking point:** "We use blockchain not for storing the actual MOU, but for anchoring a cryptographic hash. This proves the agreement existed in this exact form at a specific time, without exposing the content on-chain. This is called 'Proof of Existence'."

---

## 12. AI Engine (5-Agent System)

### Orchestrator (`backend/engine/orchestrator.ts`)

**Runs 5 agents sequentially:**

```
┌─────────────────────────────────────────────────┐
│              AI ORCHESTRATION PIPELINE            │
├─────────────────────────────────────────────────┤
│                                                  │
│  1. RiskAssessor                                 │
│     → Analyzes MOU for legal risks               │
│     → Scores risk level (low/medium/high)        │
│     → Flags problematic clauses                  │
│                                                  │
│  2. Drafter                                      │
│     → Generates suggested clause language        │
│     → Fills missing fields                       │
│     → Splits based on agreement type             │
│                                                  │
│  3. ObligationMiner                              │
│     → Extracts obligations from text             │
│     → Assigns to responsible party               │
│     → Sets deadlines and priorities              │
│                                                  │
│  4. StrategicAdvisor                             │
│     → Provides negotiation recommendations       │
│     → Suggests counter-offers                    │
│     → Identifies leverage points                 │
│                                                  │
│  5. CredibilityAssessor                          │
│     → Scores party credibility                   │
│     → Checks public records                      │
│     → Flags trust concerns                       │
│                                                  │
└─────────────────────────────────────────────────┘
```

### LLM Provider (`backend/engine/llm.ts` — 322 lines)

**Dual-provider with fallback:**
```
Primary:   Google Gemini 1.5 Pro (GEMINI_API_KEY)
Fallback:  Ollama llama3 (OLLAMA_URL)
```

**Circuit breaker pattern:**
- If Gemini fails 3 times → switch to Ollama
- If Ollama fails → return cached/default response
- Reset after 60 seconds of successful calls

### Hybrid AI (`backend/services/hybrid-ai.ts` — 540 lines)

**Cross-protocol thematic synthesis:**
- Combines analysis from multiple MOUs
- Identifies patterns across agreements
- Generates synthesis reports

### AI Features Throughout the App

| Feature | Where | What AI Does |
|---------|-------|-------------|
| Field suggestions | MouWizard | Suggests values for each field |
| Real-time analysis | MouWizard | Scores risk as user types |
| Content generation | MOUEditor | Generates MOU text from prompt |
| Template generation | TemplateGallery | Creates templates from description |
| Obligation extraction | API | Pulls obligations from text |
| Risk scoring | Dashboard | Aggregates risk across MOUs |
| Negotiation advice | NegotiationCanvas | Suggests counter-offers |
| Dispute simulation | DisputeSimulator | Predicts dispute outcomes |

**Panel talking point:** "Our AI system uses a multi-agent architecture. Five specialized agents work in sequence — each focusing on a different aspect (risk, drafting, obligations, strategy, credibility). We use Gemini as the primary LLM with Ollama as a local fallback, ensuring the system works even without internet."

---

## 13. Template System

### Template Categories (`backend/utils/templates.ts` — 4,364 lines)

**The largest file in the project** — contains 40+ pre-built template definitions.

**Each template includes:**
```typescript
{
  id: string;           // "agri-offtake"
  title: string;        // "Produce Offtake Agreement"
  description: string;  // "For agricultural produce supply..."
  icon: string;         // "leaf"
  data: {
    agreement_type: string;
    business_objective: string;
    party_names: string[];
    governing_law: string;
    content_html: string;     // Full HTML content
    binding_metadata: {};     // Which clauses are binding
    // ... agreement-type-specific fields
  }
}
```

### Template Gallery (`TemplateGallery.tsx` — 969 lines)

**Features:**
1. **Built-in templates** — 40+ templates across 12 categories
2. **Remote templates** — From workspace and public template库
3. **Upload parsing** — Upload PDF/DOCX → AI extracts structured data
4. **AI generation** — Describe what you need → AI creates template
5. **Template saving** — Save custom templates to workspace

### Template Upload Pipeline (`api/templates/parse.ts` — 578 lines)

```
1. Accept file upload (PDF, DOCX, DOC, TXT) up to 10MB
2. Parse text from file
   - PDF: pdfjs-dist
   - DOCX: mammoth
   - DOC: word-extractor
   - TXT: direct read
3. Heuristic extraction
   - Guess title from first heading
   - Extract party names from "PARTIES" section
   - Detect agreement type from keywords
   - Find dates and durations
4. Optional AI normalization
   - Send extracted text to Gemini
   - Get structured JSON back
5. Save to database
   - Create template record
   - Store parsed content
   - Track upload audit
6. Return structured MouFormData
```

### Template Generator (`services/templateGenerator.ts` — 206 lines)

**Three providers:**
1. **OpenAI** (`TEMPLATE_PROVIDER=openai`) — GPT-4o-mini
2. **Ollama/Gemini** (`TEMPLATE_PROVIDER=ollama`) — Uses `askGeminiJSON()`
3. **Mock** (default) — Generates basic template without API calls

**Panel talking point:** "The template system is the foundation of the platform. Users can start from pre-built templates, upload existing MOUs for parsing, or generate new ones with AI. Each template carries metadata about which clauses are binding, which controls the signing workflow."

---

## 14. Parties & Invitations

### Party Model (`database/models/party.ts` — 133 lines)

```sql
CREATE TABLE parties (
  party_id UUID PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  address TEXT,
  type VARCHAR(50),        -- "institution", "company", "individual"
  tenant_id UUID           -- NULL for global parties
);
```

### MOU-Party Junction (`database/models/mou_parties.ts` — 144 lines)

```sql
CREATE TABLE mou_parties (
  mou_id UUID REFERENCES mous(mou_id),
  party_id UUID REFERENCES parties(party_id),
  role VARCHAR(50),                    -- "Party A", "Party B"
  approval_role VARCHAR(50),           -- "Participant", "Approver", "Reviewer"
  approval_status VARCHAR(50),         -- "Pending", "Approved", "Rejected"
  signed_at TIMESTAMP,
  verification_status VARCHAR(50),     -- "unverified", "verified"
  PRIMARY KEY (mou_id, party_id)
);
```

### Invitation System (`api/mou/[id]/invite.ts` — 327 lines)

**Channels:**
| Channel | How it works |
|---------|-------------|
| WhatsApp | WhatsApp Business API template message |
| SMS | Africa's Talking SMS with invite link |
| Email | Resend HTML email with styled invite |
| In-app | Creates notification record |
| Copy link | Returns invite URL for manual sharing |

**Invite link format:**
```
https://mou-guru.com/mou/{mouId}?invite_token={token}
```

**Acceptance flow:**
1. Counterparty clicks link
2. System creates contact record
3. Calls `addPartyToMOU()` to bind user to party
4. Marks invite as accepted
5. Redirects to MOU detail page

### Party Approval (`api/mou/[id]/approve-party.ts` — 85 lines)

**Approval roles:**
- **Participant** — Signs clauses, no approval authority
- **Approver** — Must approve before finalization
- **Reviewer** — Must review before finalization

**Panel talking point:** "Parties are linked to MOUs through a junction table that tracks their role, approval status, and signature state. The invitation system supports 5 channels including WhatsApp and SMS, which are the primary communication methods in Kenya."

---

## 15. Identity Verification

### Verification Service (`backend/services/identity.ts` — 619 lines)

**Adapter pattern:**
```typescript
interface IdentityAdapter {
  sendOTP(phone: string): Promise<string>;
  verifyOTP(phone: string, code: string): Promise<boolean>;
  verifyDocument(doc: DocumentData): Promise<VerificationResult>;
}
```

**Providers:**
| Provider | Purpose |
|----------|---------|
| SmsOTPAdapter | SMS-based OTP verification |
| WhatsAppOTPAdapter | WhatsApp OTP verification |
| MockOTPAdapter | Testing/development |
| MockIPRSAdapter | Kenya IPRS (Integrated Population Registration System) |
| MockMaishaAdapter | Maisha Namba verification |
| KRAPINAdapter | KRA PIN verification |
| SmileIDAdapter | Smile ID biometric verification |

**Verification page (`backend/routes/verify.tsx` — 332 lines):**
- Step 1: Enter phone number
- Step 2: Receive OTP via SMS/WhatsApp
- Step 3: Enter OTP code
- Step 4: System verifies against provider
- Step 5: Status updated to "verified"

**Panel talking point:** "Identity verification uses the adapter pattern — we can swap between providers (SMS OTP, KRA PIN, Smile ID biometric) without changing the core logic. This is critical for Kenyan compliance where different institutions require different verification methods."

---

## 16. E-Stamp Compliance

### Stamp Service (`backend/services/stamp.ts` — 276 lines)

**Kenya Stamp Duty Act requirement:**
- Agreements may need stamp duty to be legally enforceable
- E-stamps purchased via KRA eStamp portal

**Providers:**
| Provider | Purpose |
|----------|---------|
| MockKRAStampProvider | Testing/development |
| KLARALiveStampProvider | Real KRA e-stamp integration |

**Stamp flow:**
```
1. MOU is created
2. System checks if stamp is required (based on value/type)
3. If required → stamp_status = "required"
4. User purchases e-stamp via KRA portal
5. User enters stamp reference number
6. System verifies stamp via KRA API
7. Stamp status updated to "stamped"
8. Finalization can proceed
```

**Stamp record (`database/models/stamp.ts` — 218 lines):**
- `stamp_id` (UUID)
- `mou_id` (FK)
- `stamp_status` ("required", "stamped", "exempt")
- `stamp_reference` (KRA reference number)
- `stamp_amount` (KES amount)
- `verified_at` (timestamp)

**Panel talking point:** "Kenya requires stamp duty on certain agreements. Our system integrates with KRA's e-stamp system to verify that the correct duty has been paid before allowing finalization. This ensures legal compliance."

---

## 17. Payment & Billing (M-Pesa)

### M-Pesa Integration (`backend/services/daraja.ts`)

**Safaricom Daraja API — STK Push:**
```
1. User clicks "Pay for MOU"
2. System initiates STK Push to user's phone
3. User enters M-Pesa PIN on phone
4. Daraja API sends callback to our webhook
5. System verifies payment
6. Wallet credited, MOU unlocked
```

**Mock adapter for testing:**
```typescript
class MockDarajaAdapter implements DarajaAdapter {
  async initiateSTKPush(phone, amount, accountRef) {
    // Simulates successful payment
    return { transactionId: "mock-tx-001", status: "success" };
  }
}
```

### Billing Manager (`backend/islands/BillingManager.tsx` — 1182 lines)

**Features:**
- Wallet balance display
- Top-up via M-Pesa STK Push
- Transaction history
- Pay-per-document pricing
- Invoice generation

### Wallet Model (`database/models/mpesa_payment.ts` — 240 lines)

```sql
CREATE TABLE wallet_transactions (
  transaction_id UUID PRIMARY KEY,
  wallet_id UUID REFERENCES wallets(wallet_id),
  amount DECIMAL(10,2),
  currency VARCHAR(3) DEFAULT 'KES',
  type VARCHAR(50),          -- "topup", "payment", "refund"
  status VARCHAR(50),        -- "pending", "completed", "failed"
  mpesa_receipt VARCHAR(100),
  created_at TIMESTAMP
);
```

**Panel talking point:** "M-Pesa is Kenya's dominant mobile money platform with 51M+ users. Our integration uses STK Push — the user receives a prompt on their phone to enter their PIN. This is the most user-friendly payment method in Kenya."

---

## 18. Notifications & Delivery

### Notification Service (`backend/services/notifications.ts` — 315 lines)

**Multi-channel dispatcher:**
```
┌─────────────────────────────────────────┐
│         NOTIFICATION DISPATCHER          │
├─────────────────────────────────────────┤
│                                          │
│  Email ──→ Resend API                    │
│                                          │
│  SMS ──→ Africa's Talking                │
│                                          │
│  WhatsApp ──→ WhatsApp Business API      │
│                                          │
│  In-app ──→ PostgreSQL + SSE            │
│                                          │
└─────────────────────────────────────────┘
```

**Notification types:**
| Type | Trigger |
|------|---------|
| `invite_sent` | Party invited to MOU |
| `invite_accepted` | Party accepted invitation |
| `signature_required` | Binding clause needs signature |
| `signature_completed` | All signatures collected |
| `approval_required` | Approver needs to review |
| `finalized` | MOU sealed and active |
| `expiry_warning` | MOU expiring in 30 days |
| `payment_required` | Payment needed to proceed |

### Real-Time Updates (`backend/services/sse_bus.ts`)

**Server-Sent Events for live updates:**
```typescript
// Server sends event
broadcastMouEvent(mouId, {
  type: "signature_added",
  party: "Kenyatta University",
  clause: "ip_terms",
  timestamp: "2026-08-26T10:30:00Z"
});

// Client receives event
const source = new EventSource(`/api/mou/${mouId}/events`);
source.onmessage = (event) => {
  const data = JSON.parse(event.data);
  updateSignatureStatus(data);
};
```

**Panel talking point:** "We support 4 notification channels. In Kenya, WhatsApp and SMS are more reliable than email for reaching institutional partners. Real-time updates use Server-Sent Events — a lightweight alternative to WebSockets that works through most firewalls."

---

## 19. Analytics & Reports

### Analytics Dashboard (`backend/routes/analytics.tsx` — 1077 lines)

**Metrics tracked:**
- Total MOUs created
- MOUs by status (Draft, Active, Expired, Terminated)
- Average finalization time
- Risk score distribution
- AI analysis statistics
- Blockchain anchoring rate
- Party involvement patterns
- Revenue (payments collected)

### Report Generator (`backend/islands/ReportGeneratorIsland.tsx` — 683 lines)

**Report formats:**
- JSON (structured data)
- CSV (spreadsheet export)
- Markdown (human-readable)
- HTML (formatted report)
- PDF (print-ready)

**Report types:**
- MOU summary report
- Obligation compliance report
- Risk assessment report
- Financial summary
- Audit trail report

### AI Telemetry (`backend/services/ai_telemetry.ts`)

**Tracks:**
- AI model used (Gemini, Ollama)
- Prompt tokens consumed
- Response tokens generated
- Latency per request
- Success/failure rate
- Cost estimation

**Panel talking point:** "The analytics dashboard provides real-time insights into MOU lifecycle metrics. Reports can be generated in multiple formats. AI telemetry tracks model usage and costs — important for budget management in production."

---

## 20. Settings & Organization

### Organization Manager (`backend/islands/OrganizationManager.tsx` — 589 lines)

**Features:**
- Tenant profile management
- Department creation and management
- Team member invitations
- Role assignment (owner, admin, editor, member)
- Subscription tier management

### Team Manager (`backend/islands/TeamManager.tsx` — 217 lines)

**Roles:**
| Role | Permissions |
|------|------------|
| Owner | Full access, billing, delete tenant |
| Admin | Manage members, settings, all MOUs |
| Editor | Create, edit, sign MOUs |
| Member | View assigned MOUs only |

### Compliance Settings (`backend/routes/settings/compliance.tsx` — 477 lines)

**Configurable compliance:**
- Identity verification requirements
- E-stamp requirements
- Approval workflow settings
- Data retention policies
- Audit log settings

### User Settings (`backend/routes/settings/user.tsx` — 199 lines)

- Profile update
- Password change
- Notification preferences
- Language preference (en, es, fr, sw)
- Theme (light/dark)

### Integration Settings (`backend/routes/settings/integrations.tsx` — 300 lines)

- API key management
- Webhook configuration
- Third-party integrations
- OAuth provider settings

**Panel talking point:** "The platform supports full multi-tenant architecture. Each organization has isolated data, configurable compliance rules, and role-based access control. This is essential for serving multiple institutions on a single platform."

---

## 21. Database Design

### Core Tables (32 total)

```
┌─────────────────────────────────────────────────────────┐
│                    DATABASE SCHEMA                        │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  AUTH & ORGANIZATION                                     │
│  ├── tenants (multi-tenant root)                        │
│  ├── departments (org structure)                        │
│  ├── app_users (user accounts)                          │
│  ├── wallet_transactions (billing)                      │
│  └── password_reset_tokens                              │
│                                                          │
│  MOU CORE                                                │
│  ├── mous (main MOU record)                             │
│  ├── parties (counterparties)                           │
│  ├── mou_parties (MOU-party junction)                   │
│  ├── mou_versions (version history)                     │
│  ├── clause_flags (clause concerns)                     │
│  └── obligations (extracted obligations)                │
│                                                          │
│  TEMPLATES                                               │
│  ├── templates (MOU templates)                          │
│  └── template_uploads (uploaded templates)              │
│                                                          │
│  COLLABORATION                                           │
│  ├── mou_comments (inline comments)                     │
│  ├── comment_reactions (reactions)                      │
│  ├── mou_comments_metrics (comment analytics)           │
│  ├── user_comment_metrics (user analytics)              │
│  ├── comment_attachments (file attachments)             │
│  └── mou_presence (online presence)                     │
│                                                          │
│  COMPLIANCE                                              │
│  ├── reminders (obligation reminders)                   │
│  ├── amendments (MOU amendments)                        │
│  ├── notifications (notification records)               │
│  ├── audit_logs (immutable audit trail)                 │
│  ├── contacts (partner contacts)                        │
│  ├── mou_stamps (KRA e-stamp records)                   │
│  ├── mou_payments (payment records)                     │
│  ├── milestones (contract milestones)                   │
│  ├── mou_invites (invitation records)                   │
│  ├── verification_records (identity verification)       │
│  ├── attachments (file storage)                         │
│  ├── notification_preferences (user preferences)        │
│  ├── dispute_simulations (dispute scenarios)            │
│  └── tenant_settings (tenant config)                    │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

### Key Relationships

```
tenants ──1:N──→ departments ──1:N──→ app_users
    │                                      │
    │                                      │
    └──1:N──→ mous ──M:N──→ parties
                 │            (via mou_parties)
                 │
                 ├──1:N──→ mou_versions
                 ├──1:N──→ clause_flags
                 ├──1:N──→ obligations
                 ├──1:N──→ mou_comments
                 ├──1:N──→ audit_logs
                 ├──1:N──→ mou_stamps
                 ├──1:N──→ mou_payments
                 └──1:N──→ mou_invites
```

### The `mous` Table (Key Columns)

```sql
CREATE TABLE mous (
  mou_id UUID PRIMARY KEY,
  reference_no VARCHAR(100) UNIQUE NOT NULL,
  title VARCHAR(500) NOT NULL,
  description TEXT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status VARCHAR(50) NOT NULL,
  governing_law VARCHAR(100),
  agreement_type VARCHAR(100),
  business_objective TEXT,
  party_names JSONB,
  confidentiality_level VARCHAR(50),
  ip_terms TEXT,
  renewal_terms TEXT,
  termination_clause TEXT,
  tenant_id UUID REFERENCES tenants(tenant_id),
  owning_department_id UUID REFERENCES departments(department_id),
  created_by UUID REFERENCES app_users(user_id),
  content_html TEXT,              -- Full HTML content of the MOU
  source_template_id UUID,       -- Template used to create
  binding_metadata JSONB,        -- Which clauses are binding
  pqc_hash TEXT,                 -- Post-quantum crypto hash
  blockchain_tx_hash TEXT,       -- Polygon transaction hash
  signed_state JSONB,            -- Complete signature record
  version_no INTEGER DEFAULT 1,
  is_finalized BOOLEAN DEFAULT false,
  finalized_at TIMESTAMP,
  edit_locked BOOLEAN DEFAULT false,
  stamp_status VARCHAR(50),
  stamp_reference VARCHAR(255),
  jurisdiction VARCHAR(100),
  compliance_notes TEXT
);
```

**Panel talking point:** "The database has 32 tables organized into 5 domains: auth, MOU core, templates, collaboration, and compliance. The `mous` table uses JSONB columns for flexible data like party names, binding metadata, and signed state. This allows us to store complex nested data without creating dozens of junction tables."

---

## 22. Security & Multi-Tenancy

### Authentication (`backend/routes/_middleware.ts` — 395 lines)

**Security layers:**
1. **JWT verification** — Every request checked for valid token
2. **Rate limiting** — 60 requests per minute per IP
3. **Security headers** — CSP, HSTS, X-Frame-Options
4. **Public route bypass** — Login, signup, landing page skip auth
5. **Tenant isolation** — Users can only access their tenant's data

### Multi-Tenancy

**How it works:**
```
┌─────────────────────────────────────────┐
│              TENANT ISOLATION             │
├─────────────────────────────────────────┤
│                                          │
│  Tenant A (Ministry of Education)        │
│  ├── Users: admin@moe.go.ke, editor@... │
│  ├── MOUs: MOU-2026-001, MOU-2026-002  │
│  ├── Templates: institutional templates  │
│  └── Settings: compliance rules          │
│                                          │
│  Tenant B (TechHub Kenya)                │
│  ├── Users: manager@techhub.co.ke       │
│  ├── MOUs: MOU-2026-101, MOU-2026-102  │
│  ├── Templates: startup templates        │
│  └── Settings: different compliance      │
│                                          │
│  Data never crosses tenant boundaries    │
└─────────────────────────────────────────┘
```

**Every query includes:**
```sql
WHERE tenant_id = $1  -- Always filtered by tenant
```

### Role-Based Access Control

| Action | Owner | Admin | Editor | Member |
|--------|-------|-------|--------|--------|
| Create MOU | ✅ | ✅ | ✅ | ❌ |
| Edit MOU | ✅ | ✅ | ✅ | ❌ |
| Sign MOU | ✅ | ✅ | ✅ | ✅ (assigned) |
| Finalize MOU | ✅ | ✅ | ❌ | ❌ |
| Manage users | ✅ | ✅ | ❌ | ❌ |
| Billing | ✅ | ❌ | ❌ | ❌ |
| Delete tenant | ✅ | ❌ | ❌ | ❌ |

### Circuit Breaker Pattern

```typescript
// Protects against cascading failures
const circuitBreaker = new CircuitBreaker({
  failureThreshold: 3,
  resetTimeout: 60000,  // 1 minute
});

// If Gemini fails 3 times → switch to Ollama
// If Ollama fails → return cached/default response
// Reset after 60 seconds of successful calls
```

**Panel talking point:** "Security is implemented at 4 layers: authentication (JWT), authorization (RBAC), tenant isolation (every query filtered), and rate limiting. The circuit breaker pattern ensures the system remains available even when external services fail."

---

## 23. Key Legal Terms

### MOU-Specific Terms

| Term | Definition | Where Used |
|------|-----------|-----------|
| **MOU** | Memorandum of Understanding — a formal agreement between parties | Core entity |
| **Party** | An entity (institution, company, individual) bound by the MOU | `parties` table |
| **Binding Clause** | A clause that requires signatures to be legally enforceable | `binding_metadata` |
| **Governing Law** | The jurisdiction whose laws interpret the agreement | `governing_law` field |
| **Non-Compete** | Prevents parties from competing during the agreement | NDA templates |
| **Non-Solicitation** | Prevents poaching of staff/students | NDA templates |
| **IP Terms** | Who owns intellectual property created during collaboration | All templates |
| **Termination Clause** | How the agreement can be ended | All templates |
| **Force Majeure** | Unforeseeable events excusing non-performance | Partnership templates |

### Compliance Terms

| Term | Definition | Kenya Context |
|------|-----------|---------------|
| **Stamp Duty** | Tax on legal documents | Required for enforceability |
| **Data Protection Act** | Law governing personal data | Kenya DPA 2019 |
| **KRA PIN** | Kenya Revenue Authority taxpayer ID | Identity verification |
| **e-Stamp** | Electronic stamp duty | KRA eStamp portal |
| **Arbitration** | Private dispute resolution | NCIA (Nairobi) |

### Technical Terms

| Term | Definition | Our Implementation |
|------|-----------|-------------------|
| **PQC Hash** | Post-Quantum Cryptographic hash | SHA-256 of MOU state |
| **Blockchain Anchor** | Storing hash on-chain for proof | Polygon Amoy testnet |
| **Proof of Existence** | Proving a document existed at a time | Hash on blockchain |
| **Digital Signature** | Electronic signature with metadata | Per-clause signing |
| **Smart Variables** | Dynamic fields filled per-party | Template system |
| **Audit Trail** | Immutable record of all actions | `audit_logs` table |

---

## 24. How to Present (Defense Script)

### Opening (2 minutes)

> "Good morning/afternoon, panel members. My name is [Your Name], and my project is titled 'MOU-Guru: An AI-Powered Platform for the Lifecycle Management of Memoranda of Understanding with Blockchain Anchoring and Kenya-Specific Compliance Integration.'
>
> The problem I'm solving is that MOUs in Kenya — and across Africa — are still managed as paper documents. This creates delays, security risks, and no audit trail. My solution is a cloud platform that handles everything from creation to cryptographic sealing."

### Section 1: The Problem (3 minutes)

> "Let me walk you through the problem:
>
> 1. **Paper-based process** — MOUs are typed in Word, printed, signed physically, and filed. This takes days or weeks.
>
> 2. **No standardization** — Each institution creates MOUs in different formats, making comparison and analysis impossible.
>
> 3. **No verification** — Once signed, there's no way to prove the document hasn't been altered.
>
> 4. **No collaboration** — Parties must meet physically or exchange emails to negotiate terms.
>
> 5. **Compliance gaps** — Kenyan law requires stamp duty, but there's no system to verify compliance."

### Section 2: Solution Overview (5 minutes)

> "My solution addresses all five problems:
>
> **First**, the MOU Creation Wizard. [Show the wizard]
> - Users select from 40+ templates across 12 categories
> - Or upload existing MOUs for AI parsing
> - Or describe what they need and AI generates a template
> - The wizard dynamically adjusts fields based on agreement type
>
> **Second**, the Multi-Party Execution System. [Show the execution page]
> - Parties are invited via WhatsApp, SMS, or email
> - Each party signs specific binding clauses
> - Real-time updates via Server-Sent Events
> - Approval workflows with role-based access
>
> **Third**, the AI Engine. [Show AI analysis]
> - 5 specialized agents analyze the MOU
> - Risk scoring, obligation extraction, strategic advice
> - Powered by Google Gemini with local Ollama fallback
>
> **Fourth**, the Blockchain Anchor. [Show blockchain proof]
> - Finalized MOUs are hashed and stored on Polygon
> - Provides immutable proof of existence
> - Verifiable by any third party
>
> **Fifth**, Kenya-Specific Compliance. [Show M-Pesa and stamps]
> - M-Pesa integration for payments
> - KRA e-stamp verification
> - Identity verification via KRA PIN and Smile ID"

### Section 3: Technical Deep Dive (10 minutes)

> "Let me walk you through the architecture:
>
> **Technology Stack:**
> - Runtime: Deno (secure JavaScript runtime)
> - Framework: Fresh 1.7.3 (full-stack with SSR)
> - Database: PostgreSQL via Supabase
> - AI: Google Gemini 1.5 Pro + Ollama fallback
> - Blockchain: Polygon Amoy Testnet
> - Payments: Safaricom M-Pesa Daraja API
>
> **Database Design:**
> - 32 tables organized into 5 domains
> - Multi-tenant architecture with row-level isolation
> - JSONB columns for flexible data storage
>
> [Show the ER diagram]
>
> **AI Architecture:**
> - 5-agent orchestration pipeline
> - RiskAssessor → Drafter → ObligationMiner → StrategicAdvisor → CredibilityAssessor
> - Circuit breaker pattern for resilience
>
> [Show the agent flow]
>
> **Security:**
> - JWT authentication with httpOnly cookies
> - Role-based access control (4 roles)
> - Tenant isolation on every query
> - Rate limiting (60 req/min)
> - Security headers (CSP, HSTS)
>
> [Show the middleware code]"

### Section 4: Live Demo (10 minutes)

> "Let me demonstrate the complete flow:
>
> 1. **Create MOU** — I'll create an NDA between two universities
> 2. **Add Parties** — I'll add both parties with roles
> 3. **Edit Content** — I'll use the rich text editor
> 4. **Invite Counterparty** — I'll send an invite via WhatsApp
> 5. **Sign** — I'll sign the binding clauses
> 6. **Finalize** — I'll compile and anchor the agreement
> 7. **Verify** — I'll show the blockchain proof
> 8. **Download PDF** — I'll generate the final document"

### Section 5: Results & Impact (3 minutes)

> "**Project Metrics:**
> - 81,000+ lines of code across 100+ files
> - 27 pages/routes
> - 61 interactive components
> - 26 API endpoint groups
> - 15 backend services
> - 5 AI agents
> - 32 database tables
> - 40+ MOU templates
>
> **Impact:**
> - Reduces MOU creation time from days to minutes
> - Ensures legal compliance with Kenyan law
> - Provides immutable proof via blockchain
> - Enables real-time multi-party collaboration
> - Supports local payment methods (M-Pesa)"

### Section 6: Challenges & Solutions (3 minutes)

> "**Challenge 1:** AI hallucination in legal content
> **Solution:** Multi-agent verification — RiskAssessor validates Drafter output
>
> **Challenge 2:** Blockchain cost
> **Solution:** Used Polygon Amoy (L2) — transactions cost fractions of a cent
>
> **Challenge 3:** External service failures
> **Solution:** Circuit breaker pattern with mock fallbacks for every service
>
> **Challenge 4:** Multi-tenancy data isolation
> **Solution:** Every database query includes tenant_id filter"

### Closing (2 minutes)

> "In conclusion, MOU-Guru demonstrates how modern technologies — AI, blockchain, mobile money — can be combined to solve real-world problems in the African context. The platform is production-ready, with comprehensive testing, security measures, and Kenya-specific compliance.
>
> Thank you for your attention. I'm ready for your questions."

---

## 25. Common Panel Questions & Answers

### Technical Questions

**Q: Why did you choose Deno over Node.js?**
> "Deno provides built-in TypeScript support, a secure permissions system, and the Fresh framework offers server-side rendering with islands architecture. This means faster page loads and better SEO compared to client-side rendered SPAs."

**Q: How does the AI avoid hallucinating legal terms?**
> "We use a multi-agent architecture. The Drafter generates content, but the RiskAssessor validates it against legal databases. We also have human-in-the-loop — users review and edit AI suggestions before finalization."

**Q: What happens if the blockchain network is down?**
> "We use a circuit breaker pattern. If Polygon is unavailable, the system falls back to storing the hash locally with a timestamp. The hash can be anchored later when the network recovers. We also have a simulation mode for testing."

**Q: How do you ensure multi-tenancy data isolation?**
> "Every database query includes a `tenant_id` filter. The middleware extracts the tenant from the JWT token and injects it into all queries. A user from Tenant A can never access Tenant B's data, even with a modified request."

**Q: Why use Preact instead of React?**
> "Preact is 3KB gzipped versus React's 45KB. Since Fresh uses server-side rendering, we only need Preact for interactive islands. This results in significantly faster page loads — critical for mobile users in Kenya where bandwidth may be limited."

### Legal Questions

**Q: Is a digital signature legally valid in Kenya?**
> "Yes, under the Kenya Information and Communications Act 1998 and the Electronic Transactions Act 2019, electronic signatures are legally recognized. Our system captures additional metadata (timestamp, IP, device) to strengthen non-repudiation."

**Q: How does the platform comply with the Data Protection Act 2019?**
> "We implement consent-based data collection, data minimization, purpose limitation, and cross-border transfer safeguards. User data is encrypted at rest and in transit. Users can request data deletion."

**Q: Is the blockchain anchor legally binding?**
> "The blockchain provides proof of existence — it proves the document existed in this exact form at a specific time. Combined with the digital signatures and audit trail, it creates a strong evidentiary chain for dispute resolution."

### Design Questions

**Q: Why the adapter pattern for external services?**
> "Every external service (identity verification, payments, stamps) has a mock adapter for testing and a live adapter for production. This allows development without API keys, testing without real money, and easy switching between providers."

**Q: How does the system handle concurrent edits?**
> "The editor uses optimistic locking with version numbers. If two users edit simultaneously, the last save wins but creates a version snapshot. The version history allows rollback. Real-time SSE updates notify users of changes."

**Q: What is the scaling strategy?**
> "The architecture is horizontally scalable — Deno Fresh can run multiple instances behind a load balancer. Supabase (PostgreSQL) can be scaled with read replicas. The stateless JWT auth means sessions can be shared across instances."

---

## Appendix: File Reference

| Area | Key File | Lines |
|------|----------|-------|
| Landing | `backend/routes/index.tsx` | 722 |
| Dashboard | `backend/routes/dashboard.tsx` | 731 |
| MOU Wizard | `backend/islands/MouWizard.tsx` | 1416 |
| MOU Execution | `backend/islands/MOUExecution.tsx` | 2849 |
| MOU Editor | `backend/islands/MOUEditor.tsx` | 636 |
| Template Gallery | `backend/islands/TemplateGallery.tsx` | 969 |
| Negotiation Canvas | `backend/islands/NegotiationCanvas.tsx` | 2106 |
| Finalization | `backend/routes/api/mou/[id]/finalize.ts` | 432 |
| Signing | `backend/routes/api/mou/[id]/sign.ts` | 271 |
| AI Analysis | `backend/routes/api/mou/analyze.ts` | 1244 |
| Blockchain | `backend/services/blockchain.ts` | 139 |
| Identity | `backend/services/identity.ts` | 619 |
| Stamps | `backend/services/stamp.ts` | 276 |
| Payments | `backend/services/daraja.ts` | — |
| Notifications | `backend/services/notifications.ts` | 315 |
| Database Schema | `database/schema/schema.sql` | 482 |
| MOU Model | `database/models/mou.ts` | 302 |
| Templates | `backend/utils/templates.ts` | 4364 |
| AI Engine | `backend/engine/orchestrator.ts` | — |
| Middleware | `backend/routes/_middleware.ts` | 395 |

---

*Generated for MOU-Guru project defense. All file paths reference the actual codebase.*
