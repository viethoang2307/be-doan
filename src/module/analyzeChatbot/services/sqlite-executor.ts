// SQLite executor as fallback (more stable than DuckDB)
import Database from 'better-sqlite3'

export interface QueryResult {
  rows: Array<Record<string, unknown>>
  rowCount: number
  columns: string[]
  executionTime: number
  error?: string
}

export class SQLiteExecutor {
  private db: Database.Database

  constructor(dbPath = ":memory:") {
    this.db = new Database(dbPath)
    console.log("[sqlite] Database created")
  }

  /**
   * Initialize (for compatibility with DuckDB executor)
   */
  async initialize(): Promise<void> {
    console.log("[sqlite] Executor initialized")
  }

  /**
   * Execute a query that doesn't return results
   */
  async exec(sql: string): Promise<void> {
    try {
      this.db.exec(sql)
    } catch (err) {
      console.error("[sqlite] Exec failed:", err)
      throw err
    }
  }

  /**
   * Execute a query and return all results
   */
  async all(sql: string, params: any[] = []): Promise<any[]> {
    try {
      const stmt = this.db.prepare(sql)
      const rows = stmt.all(...params)
      return rows as any[]
    } catch (err) {
      console.error("[sqlite] Query failed:", err)
      throw err
    }
  }

  /**
   * Get database instance
   */
  getDatabase(): Database.Database {
    return this.db
  }

  /**
   * Execute query with result formatting
   */
  async executeQuery(sql: string, maxRows = 1000): Promise<QueryResult> {
    const startTime = Date.now()

    try {
      console.log("[sqlite] Executing query:", sql)

      // Ensure query has LIMIT clause
      if (!sql.toUpperCase().includes("LIMIT")) {
        sql += ` LIMIT ${maxRows}`
      }

      const stmt = this.db.prepare(sql)
      const rows = stmt.all() as Array<Record<string, unknown>>
      const executionTime = Date.now() - startTime
      const columns = rows && rows.length > 0 ? Object.keys(rows[0]) : []

      console.log(`[sqlite] Query completed in ${executionTime}ms, ${rows.length} rows`)

      return {
        rows: rows || [],
        rowCount: rows?.length || 0,
        columns,
        executionTime,
      }
    } catch (err) {
      const executionTime = Date.now() - startTime
      const errorMsg = err instanceof Error ? err.message : "Unknown error"

      console.error("[sqlite] Query execution failed:", errorMsg)

      return {
        rows: [],
        rowCount: 0,
        columns: [],
        executionTime,
        error: errorMsg,
      }
    }
  }

  /**
   * Close database
   */
  close(): void {
    try {
      this.db.close()
      console.log("[sqlite] Database closed")
    } catch (err) {
      console.error("[sqlite] Close error:", err)
    }
  }
}
