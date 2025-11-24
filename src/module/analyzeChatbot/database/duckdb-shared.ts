/**
 * Shared DuckDB instance for all analysis sessions
 * This ensures all tables are accessible across different services
 */

import { DuckDBExecutor } from './duckdb-executor'

let sharedDuckDBInstance: DuckDBExecutor | null = null

/**
 * Get or create shared DuckDB instance
 */
export function getSharedDuckDB(): DuckDBExecutor {
  if (!sharedDuckDBInstance) {
    // Use persistent file database to preserve data across restarts
    const dbPath = process.env.DUCKDB_PATH || './data/analysis.duckdb'
    sharedDuckDBInstance = new DuckDBExecutor(dbPath)
    console.log(`[duckdb-shared] Created shared DuckDB instance (persistent: ${dbPath})`)
  }
  return sharedDuckDBInstance
}

/**
 * Initialize shared DuckDB instance
 */
export async function initializeSharedDuckDB(): Promise<void> {
  const db = getSharedDuckDB()
  await db.initialize()
  console.log('[duckdb-shared] Shared DuckDB initialized')
}

/**
 * Close shared DuckDB instance
 */
export function closeSharedDuckDB(): void {
  if (sharedDuckDBInstance) {
    sharedDuckDBInstance.close()
    sharedDuckDBInstance = null
    console.log('[duckdb-shared] Shared DuckDB closed')
  }
}
