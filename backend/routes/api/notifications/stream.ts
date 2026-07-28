// backend/routes/api/notifications/stream.ts
// SSE endpoint for real-time notification updates
import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../utils/auth.ts";
import { queryObject } from "../../../../database/connection.ts";

// Store active SSE connections per user
const connections = new Map<string, ReadableStreamDefaultController>();

export function notifyUser(userId: string, notification: unknown) {
  const controller = connections.get(userId);
  if (controller) {
    try {
      controller.enqueue(
        new TextEncoder().encode(`data: ${JSON.stringify(notification)}\n\n`),
      );
    } catch {
      connections.delete(userId);
    }
  }
}

async function getUserFromRequest(req: Request): Promise<string | null> {
  const authHeader = req.headers.get("Authorization");
  let token: string | null = null;
  if (authHeader?.startsWith("Bearer ")) {
    token = authHeader.substring(7);
  } else {
    const cookies = req.headers.get("cookie") || "";
    const tokenMatch = cookies.match(/auth_token=([^;]+)/);
    token = tokenMatch ? tokenMatch[1] : null;
  }
  if (!token) return null;
  const decoded = await verifyJWT(token);
  if (!decoded) return null;
  return (decoded as { user_id: string }).user_id;
}

export const handler: Handlers = {
  async GET(req) {
    const userId = await getUserFromRequest(req);
    if (!userId) return new Response("Unauthorized", { status: 401 });

    const stream = new ReadableStream({
      start(controller) {
        connections.set(userId, controller);

        // Send initial heartbeat
        controller.enqueue(
          new TextEncoder().encode(`: Connected\n\n`),
        );

        // Send current unread count
        queryObject(
          `SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND is_read = false`,
          [userId],
        ).then((rows) => {
          const count = (rows[0] as { count: number })?.count ?? 0;
          controller.enqueue(
            new TextEncoder().encode(
              `data: ${JSON.stringify({ type: "unread_count", count })}\n\n`,
            ),
          );
        }).catch(() => {});

        // Heartbeat every 30s to keep connection alive
        const heartbeat = setInterval(() => {
          try {
            controller.enqueue(new TextEncoder().encode(`: heartbeat\n\n`));
          } catch {
            clearInterval(heartbeat);
            connections.delete(userId);
          }
        }, 30000);

        // Cleanup on close
        req.signal?.addEventListener("abort", () => {
          clearInterval(heartbeat);
          connections.delete(userId);
          try {
            controller.close();
          } catch {
            // already closed
          }
        });
      },
      cancel() {
        connections.delete(userId);
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });
  },
};
