# MOU-Guru Communication Layer

> The real-time collaboration architecture behind MOU-Guru's chat, threads,
> reactions, presence, and metrics.

This document explains the complete communication and collaboration layer for
multi-party MOUs. It covers chat sending, real-time delivery, privacy filtering,
engagement metrics, and multi-language translation.

---

## 1. Goals

The chat layer must enable:

- **Parallel multi-party communication** — Parties can talk to the whole MOU
  group, private subsets, or just the team.
- **Real-time delivery** — Every message appears instantly across all open
  browsers without polling.
- **Privacy by design** — Server-side enforcement (no client-side trust).
- **Engagement** — Emoji reactions, @mentions, typing indicators, read receipts,
  threaded replies.
- **Clarity** — Messages can be scoped to specific clauses (`clause_reference`,
  `clause_anchor`).
- **Cross-language support** — Multi-party MOUs that span English, Swahili, and
  other languages get on-demand translation.
- **Observability** — Engagement metrics for admins (response times, unresolved
  counts, top contributors).

---

## API Endpoints Summary

| Endpoint                          | File              | Purpose                        |
| --------------------------------- | ----------------- | ------------------------------ |
| `POST /api/mou/[id]/comments`     | `comments.ts`     | Send/read messages             |
| `POST /api/mou/[id]/reactions`    | `reactions.ts`    | Toggle emoji reactions on msgs |
| `POST /api/mou/[id]/translate`    | `translate.ts`    | On-demand message translation  |
| `GET  /api/mou/[id]/chat-metrics` | `chat-metrics.ts` | Per-MOU engagement analytics   |
| `GET/POST /api/mou/[id]/presence` | `presence.ts`     | Online status & typing signals |

---

## 2. Who Can Communicate With Whom

| Role                 | Read               | Write              | When                  |
| -------------------- | ------------------ | ------------------ | --------------------- |
| `superadmin`         | All                | All                | Always                |
| `admin`              | All tenant MOUs    | All tenant MOUs    | Always                |
| `editor`             | Active MOUs        | Active MOUs        | During drafting       |
| `viewer`             | Active MOUs        | —                  | Read-only             |
| `signatory`          | Assigned MOU       | Assigned MOU       | During signing phase  |
| `guest_collaborator` | Draft/Pending MOUs | Draft/Pending MOUs | Pre-finalization only |

The backend enforces this via JWT-based party membership validation. `party_id`
is **never** accepted from the client — it is always derived from the user's
session and the `mou_parties` table.

---

## 3. Communication Modes

### 3.1 Global Chat (1 : Many)

All parties on the MOU see the message.

```typescript
POST /api/mou/[id]/comments
Body: { text, clause_reference, ... }  // no recipient_party_ids
```

### 3.2 Private Messaging (1 : 1, 1 : Many)

Only the sender and the listed parties see the message.

```typescript
POST /api/mou/[id]/comments
Body: { text, recipient_party_ids: ["uuid1", "uuid2"], ... }
```

### 3.3 Threaded Replies

Any message can have a `parent_comment_id` for nesting.

```typescript
POST /api/mou/[id]/comments
Body: { text, parent_comment_id: "uuid", ... }
```

### 3.4 Clause-Scoped

Every message can be tagged to a clause:

```typescript
{
  clause_reference: "governing_law",  // logical clause name
  clause_anchor: "section-2-paragraph-3",  // optional XPath-style anchor
}
```

---

## 4. Real-Time Delivery (SSE)

The chat uses Server-Sent Events for fan-out delivery. Both
`/api/mou/[id]/sign_sse` and `/api/mou/[id]/experience_sse` share the same event
bus scoped to the MOU ID.

### Event Types

| Event Type     | Triggered By              | Payload                                                                                        |
| -------------- | ------------------------- | ---------------------------------------------------------------------------------------------- |
| `chat_message` | New comment posted        | `comment_id`, `comment_text`, `author_party_id`, `recipient_party_ids`, `clause`, `created_at` |
| `typing`       | User typing indicator     | `party_id`, `party_name`, `is_typing`                                                          |
| `presence`     | User online status update | `party_id`, `party_name`, `last_seen_at`                                                       |
| `signature`    | Clause signed             | `party_id`, `clause`, `signed_at`                                                              |
| `finalize`     | MOU finalized             | `mou_id`                                                                                       |
| `invite`       | Party invited             | `party_id`                                                                                     |

### Client-Side Handler

```typescript
const es = new EventSource(`/api/mou/${mouId}/sign_sse`);

es.addEventListener("message", (event) => {
  const data = JSON.parse(event.data);
  if (data.type === "chat_message") {
    // Append to UI without re-fetch
  }
  if (data.type === "typing") {
    // Show "User is typing..." indicator
  }
});
```

