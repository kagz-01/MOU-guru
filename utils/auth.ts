// utils/auth.ts
import { create, verify } from "https://deno.land/x/djwt@v2.8/mod.ts";
import { createTenant } from "../database/models/tenant.ts";
import { createUser, getUserByEmail, User } from "../database/models/user.ts";
import bcrypt from "npm:bcryptjs@2.4.3";
import { isProductionEnvironment } from "./config.ts";

export interface AuthConfigResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

function getEnvSnapshot(
  env: Record<string, string | undefined> = Deno.env.toObject(),
) {
  return env;
}

export function getAuthRuntimeConfig(
  env: Record<string, string | undefined> = getEnvSnapshot(),
): AuthConfigResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const isProduction = isProductionEnvironment(env);

  const jwtSecret = (env.JWT_SECRET || "").trim();
  if (!jwtSecret) {
    errors.push("JWT_SECRET is required for authentication.");
  } else if (
    isProduction &&
    /change_this|your-secret|example|placeholder/i.test(jwtSecret)
  ) {
    errors.push("JWT_SECRET still contains a placeholder value.");
  }

  const defaultLoginPassword = (env.DEFAULT_LOGIN_PASSWORD || "").trim();
  if (!defaultLoginPassword) {
    if (isProduction) {
      errors.push("DEFAULT_LOGIN_PASSWORD must be set in production.");
    } else {
      warnings.push(
        "DEFAULT_LOGIN_PASSWORD is not set; using local-only fallback behavior.",
      );
    }
  } else if (isProduction && defaultLoginPassword === "password123") {
    errors.push(
      "DEFAULT_LOGIN_PASSWORD must not use the default development password in production.",
    );
  }

  return { isValid: errors.length === 0, errors, warnings };
}

// JWT_SECRET must be set in production. Refuse to start without it.
const _rawSecret = Deno.env.get("JWT_SECRET");
if (!_rawSecret || _rawSecret === "your-secret-key") {
  console.error(
    "FATAL: JWT_SECRET environment variable is not set or is using the default value. " +
      "Set a strong random secret in your .env file. Example: JWT_SECRET=$(openssl rand -hex 32)",
  );
  if (Deno.env.get("DENO_ENV") === "production") {
    throw new Error("JWT_SECRET must be set in production");
  }
}
const EFFECTIVE_JWT_SECRET = _rawSecret || crypto.randomUUID();

// deno-lint-ignore no-unused-vars
const DEFAULT_LOGIN_PASSWORD = Deno.env.get("DEFAULT_LOGIN_PASSWORD") ||
  "password123";

export interface PasswordValidationResult {
  isValid: boolean;
  errors: string[];
}

export function validatePassword(
  password: string,
  confirmPassword?: string,
): PasswordValidationResult {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push("Password must be at least 8 characters long");
  }
  if (!/[A-Z]/.test(password)) {
    errors.push("Password must contain at least one uppercase letter");
  }
  if (!/[a-z]/.test(password)) {
    errors.push("Password must contain at least one lowercase letter");
  }
  if (!/[0-9]/.test(password)) {
    errors.push("Password must contain at least one number");
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    errors.push("Password must contain at least one special character");
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    errors.push("Passwords do not match");
  }

  return { isValid: errors.length === 0, errors };
}

export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 10);
}

export async function comparePassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return await bcrypt.compare(password, hash);
}

export interface RegisterTenantAdminOptions {
  email: string;
  full_name: string;
  org_name: string;
  organization_type?: string;
  password: string;
  industry?: string;
  country?: string;
  contact_phone?: string;
}

export async function registerTenantAdmin(
  options: RegisterTenantAdminOptions,
): Promise<{ token: string; user: User }> {
  const existing = await getUserByEmail(options.email);
  if (existing) {
    throw new Error("User already exists");
  }

  const tenant = await createTenant(
    options.org_name,
    undefined,
    options.organization_type,
    options.industry,
    options.country,
    options.contact_phone,
  );

  const password_hash = await hashPassword(options.password);
  const user = await createUser({
    email: options.email,
    full_name: options.full_name,
    role: "admin",
    tenant_id: tenant.tenant_id,
    password_hash,
    is_active: true,
  });

  const token = await createJWT(user);
  return { token, user };
}

export async function createJWT(
  user: unknown,
  options: { isDemo?: boolean; expiresInSeconds?: number } = {},
): Promise<string> {
  // Accept unknown to make the helper usable from tests/scripts that pass
  // loosely-typed fixtures. Cast to `User` for runtime access.
  const u = user as User;
  const payload = {
    iss: "mou-app",
    sub: String(u.user_id),
    name: u.full_name,
    email: u.email,
    role: u.role,
    tenant_id: u.tenant_id,
    exp: Math.floor(Date.now() / 1000) +
      (options.expiresInSeconds ?? 60 * 60 * 24),
    ...(options.isDemo ? { is_demo: true } : {}),
  };
  const key = await getSigningKey();
  return await create({ alg: "HS512", typ: "JWT" }, payload, key);
}

async function getSigningKey(): Promise<CryptoKey> {
  const enc = new TextEncoder().encode(EFFECTIVE_JWT_SECRET);
  return await crypto.subtle.importKey(
    "raw",
    enc,
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign", "verify"],
  );
}

export interface JWTPayload {
  iss?: string;
  sub: string;
  user_id?: string;
  name?: string;
  email?: string;
  role?: string;
  tenant_id?: string;
  is_demo?: boolean;
  exp?: number;
  [key: string]: unknown;
}

// Token blacklist for immediate session invalidation (deactivated users, logout)
const _tokenBlacklist = new Map<string, number>();
const BLACKLIST_TTL_MS = 24 * 60 * 60 * 1000; // match JWT expiry

function _blacklistCleanupLoop(): void {
  const now = Date.now();
  for (const [token, expiresAt] of _tokenBlacklist) {
    if (expiresAt < now) {
      _tokenBlacklist.delete(token);
    }
  }
}
setInterval(_blacklistCleanupLoop, 60_000);

export function invalidateToken(token: string): void {
  _tokenBlacklist.set(token, Date.now() + BLACKLIST_TTL_MS);
}

export async function verifyJWT(token: string): Promise<JWTPayload | null> {
  try {
    if (_tokenBlacklist.has(token)) {
      return null;
    }
    const key = await getSigningKey();
    const payload = (await verify(token, key as CryptoKey)) as Record<
      string,
      unknown
    >;
    const sub = typeof payload.sub === "string" ? payload.sub : "";
    const userKey = `user:${sub}:${payload.tenant_id}`;
    if (_tokenBlacklist.has(userKey)) {
      return null;
    }
    return {
      ...(payload as JWTPayload),
      sub,
      user_id: sub,
    };
  } catch (err) {
    console.error("JWT verification failed:", err);
    return null;
  }
}

export async function authenticateUser(
  email: string,
  password: string,
): Promise<User | null> {
  const mockMode = Deno.env.get("MOCK_DB") === "true";

  if (mockMode) {
    const demoUser: User = {
      user_id: "demo-user",
      email,
      full_name: email.split("@")[0],
      password_hash: await hashPassword("password123"),
      role: "admin",
      tenant_id: "tenant-1",
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    };

    return demoUser;
  }

  const user = await getUserByEmail(email);
  if (!user) return null;

  if (!user.password_hash) return null;

  const valid = await comparePassword(password, user.password_hash);
  if (!valid) return null;

  return user;
}
