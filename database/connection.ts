// db/connection.ts
// CockroachDB Connection Layer (PostgreSQL-compatible)
import { Pool } from "https://deno.land/x/postgres@v0.17.0/mod.ts";

const MOCK_DB = Deno.env.get("MOCK_DB") === "true" || (!Deno.env.get("DATABASE_URL") && !Deno.env.get("DB_HOST"));
let connectionPool: Pool | null = null;

const getPool = () => {
  if (!connectionPool) {
    const POOL_CONNECTIONS = 20;
    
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

export const getConnection = async () => {
  if (MOCK_DB) {
    console.log("⚠️ Using Mock Database Connection");
    return {
      queryObject: <T>(query: unknown, ...args: unknown[]) => {
        console.log("Mock Query (Object):", query, args);
        return Promise.resolve({ rows: [] as T[] });
      },
      queryArray: <T>(query: unknown, ...args: unknown[]) => {
        console.log("Mock Query (Array):", query, args);
        return Promise.resolve({ rows: [] as T[][] });
      },
      query: (query: unknown, ...args: unknown[]) => {
        console.log("Mock Query (Generic):", query, args);
        return Promise.resolve({ rows: [] });
      },
      release: () => {},
      // deno-lint-ignore no-explicit-any
    } as any;
  }
  return await getPool().connect();
};

/**
 * Execute a query and return results as objects
 */
export async function queryObject<T>(
  sql: string,
  params?: unknown[],
): Promise<T[]> {
  const conn = await getConnection();
  try {
    // @ts-ignore: Mock connection typing causes TS2347
    const result = await conn.queryObject<T>(sql, ...(params || []));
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
    const result = await conn.queryArray(sql, ...(params || []));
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
    const result = await conn.queryObject(sql, ...(params || []));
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
