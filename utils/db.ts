// Compatibility shim for older imports expecting `utils/db.ts`.
// Re-exports the primary DB helpers from `database/connection.ts`.
export {
  beginTransaction,
  commit,
  execute,
  getConnection,
  queryArray,
  queryObject,
  rollback,
  setMockConnectionOverride,
} from "../database/connection.ts";

// Keep TypeScript happy by re-exporting types used across the codebase
export type { DBConnection } from "../database/connection.ts";
