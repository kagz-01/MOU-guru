// Compatibility shim for older imports expecting `utils/db.ts`.
// Re-exports the primary DB helpers from `database/connection.ts`.
export {
  getConnection,
  queryObject,
  queryArray,
  execute,
  beginTransaction,
  commit,
  rollback,
  setMockConnectionOverride,
} from "../database/connection.ts";

// Keep TypeScript happy by re-exporting types used across the codebase
export type { DBConnection } from "../database/connection.ts";
