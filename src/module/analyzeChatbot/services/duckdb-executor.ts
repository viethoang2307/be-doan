import duckdb from "duckdb"

export interface QueryResult {
  rows: Array<Record<string, unknown>>
  rowCount: number
  columns: string[]
  executionTime: number
  error?: string
}

export class DuckDBExecutor {
  private db: duckdb.Database
  private connection: duckdb.Connection | null = null
  private parquetCache: Map<string, string> = new Map()
  private isInitialized = false

  constructor(dbPath = ":memory:") {
    this.db = new duckdb.Database(dbPath)
    console.log("[duckdb] Database created")
  }

  /**
   * Initialize connection (call this before using)
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return
    
    try {
      await this.getConnection()
      this.isInitialized = true
      console.log("[duckdb] Executor initialized")
    } catch (err) {
      console.error("[duckdb] Initialization failed:", err)
      throw err
    }
  }

  /**
   * Get or create connection
   */
  private async getConnection(): Promise<duckdb.Connection> {
    if (this.connection) {
      return this.connection
    }

    return new Promise((resolve, reject) => {
      this.db.connect((err: any, conn: any) => {
        if (err) {
          console.error("[duckdb] Connection failed:", err)
          reject(err)
        } else {
          this.connection = conn
          console.log("[duckdb] Connection established")
          resolve(conn)
        }
      })
    })
  }

  /**
   * Execute a query that doesn't return results (CREATE, INSERT, etc.)
   */
  async exec(sql: string): Promise<void> {
    const conn = await this.getConnection()
    
    return new Promise((resolve, reject) => {
      (conn as any).exec(sql, (err: any) => {
        if (err) {
          console.error("[duckdb] Exec failed:", err)
          reject(err)
        } else {
          resolve()
        }
      })
    })
  }

  /**
   * Execute a query and return all results
   */
  async all(sql: string, params: any[] = []): Promise<any[]> {
    const conn = await this.getConnection()
    
    return new Promise((resolve, reject) => {
      (conn as any).all(sql, ...params, (err: any, rows: any) => {
        if (err) {
          console.error("[duckdb] Query failed:", err)
          reject(err)
        } else {
          resolve(rows || [])
        }
      })
    })
  }

  /**
   * Load Parquet file from URL
   */
  async loadParquetFromUrl(alias: string, signedUrl: string): Promise<void> {
    console.log(`[duckdb] Loading Parquet from URL for alias: ${alias}`)

    try {
      const query = `CREATE VIEW ${alias} AS SELECT * FROM read_parquet('${signedUrl}')`
      await this.exec(query)
      
      this.parquetCache.set(alias, signedUrl)
      console.log(`[duckdb] Loaded ${alias} successfully`)
    } catch (err) {
      console.error(`[duckdb] Failed to load ${alias}:`, err)
      throw err
    }
  }

  /**
   * Get database instance
   */
  getDatabase(): duckdb.Database {
    return this.db
  }

  /**
   * Execute query with result formatting
   */
  async executeQuery(sql: string, maxRows = 1000): Promise<QueryResult> {
    const startTime = Date.now()

    try {
      console.log("[duckdb] Executing query:", sql)

      // Ensure query has LIMIT clause
      if (!sql.toUpperCase().includes("LIMIT")) {
        sql += ` LIMIT ${maxRows}`
      }

      const rows = await this.all(sql)
      const executionTime = Date.now() - startTime
      const columns = rows && rows.length > 0 ? Object.keys(rows[0]) : []

      console.log(`[duckdb] Query completed in ${executionTime}ms, ${rows.length} rows`)

      return {
        rows: rows || [],
        rowCount: rows?.length || 0,
        columns,
        executionTime,
      }
    } catch (err) {
      const executionTime = Date.now() - startTime
      const errorMsg = err instanceof Error ? err.message : "Unknown error"

      console.error("[duckdb] Query execution failed:", errorMsg)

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
   * Close connection and database
   */
  close(): void {
    try {
      if (this.connection) {
        (this.connection as any).close((err: any) => {
          if (err) console.error("[duckdb] Connection close error:", err)
        })
        this.connection = null
      }
      
      this.db.close((err: any) => {
        if (err) console.error("[duckdb] Database close error:", err)
        else console.log("[duckdb] Database closed")
      })
      
      this.isInitialized = false
    } catch (err) {
      console.error("[duckdb] Close error:", err)
    }
  }
}
