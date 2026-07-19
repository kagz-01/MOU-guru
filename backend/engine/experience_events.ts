const encoder = new TextEncoder();

type ExperienceStreamController = ReadableStreamDefaultController<Uint8Array>;
const experienceSubscribers = new Map<
  string,
  Set<ExperienceStreamController>
>();

function getSubscriberSet(mouId: string) {
  let set = experienceSubscribers.get(mouId);
  if (!set) {
    set = new Set();
    experienceSubscribers.set(mouId, set);
  }
  return set;
}

function formatSSE(data: string, event?: string) {
  const lines = [];
  if (event) lines.push(`event: ${event}`);
  for (const line of data.split("\n")) {
    lines.push(`data: ${line}`);
  }
  lines.push("\n");
  return lines.join("\n");
}

export function createExperienceEventStream(
  mouId: string,
  initialPayload?: unknown,
): ReadableStream<Uint8Array> {
  let controllerRef: ExperienceStreamController | null = null;

  const stream = new ReadableStream<Uint8Array>({
    start(controller: ReadableStreamDefaultController<Uint8Array>) {
      controllerRef = controller;
      const set = getSubscriberSet(mouId);
      set.add(controller);

      if (initialPayload) {
        controller.enqueue(
          encoder.encode(
            formatSSE(JSON.stringify(initialPayload), "experience:update"),
          ),
        );
      }
    },
    cancel() {
      if (!controllerRef) return;
      const set = experienceSubscribers.get(mouId);
      set?.delete(controllerRef);
      controllerRef = null;
    },
  });

  return stream;
}

export function publishExperienceUpdate(mouId: string, payload: unknown) {
  const set = experienceSubscribers.get(mouId);
  if (!set || set.size === 0) return;

  const message = encoder.encode(
    formatSSE(JSON.stringify(payload), "experience:update"),
  );

  for (const controller of Array.from(set)) {
    try {
      controller.enqueue(message);
    } catch {
      set.delete(controller);
    }
  }
}
