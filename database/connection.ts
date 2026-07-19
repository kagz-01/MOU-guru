// db/connection.ts
// CockroachDB Connection Layer (PostgreSQL-compatible)
import { Pool } from "https://deno.land/x/postgres@v0.17.0/mod.ts";

// Connection interface for both real and mock adapters
export interface DBConnection {
  queryObject<T>(query: unknown, ...args: unknown[]): Promise<{ rows: T[] }>;
  queryArray<T>(query: unknown, ...args: unknown[]): Promise<{ rows: T[][] }>;
  query(query: unknown, ...args: unknown[]): Promise<{ rows: unknown[] }>;
  release(): void;
}

const MOCK_DB = Deno.env.get("MOCK_DB") === "true" ||
  (!Deno.env.get("DATABASE_URL") && !Deno.env.get("DB_HOST"));
let connectionPool: Pool | null = null;

type MockQueryResult = { rows: unknown[]; rowCount?: number };
let mockConnectionOverride:
  | ((query: unknown, ...args: unknown[]) => Promise<MockQueryResult>)
  | null = null;

export function setMockConnectionOverride(
  handler:
    | ((query: unknown, ...args: unknown[]) => Promise<MockQueryResult>)
    | null,
) {
  mockConnectionOverride = handler;
}

const getPool = () => {
  if (!connectionPool) {
    const POOL_CONNECTIONS = Number(Deno.env.get("POOL_CONNECTIONS")) || 20;

    // CockroachDB connection configuration
    // Supports both direct connection and connection string
    const dbConnectionString = Deno.env.get("DATABASE_URL");

    if (dbConnectionString) {
      // Parse connection string format
      connectionPool = new Pool(dbConnectionString, POOL_CONNECTIONS);
    } else {
      // Direct configuration
      connectionPool = new Pool({
        hostname: Deno.env.get("DB_HOST") || "localhost",
        database: Deno.env.get("DB_NAME") || "moudb",
        user: Deno.env.get("DB_USER") || "root",
        password: Deno.env.get("DB_PASSWORD") || "",
        port: Number(Deno.env.get("DB_PORT")) || 26257,
      }, POOL_CONNECTIONS);
    }
  }
  return connectionPool;
};

export const getConnection = async (): Promise<DBConnection> => {
  if (MOCK_DB) {
    console.log("⚠️ Using Mock Database Connection");
    return {
      queryObject: async <T>(query: unknown, ...args: unknown[]) => {
        if (mockConnectionOverride) {
          const result = await mockConnectionOverride(query, ...args);
          return { ...result, rows: result.rows as T[] };
        }
        console.log("Mock Query (Object):", query, args);
        return Promise.resolve({ rows: [] as T[] });
      },
      queryArray: async <T>(query: unknown, ...args: unknown[]) => {
        if (mockConnectionOverride) {
          const result = await mockConnectionOverride(query, ...args);
          return { ...result, rows: result.rows as T[][] };
        }
        console.log("Mock Query (Array):", query, args);
        return Promise.resolve({ rows: [] as T[][] });
      },
      query: async (query: unknown, ...args: unknown[]) => {
        if (mockConnectionOverride) {
          return await mockConnectionOverride(query, ...args);
        }
        console.log("Mock Query (Generic):", query, args);
        return Promise.resolve({ rows: [] });
      },
      release: () => {},
    };
  }
  return await getPool().connect();
};

export async function closePool() {
  if (connectionPool) {
    console.log("🛑 [DB] Closing connection pool...");
    await connectionPool.end();
    connectionPool = null;
  }
}

const DEBUG_DB = Deno.env.get("DEBUG_DB") === "true";

/**
 * Execute a query and return results as objects.
 * Uses the { args } wrapper to prevent the Postgres driver from misinterpreting
 * plain integer params as non-UUID types.
 */
export async function queryObject<T>(
  sql: string,
  params?: unknown[],
): Promise<T[]> {
  const conn = await getConnection();
  try {
    if (DEBUG_DB) {
      console.debug("[DB] SQL:", sql.trim().replace(/\s+/g, " "));
      console.debug("[DB] Params:", JSON.stringify(params));
    }
    // @ts-ignore: Mock connection typing causes TS2347
    const result = await conn.queryObject<T>({ text: sql, args: params || [] });
    return result.rows || [];
  } finally {
    conn.release();
  }
}

/**
 * Execute a query and return results as arrays
 */
export async function queryArray(
  sql: string,
  params?: unknown[],
): Promise<unknown[][]> {
  const conn = await getConnection();
  try {
    // @ts-ignore: Mock connection typing causes TS2347
    const result = await conn.queryArray(sql, params || []);
    return result.rows || [];
  } finally {
    conn.release();
  }
}

/**
 * Execute a single query without returning results (INSERT, UPDATE, DELETE)
 */
export async function execute(
  sql: string,
  params?: unknown[],
): Promise<number> {
  const conn = await getConnection();
  try {
    if (DEBUG_DB) {
      console.debug("[DB] Execute SQL:", sql.trim().replace(/\s+/g, " "));
      console.debug("[DB] Params:", JSON.stringify(params));
    }
    const result = await conn.queryObject({ text: sql, args: params || [] });
    return result.rowCount || 0;
  } finally {
    conn.release();
  }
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
