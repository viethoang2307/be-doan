/**
 * Shared DuckDB instance for all analysis sessions
 * This ensures all tables are accessible across different services
 */

import * as fs from 'fs'
import * as path from 'path'
import { DuckDBExecutor } from './duckdb-executor'

let sharedDuckDBInstance: DuckDBExecutor | null = null
let initializationPromise: Promise<void> | null = null

/**
 * Ensure data directory exists
 */
function ensureDataDirectory(dbPath: string): void {
  if (dbPath === ':memory:') return

  const dir = path.dirname(dbPath)
  if (!fs.existsSync(dir)) {
    console.log(`[duckdb-shared] Creating data directory: ${dir}`)
    fs.mkdirSync(dir, { recursive: true })
  }
}

/**
 * Get or create shared DuckDB instance
 */
export function getSharedDuckDB(): DuckDBExecutor {
  if (!sharedDuckDBInstance) {
    // Use persistent file database to preserve data across restarts
    const dbPath = process.env.DUCKDB_PATH || './data/analysis.duckdb'

    // Ensure directory exists
    ensureDataDirectory(dbPath)

    sharedDuckDBInstance = new DuckDBExecutor(dbPath)
    console.log(`[duckdb-shared] Created shared DuckDB instance (persistent: ${dbPath})`)
  }
  return sharedDuckDBInstance
}

/**
 * Initialize shared DuckDB instance (with singleton pattern to prevent race conditions)
 */
export async function initializeSharedDuckDB(): Promise<void> {
  // If already initializing, wait for that to complete
  if (initializationPromise) {
    console.log('[duckdb-shared] Waiting for existing initialization...')
    return initializationPromise
  }

  const db = getSharedDuckDB()

  // Create initialization promise
  initializationPromise = db
    .initialize()
    .then(() => {
      console.log('[duckdb-shared] Shared DuckDB initialized')
      initializationPromise = null // Reset after completion
    })
    .catch((err) => {
      console.error('[duckdb-shared] Shared DuckDB initialization failed:', err)
      initializationPromise = null // Reset on error
      throw err
    })

  return initializationPromise
}

/**
 * Close shared DuckDB instance
 */
export function closeSharedDuckDB(): void {
  if (sharedDuckDBInstance) {
    sharedDuckDBInstance.close()
    sharedDuckDBInstance = null
    initializationPromise = null
    console.log('[duckdb-shared] Shared DuckDB closed')
  }
}
