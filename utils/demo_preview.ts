export const DEMO_PREVIEW_TENANT_ID = "a2000000-0000-4000-8000-000000000001";
export const DEMO_PREVIEW_USER_ID = "b2000000-0000-4000-8000-000000000001";
export const DEMO_PREVIEW_EMAIL = "preview@mou-guru.example.invalid";

export function isDemoPreviewEnabled(): boolean {
  return Deno.env.get("DEMO_LOGIN_ENABLED") === "true";
}
