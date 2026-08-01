// backend/services/sse_bus.ts
// In-memory SSE event bus for broadcasting real-time MOU events.
// Each MOU gets its own set of subscriber controllers keyed by mou_id.

type MouEvent = {
  type: "signature" | "finalize" | "invite" | "chat_message";
  party_id?: string | number;
  clause?: string;
  signed_at?: string;
  party_name?: string;
  // chat fields
  comment_id?: string;
  comment_text?: string;
  parent_comment_id?: string | null;
  author_party_id?: number | null;
  recipient_party_ids?: number[] | null;
  created_at?: string;
  author_name?: string;
  // optional reaction payload
  _reaction?: unknown;
};

// Map: mou_id → Set of active SSE stream controllers
const _subscribers = new Map<
  string,
  Set<ReadableStreamDefaultController<Uint8Array>>
>();

/** Subscribe to events for a given MOU. Returns cleanup function. */
export function subscribeMouEvents(
  mouId: string,
  controller: ReadableStreamDefaultController<Uint8Array>,
): () => void {
  if (!_subscribers.has(mouId)) {
    _subscribers.set(mouId, new Set());
  }
  _subscribers.get(mouId)!.add(controller);

  return () => {
    _subscribers.get(mouId)?.delete(controller);
    if (_subscribers.get(mouId)?.size === 0) {
      _subscribers.delete(mouId);
    }
  };
}

/** Broadcast an event to all SSE subscribers watching a specific MOU. */
export function broadcastMouEvent(mouId: string, event: MouEvent): void {
  const subs = _subscribers.get(mouId);
  if (!subs || subs.size === 0) return;

  const payload = `data: ${JSON.stringify(event)}\n\n`;
  const encoded = new TextEncoder().encode(payload);

  for (const controller of subs) {
    try {
      controller.enqueue(encoded);
    } catch {
      // Controller is closed — remove stale subscriber
      subs.delete(controller);
    }
  }
}
