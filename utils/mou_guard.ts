// utils/mou_guard.ts
// Reusable guard to verify a user has access to an MOU (tenant ownership).
import { getMOUById } from "../database/models/mou.ts";

/**
 * Verify the authenticated user's tenant owns this MOU.
 * Returns null if access is granted, or a Response to return immediately.
 */
export async function requireMOUAccess(
  mouId: string,
  tenantId: string,
): Promise<
  { mou: NonNullable<Awaited<ReturnType<typeof getMOUById>>> } | {
    error: Response;
  }
> {
  if (!tenantId) {
    return {
      error: new Response(
        JSON.stringify({ error: "Tenant context required" }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      ),
    };
  }

  const mou = await getMOUById(mouId, tenantId);
  if (!mou) {
    return {
      error: new Response(
        JSON.stringify({ error: "Agreement not found" }),
        { status: 404, headers: { "Content-Type": "application/json" } },
      ),
    };
  }

  return { mou };
}
