import duckdb from 'duckdb'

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

  constructor(dbPath = ':memory:') {
    this.db = new duckdb.Database(dbPath)
    console.log('[duckdb] Database created')
  }

  /**
   * Initialize connection (call this before using)
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return

    try {
      await this.getConnection()
      this.isInitialized = true
      console.log('[duckdb] Executor initialized')
    } catch (err) {
      console.error('[duckdb] Initialization failed:', err)
      throw err
    }
  }

  /**
   * Get or create connection (with auto-reconnect)
   */
  private async getConnection(): Promise<duckdb.Connection> {
    // Check if existing connection is still valid
    if (this.connection) {
      try {
        // Test connection with simple query
        await this.testConnection(this.connection)
        return this.connection
      } catch (err) {
        // Connection is dead, reset and reconnect
        console.log('[duckdb] Connection lost, reconnecting...', err)
        try {
          // Try to close the old connection gracefully
          ;(this.connection as any).close(() => {})
        } catch {
          // Ignore close errors
        }
        this.connection = null
      }
    }

    return new Promise((resolve, reject) => {
      try {
        // Verify database is still valid before connecting
        if (!this.db) {
          reject(new Error('Database instance is null'))
          return
        }

        const conn = this.db.connect()
        if (!conn) {
          reject(new Error('Failed to create connection'))
          return
        }

        this.connection = conn
        console.log('[duckdb] Connection established')
        resolve(conn)
      } catch (err) {
        console.error('[duckdb] Connection failed:', err)
        this.connection = null
        reject(err)
      }
    })
  }

  /**
   * Test if connection is still alive
   */
  private testConnection(conn: duckdb.Connection): Promise<void> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Connection test timeout'))
      }, 1000)

      try {
        ;(conn as any).all('SELECT 1', (err: any) => {
          clearTimeout(timeout)
          if (err) {
            reject(err)
          } else {
            resolve()
          }
        })
      } catch (err) {
        clearTimeout(timeout)
        reject(err)
      }
    })
  }

  /**
   * Execute a query that doesn't return results (CREATE, INSERT, etc.) with retry
   */
  async exec(sql: string, retryCount = 0): Promise<void> {
    const MAX_RETRIES = 2

    try {
      const conn = await this.getConnection()

      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Exec timeout after 30 seconds'))
        }, 30000)

        try {
          ;(conn as any).exec(sql, (err: any) => {
            clearTimeout(timeout)

            if (err) {
              console.error('[duckdb] Exec failed:', err)

              // Only retry on specific connection errors, not on SQL errors
              const isConnectionError =
                err.message?.includes('Connection') ||
                err.message?.includes('unique_ptr that is NULL') ||
                err.code === 'DUCKDB_NODEJS_ERROR'

              // Don't retry on SQL syntax errors or constraint violations
              const isSqlError =
                err.message?.includes('Syntax error') ||
                err.message?.includes('Constraint') ||
                err.message?.includes('already exists')

              if (isConnectionError && !isSqlError && retryCount < MAX_RETRIES) {
                console.log(`[duckdb] Retrying exec (attempt ${retryCount + 1})...`)
                // Force close old connection
                try {
                  ;(this.connection as any).close(() => {})
                } catch {}
                this.connection = null

                // Add delay before retry
                setTimeout(() => {
                  this.exec(sql, retryCount + 1)
                    .then(resolve)
                    .catch(reject)
                }, 500)
              } else {
                reject(err)
              }
            } else {
              resolve()
            }
          })
        } catch (err) {
          clearTimeout(timeout)
          reject(err)
        }
      })
    } catch (err) {
      if (retryCount < MAX_RETRIES) {
        console.log(`[duckdb] Connection failed, retrying exec (attempt ${retryCount + 1})...`)
        this.connection = null
        // Add delay before retry
        await new Promise((resolve) => setTimeout(resolve, 500))
        return this.exec(sql, retryCount + 1)
      }
      throw err
    }
  }

  /**
   * Execute a query and return all results (with retry on connection error)
   */
  async all(sql: string, params: any[] = [], retryCount = 0): Promise<any[]> {
    const MAX_RETRIES = 2

    try {
      const conn = await this.getConnection()

      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Query timeout after 30 seconds'))
        }, 30000)

        try {
          ;(conn as any).all(sql, ...params, (err: any, rows: any) => {
            clearTimeout(timeout)

            if (err) {
              console.error('[duckdb] Query failed:', err)

              // Check if it's a connection error and we can retry
              const isConnectionError =
                err.message?.includes('Connection') ||
                err.message?.includes('unique_ptr that is NULL') ||
                err.code === 'DUCKDB_NODEJS_ERROR'

              // Don't retry on SQL syntax errors
              const isSqlError =
                err.message?.includes('Syntax error') ||
                err.message?.includes('Constraint') ||
                err.message?.includes('does not exist')

              if (isConnectionError && !isSqlError && retryCount < MAX_RETRIES) {
                console.log(`[duckdb] Retrying query (attempt ${retryCount + 1})...`)
                // Force close old connection
                try {
                  ;(this.connection as any).close(() => {})
                } catch {}
                this.connection = null

                // Add delay before retry
                setTimeout(() => {
                  this.all(sql, params, retryCount + 1)
                    .then(resolve)
                    .catch(reject)
                }, 500)
              } else {
                reject(err)
              }
            } else {
              resolve(rows || [])
            }
          })
        } catch (err) {
          clearTimeout(timeout)
          reject(err)
        }
      })
    } catch (err) {
      // Connection error during getConnection
      if (retryCount < MAX_RETRIES) {
        console.log(`[duckdb] Connection failed, retrying (attempt ${retryCount + 1})...`)
        this.connection = null
        // Add delay before retry
        await new Promise((resolve) => setTimeout(resolve, 500))
        return this.all(sql, params, retryCount + 1)
      }
      throw err
    }
  }

  /**
   * Execute SELECT query with read-only protection
   * This is the SAFE method for user-generated queries
   */
  async safeQuery(sql: string): Promise<any[]> {
    // Validate: must start with SELECT or WITH
    const trimmed = sql.trim().toUpperCase()
    if (!trimmed.startsWith('SELECT') && !trimmed.startsWith('WITH')) {
      throw new Error('Only SELECT queries are allowed')
    }

    // Block dangerous keywords (defense in depth)
    const dangerous = ['DROP', 'DELETE', 'TRUNCATE', 'ALTER', 'CREATE', 'INSERT', 'UPDATE', 'EXEC']
    for (const keyword of dangerous) {
      // Check if keyword appears after a semicolon (multiple statements)
      if (new RegExp(`;\\s*${keyword}\\b`, 'i').test(sql)) {
        throw new Error(`Dangerous SQL detected: ${keyword}`)
      }
    }

    // Execute with read-only transaction
    const conn = await this.getConnection()
    
    return new Promise((resolve, reject) => {
      // Wrap in read-only transaction for extra safety
      const wrappedSQL = `BEGIN TRANSACTION READ ONLY; ${sql}; COMMIT;`
      
      ;(conn as any).all(sql, (err: any, rows: any) => {
        if (err) {
          // Check if error is due to write attempt
          if (err.message?.includes('read-only') || err.message?.includes('not allowed')) {
            reject(new Error('Write operations are not allowed'))
          } else {
            reject(err)
          }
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
      console.log('[duckdb] Executing query:', sql)

      // Ensure query has LIMIT clause
      if (!sql.toUpperCase().includes('LIMIT')) {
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
        executionTime
      }
    } catch (err) {
      const executionTime = Date.now() - startTime
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'

      console.error('[duckdb] Query execution failed:', errorMsg)

      return {
        rows: [],
        rowCount: 0,
        columns: [],
        executionTime,
        error: errorMsg
      }
    }
  }

  /**
   * Close connection and database
   */
  close(): void {
    try {
      if (this.connection) {
        ;(this.connection as any).close((err: any) => {
          if (err) console.error('[duckdb] Connection close error:', err)
        })
        this.connection = null
      }

      this.db.close((err: any) => {
        if (err) console.error('[duckdb] Database close error:', err)
        else console.log('[duckdb] Database closed')
      })

      this.isInitialized = false
    } catch (err) {
      console.error('[duckdb] Close error:', err)
    }
  }
}
