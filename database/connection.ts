// db/connection.ts
// PostgreSQL Connection Layer (Supabase)
import { load } from "$std/dotenv/mod.ts";
import { Pool } from "https://deno.land/x/postgres@v0.17.0/mod.ts";

await load({ export: true, allowEmptyValues: true });

// Connection interface for both real and mock adapters
export interface DBConnection {
  queryObject<T>(query: unknown, ...args: unknown[]): Promise<{
    rows: T[];
    rowCount?: number;
  }>;
  queryArray<T>(query: unknown, ...args: unknown[]): Promise<{
    rows: T[][];
    rowCount?: number;
  }>;
  query?<T>(query: unknown, ...args: unknown[]): Promise<{
    rows: T[];
    rowCount?: number;
  }>;
  release(): void;
}

// deno-lint-ignore no-unused-vars
const MOCK_DB = Deno.env.get("MOCK_DB") === "true";
let connectionPool: Pool | null = null;

function normalizeDatabaseUrl(value?: string | null): string {
  if (!value) return "";

  const trimmed = value.trim();
  if (!trimmed) return "";

  const withoutPsql = trimmed.startsWith("psql ")
    ? trimmed.slice(5).trim()
    : trimmed;

  return withoutPsql.replace(/^['"]|['"]$/g, "");
}

export type MockQueryResult<T = unknown> = { rows: T[]; rowCount?: number };
type MockHandler = <T = unknown>(
  query: unknown,
  ...args: unknown[]
) => MockQueryResult<T> | Promise<MockQueryResult<T>>;
// deno-lint-ignore no-explicit-any
export type MockHandlerLike = (query: unknown, ...args: unknown[]) => any;
let mockConnectionOverride: MockHandler | null = null;

export function setMockConnectionOverride(
  handler: MockHandler | MockHandlerLike | null,
) {
  mockConnectionOverride = handler as MockHandler | null;
}

const getPool = () => {
  if (!connectionPool) {
    const POOL_CONNECTIONS = Number(Deno.env.get("POOL_CONNECTIONS")) || 1;

    // Database connection configuration
    // Supports both direct connection and connection string
    const dbConnectionString = normalizeDatabaseUrl(
      Deno.env.get("DATABASE_URL"),
    );
    const caCertPath = Deno.env.get("PG_CA_CERT_PATH") ||
      "./.certs/ca-bundle.pem";

    if (dbConnectionString) {
      const parsedUrl = new URL(dbConnectionString);
      const urlDatabase = parsedUrl.pathname.replace(/^\//, "");
      const database = Deno.env.get("DB_NAME") || urlDatabase || "defaultdb";
      const sslMode = parsedUrl.searchParams.get("sslmode") || "verify-full";
      if (
        !["disable", "prefer", "require", "verify-ca", "verify-full"].includes(
          sslMode,
        )
      ) {
        throw new Error(`Unsupported PostgreSQL sslmode: ${sslMode}`);
      }
      const needsCaCert = sslMode === "verify-full" || sslMode === "verify-ca";
      const configuredCaCert = Deno.env.get("PG_CA_CERT")?.trim();
      const caCert = sslMode !== "disable"
        ? configuredCaCert || (() => {
          try {
            return Deno.readTextFileSync(caCertPath);
          } catch {
            if (needsCaCert) {
              console.warn(
                `[DB] CA cert not found at ${caCertPath}; using runtime trust roots`,
              );
            }
            return null;
          }
        })()
        : null;

      const tlsConfig = {
        enabled: sslMode !== "disable",
        enforce: sslMode !== "disable" && sslMode !== "prefer",
        ...(caCert ? { caCertificates: [caCert] } : {}),
      };

      connectionPool = new Pool(
        {
          hostname: parsedUrl.hostname,
          port: Number(parsedUrl.port) || Number(Deno.env.get("DB_PORT")) ||
            5432,
          database,
          user: parsedUrl.username || Deno.env.get("DB_USER") || "postgres",
          password: parsedUrl.password || Deno.env.get("DB_PASSWORD") || "",
          tls: tlsConfig,
        },
        POOL_CONNECTIONS,
        true,
      );
    } else {
      // Direct configuration
      const directCaCert = (() => {
        try {
          return Deno.readTextFileSync(caCertPath);
        } catch {
          return null;
        }
      })();
      connectionPool = new Pool(
        {
          hostname: Deno.env.get("DB_HOST") || "localhost",
          port: Number(Deno.env.get("DB_PORT")) || 5432,
          database: Deno.env.get("DB_NAME") || "postgres",
          user: Deno.env.get("DB_USER") || "postgres",
          password: Deno.env.get("DB_PASSWORD") || "",
          tls: {
            enabled: true,
            enforce: false,
            ...(directCaCert ? { caCertificates: [directCaCert] } : {}),
          },
        },
        POOL_CONNECTIONS,
        true,
      );
    }
  }
  return connectionPool;
};

function normalizeMockArgs(args: unknown[]): unknown[] {
  if (args.length === 1 && Array.isArray(args[0])) {
    return args[0] as unknown[];
  }
  return args;
}

function createMockConnection(): DBConnection {
  return {
    queryObject: async <T>(query: unknown, ...args: unknown[]) => {
      const normalizedArgs = normalizeMockArgs(args);
      if (mockConnectionOverride) {
        const result = await mockConnectionOverride<T>(
          query,
          ...normalizedArgs,
        );
        return { rows: result.rows as T[], rowCount: result.rowCount };
      }
      console.log("Mock Query (Object):", query, normalizedArgs);
      return { rows: [] as T[] };
    },
    queryArray: async <T>(query: unknown, ...args: unknown[]) => {
      const normalizedArgs = normalizeMockArgs(args);
      if (mockConnectionOverride) {
        const result = await mockConnectionOverride<unknown>(
          query,
          ...normalizedArgs,
        );
        return {
          rows: (result.rows as unknown) as T[][],
          rowCount: result.rowCount,
        };
      }
      console.log("Mock Query (Array):", query, normalizedArgs);
      return { rows: [] as T[][] };
    },
    query: async <T>(query: unknown, ...args: unknown[]) => {
      const normalizedArgs = normalizeMockArgs(args);
      if (mockConnectionOverride) {
        const result = await mockConnectionOverride<T>(
          query,
          ...normalizedArgs,
        );
        return { rows: result.rows as T[], rowCount: result.rowCount };
      }
      console.log("Mock Query (Generic):", query, normalizedArgs);
      return { rows: [] as T[] };
    },
    release: () => {},
  };
}

export const getConnection = async (): Promise<DBConnection> => {
  if (Deno.env.get("MOCK_DB") === "true") {
    console.log("⚠️ Using Mock Database Connection");
    return createMockConnection();
  }

  const dbConfigured = Boolean(
    normalizeDatabaseUrl(Deno.env.get("DATABASE_URL")) ||
      Deno.env.get("DB_HOST"),
  );

  if (!dbConfigured) {
    console.log("⚠️ No database configuration found; using mock connection");
    return createMockConnection();
  }

  try {
    return await getPool().connect();
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[DB] Live database connection failed:", msg);
    // Reset pool on DNS/network errors so next request retries
    if (
      msg.includes("lookup address") || msg.includes("ECONNRESET") ||
      msg.includes("ETIMEDOUT") || msg.includes("connection reset by peer")
    ) {
      try {
        await connectionPool?.end();
      } catch { /* ignore */ }
      connectionPool = null;
    }
    throw error;
  }
};

export async function closePool() {
  if (connectionPool) {
    console.log("🛑 [DB] Closing connection pool...");
    await connectionPool.end();
    connectionPool = null;
  }
}

const DEBUG_DB = Deno.env.get("DEBUG_DB") === "true";

function isTransientDbError(error: unknown): boolean {
  const message = String(error);
  return /(Broken pipe|EPIPE|ECONNRESET|ETIMEDOUT|closed network connection|server closed the connection unexpectedly|Connection terminated|connection reset by peer)/i
    .test(message);
}

async function withRetry<T>(
  fn: (conn: DBConnection) => Promise<T>,
): Promise<T> {
  let conn: DBConnection | null = null;
  let released = false;

  try {
    conn = await getConnection();
    return await fn(conn);
  } catch (err) {
    if (conn) {
      conn.release();
      released = true;
    }
    if (isTransientDbError(err)) {
      console.warn("[DB] transient connection failure, retrying query:", err);
      await closePool();
      conn = await getConnection();
      try {
        return await fn(conn);
      } finally {
        conn.release();
        released = true;
      }
    }
    throw err;
  } finally {
    if (conn && !released) {
      conn.release();
    }
  }
}

/**
 * Execute a query and return results as objects.
 * Uses the { args } wrapper to prevent the Postgres driver from misinterpreting
 * plain integer params as non-UUID types.
 */
export async function queryObject<T>(
  sql: string,
  params?: unknown[],
): Promise<T[]> {
  return await withRetry(async (conn) => {
    if (DEBUG_DB) {
      console.debug("[DB] SQL:", sql.trim().replace(/\s+/g, " "));
      console.debug("[DB] Params:", JSON.stringify(params));
    }
    // @ts-ignore: Mock connection typing causes TS2347
    const result = await conn.queryObject<T>({ text: sql, args: params || [] });
    return result.rows || [];
  });
}

/**
 * Execute a query and return results as arrays
 */
export async function queryArray(
  sql: string,
  params?: unknown[],
): Promise<unknown[][]> {
  return await withRetry(async (conn) => {
    // @ts-ignore: Mock connection typing causes TS2347
    const result = await conn.queryArray(sql, params || []);
    return result.rows || [];
  });
}

/**
 * Execute a single query without returning results (INSERT, UPDATE, DELETE)
 */
export async function execute(
  sql: string,
  params?: unknown[],
): Promise<number> {
  return await withRetry(async (conn) => {
    if (DEBUG_DB) {
      console.debug("[DB] Execute SQL:", sql.trim().replace(/\s+/g, " "));
      console.debug("[DB] Params:", JSON.stringify(params));
    }
    const result = await conn.queryObject({ text: sql, args: params || [] });
    return result.rowCount || 0;
  });
}

/**
 * Begin a transaction
 */
export async function beginTransaction() {
  const conn = await getConnection();
  await conn.queryObject("BEGIN");
  return conn;
}

/**
 * Commit a transaction
 */
export async function commit(conn: Awaited<ReturnType<typeof getConnection>>) {
  try {
    await conn.queryObject("COMMIT");
  } finally {
    conn.release();
  }
}

/**
 * Rollback a transaction
 */
export async function rollback(
  conn: Awaited<ReturnType<typeof getConnection>>,
) {
  try {
    await conn.queryObject("ROLLBACK");
  } finally {
    conn.release();
  }
}