The `MouComments` island subscribes to these events and appends new messages
**without** a full re-fetch, preserving scroll position and reducing server
load.

---

## 5. Privacy & Security

### 5.1 Server-Authoritative Filtering

The backend **never** trusts the client's `party_id`. The flow:

```
1. Request arrives with JWT in cookie/header
2. Decode JWT → tenant_id, user_id
3. Look up user parties on MOU via getUserPartiesOnMOU(mou_id, user_id, tenant_id)
4. Run tenant + party validation
5. Apply privacy filter server-side:
   - Global (recipient_party_ids IS NULL) → visible
   - Sent by me (author_party_id = my party_id) → visible
   - Received by me (recipient_party_ids @> [my party_id]) → visible
   - Otherwise → hidden
```

### 5.2 PII Sanitization

Before persisting, comments are scrubbed of common PII patterns:

- Email addresses → `[email]`
- Phone numbers (Kenya + international) → `[phone]`
- National ID numbers → `[id]`

### 5.3 Rate Limiting

- 10 messages per minute per user per MOU.
- In-memory `_rateLimits` map keyed by `mou_id:user_id`.
- 60-second rolling window.

### 5.4 Audit Logging

Every comment create, edit, delete, and resolve writes to `audit_logs` with:

- `user_id` (who acted)
- `mou_id` (on which MOU)
- `action` (`comment_create`, `comment_edit`, ...)
- `entity_id` (the comment's UUID)
- `new_values` (JSONB of relevant metadata)

---

## 6. Engagement Features

### 6.1 Reactions

`POST /api/mou/[id]/reactions` with
`{ comment_id, emoji, action: "toggle"|"add"|"remove" }`.

Allowed emojis: 👍 👎 ❤️ 🔥 ✅ ❌ 💡 ❓ 🚀 ⚠️ 🎯 📝 👀 🔒 📎 🏷️

### 6.2 @Mentions

Typing `@PartyName` in a message auto-notifies the matching party via the
notification system. The mention token is detected by:

1. Lowercase search for `@<party_name>` in the comment text.
2. Match against `mou_parties.name` for the current MOU.

### 6.3 Typing Indicators

`POST /api/mou/[id]/presence` with
`{ action: "typing", is_typing: true|false }`.

The "still typing" signal resets every 3 seconds on the client side. The server
broadcasts the typing event to all connected viewers via SSE.

### 6.4 Read Receipts

Each comment has a `read_by UUID[]` field. When a user opens the MOU page, the
backend updates `read_by` for all visible comments (idempotent: no duplicate
entries).

### 6.5 Online Presence

`GET /api/mou/[id]/presence` returns the list of currently online users
(heartbeat within the last 5 minutes).

---

## 7. Multi-Language Translation

For multi-party MOUs that span languages (e.g., universities in Kenya where
English and Swahili are both common), the translation service provides
**LibreTranslate** integration.

### 7.1 Architecture

```
User clicks "Translate" on a comment
      │
      ▼
POST /api/mou/[id]/translate
  { text, source_lang, target_lang }
      │
      ▼
backend/services/translation.ts
      │
      ├── If LIBRETRANSLATE_URL env var set → use self-hosted instance
      └── Otherwise → use public https://libretranslate.com/translate
                │
                ▼
Returns { translated_text, source_lang, target_lang, detected_source_lang }
```

### 7.2 Configuration

- `LIBRETRANSLATE_URL` — optional self-hosted URL.
- `LIBRETRANSLATE_API_KEY` — optional key (sent as
  `Authorization: Bearer <key>`).

### 7.3 Fallback Behavior

If the translation endpoint fails or is unreachable, the original text is
returned unchanged. The UI shows a "Translation unavailable" indicator in this
case.

### 7.4 Quick Self-Host Setup

```bash
# Start LibreTranslate locally
docker run -d -p 5000:5000 libretranslate/libretranslate

# Configure the app
export LIBRETRANSLATE_URL=http://localhost:5000
```

### 7.5 Quick Test

```bash
curl -s -X POST "https://libretranslate.com/translate" \
  -H "Content-Type: application/json" \
  -d '{"q": "Hello, how are you?", "source": "en", "target": "es"}' \
  | jq -r '.translatedText'
```

---

## 8. Engagement Metrics

### 8.1 Tables

- `mou_comments_metrics` — per-MOU engagement stats
  - `total_messages`, `total_threads`, `unresolved_count`, `last_message_at`,
    `most_active_clause`, `average_thread_depth`
  - Auto-updated by PostgreSQL trigger on `mou_comments` insert

- `user_comment_metrics` — per-user engagement stats
  - `messages_sent`, `messages_received`, `avg_response_time_seconds`,
    `engagement_score`, `last_active_at`

### 8.2 API Endpoint

`GET /api/mou/[id]/chat-metrics` returns:

```json
{
  "mou_id": "uuid",
  "total_messages": 42,
  "total_threads": 8,
  "unresolved_count": 3,
  "last_message_at": "2026-07-29T10:00:00Z",
  "most_active_clause": "ip_terms",
  "average_thread_depth": 2.5,
  "per_clause": [
    {
      "clause_reference": "governing_law",
      "message_count": 15,
      "unique_senders": 4,
      "avg_response_seconds": 3600
    }
  ],
  "users": [
    {
      "user_id": "uuid",
      "full_name": "Jane Doe",
      "messages_sent": 20,
      "messages_received": 22,
      "avg_response_time_seconds": 1800,
      "engagement_score": 8.5,
      "last_active_at": "2026-07-29T..."
    }
  ]
}
```

### 8.3 Dashboard Island

`ChatMetricsDashboard.tsx` renders:

- **KPI Cards**: Messages, Threads, Unresolved, Avg Depth
- **Per-Clause Bar Chart**: Horizontal bars showing message density per clause
- **User Engagement Table**: Messages sent/received, avg response time, score

---

## 9. Data Model Summary

### Enhanced `mou_comments` Table

| Column                | Type      | Purpose                            |
| --------------------- | --------- | ---------------------------------- |
| `comment_id`          | UUID PK   | Unique identifier                  |
| `mou_id`              | UUID FK   | The MOU                            |
| `user_id`             | UUID FK   | Sender                             |
| `author_party_id`     | UUID      | Sender's party (validated)         |
| `parent_comment_id`   | UUID      | For threaded replies               |
| `recipient_party_ids` | UUID[]    | Private recipients (null = global) |
| `clause_reference`    | VARCHAR   | Logical clause name                |
| `clause_anchor`       | TEXT      | XPath/position anchor              |
| `comment_text`        | TEXT      | Sanitized text                     |
| `status`              | VARCHAR   | `open`, `resolved`, `dismissed`    |
| `is_edited`           | BOOLEAN   | Edit tracking                      |
| `is_deleted`          | BOOLEAN   | Soft delete                        |
| `edited_at`           | TIMESTAMP | Last edit                          |
| `read_by`             | UUID[]    | Read receipts                      |
| `mentioned_user_ids`  | UUID[]    | @mentions                          |
| `mentioned_party_ids` | UUID[]    | @mentions                          |
| `created_at`          | TIMESTAMP | When created                       |
| `updated_at`          | TIMESTAMP | Last update                        |

### Supporting Tables

- `comment_reactions` — emoji reactions
- `comment_attachments` — links to attachments
- `mou_comments_metrics` — aggregate stats per MOU
- `user_comment_metrics` — aggregate stats per user
- `mou_presence` — online/typing status

---

## 10. File Structure

```
backend/
  services/
    translation.ts           # LibreTranslate integration
  routes/api/mou/[id]/
    comments.ts              # GET/POST/PATCH for messages
    reactions.ts             # POST emoji reactions
    translate.ts             # POST translation
    chat-metrics.ts          # GET engagement metrics
    presence.ts              # GET/POST online status
  islands/
    MouComments.tsx          # Main chat UI
    ChatMetricsDashboard.tsx # Engagement dashboard
database/
  models/
    comment.ts               # Comment model
  migrations/
    010_enhance_comments.sql # Schema migration
utils/
  mou_guard.ts               # requireMOUAccess helper
```

---

## 11. Security Hardening

All chat routes use:

- `requireMOUAccess(mouId, tenantId)` — verifies tenant ownership
- JWT auth via `verifyJWT(token)` — single source of truth
- Party membership validation — only parties can comment
- Server-side privacy filter — no client trust
- Rate limiting (10 msg/min/MOU/user)
- PII sanitization on POST
- Soft delete with audit trail
- Audit logging on every action

The chat layer is production-ready and follows the same security model as the
rest of the platform.

---

## 12. Future Enhancements

- **Voice/video calls** (WebRTC integration)
- **Document co-annotation** (click-and-comment on document regions)
- **AI-powered suggestions** (smart replies, question detection)
- **Sentiment analysis** (flag tense exchanges for moderation)
- **Voice messages** (push-to-talk for field teams)
- **Translation memory** (cache and reuse common translations)
- **Federated chat** (cross-tenant MOUs for academic consortiums)
