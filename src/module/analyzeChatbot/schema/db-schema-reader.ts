import type { DuckDBExecutor } from "../database/duckdb-executor"
import type { SQLiteExecutor } from "../database/sqlite-executor"

type DatabaseExecutor = DuckDBExecutor | SQLiteExecutor

export interface Column {
  name: string
  type: string
  nullable: boolean
  isPrimary?: boolean
}

export interface Table {
  name: string
  columns: Column[]
  rowCount?: number
}

export interface DatabaseSchema {
  tables: Table[]
  timestamp: number
}

let schemaCache: DatabaseSchema | null = null
let cacheExpiry = 0
const CACHE_DURATION = 1000 * 60 * 5 // 5 minutes

/**
 * Read database schema from database
 */
export async function readDatabaseSchema(executor: DatabaseExecutor): Promise<DatabaseSchema> {
  // Return cached schema if still valid
  if (schemaCache && Date.now() < cacheExpiry) {
    console.log("[v0] Using cached database schema")
    return schemaCache
  }

  console.log("[v0] Reading database schema...")
  const tables: Table[] = []

  try {
    // Ensure executor is initialized
    await executor.initialize()

    // Detect database type and use appropriate query
    let tableResult: any[]
    
    try {
      // Try DuckDB/PostgreSQL style (information_schema)
      tableResult = await executor.all(`
        SELECT table_schema, table_name 
        FROM information_schema.tables 
        WHERE table_schema NOT IN ('information_schema', 'pg_catalog')
        ORDER BY table_schema, table_name
      `)
      console.log("[v0] Using DuckDB/PostgreSQL schema query")
    } catch (err) {
      // Fallback to SQLite style (sqlite_master)
      console.log("[v0] Fallback to SQLite schema query")
      tableResult = await executor.all(`
        SELECT name as table_name, 'main' as table_schema
        FROM sqlite_master 
        WHERE type='table' AND name NOT LIKE 'sqlite_%'
        ORDER BY name
      `)
    }

    for (const tableRow of tableResult) {
      const tableName = tableRow.table_name
      console.log(`[v0] Processing table: ${tableName}`)

      // Query columns for this table
      let columnResult: any[]
      
      try {
        // Try DuckDB/PostgreSQL style
        columnResult = await executor.all(
          `
          SELECT 
            column_name,
            data_type,
            is_nullable,
            ordinal_position
          FROM information_schema.columns
          WHERE table_name = ?
          ORDER BY ordinal_position
        `,
          [tableName],
        )
      } catch (err) {
        // Fallback to SQLite style (suppress error log as this is expected)
        const pragmaResult = await executor.all(`PRAGMA table_info(${tableName})`)
        columnResult = pragmaResult.map((col: any) => ({
          column_name: col.name,
          data_type: col.type,
          is_nullable: col.notnull === 0 ? "YES" : "NO",
          ordinal_position: col.cid
        }))
      }

      const columns: Column[] = columnResult.map((col: any) => ({
        name: col.column_name,
        type: col.data_type,
        nullable: col.is_nullable === "YES",
      }))

      // Get row count
      let rowCount = 0
      try {
        const countResult = await executor.all(`SELECT COUNT(*) as cnt FROM ${tableName}`)
        rowCount = countResult[0]?.cnt || 0
      } catch (e) {
        console.log(`[v0] Could not get row count for ${tableName}`)
      }

      tables.push({
        name: tableName,
        columns,
        rowCount,
      })

      console.log(`[v0] Table ${tableName}: ${columns.length} columns, ${rowCount} rows`)
    }

    const schema: DatabaseSchema = {
      tables,
      timestamp: Date.now(),
    }

    // Cache the schema
    schemaCache = schema
    cacheExpiry = Date.now() + CACHE_DURATION

    console.log(`[v0] Database schema loaded: ${tables.length} tables`)
    return schema
  } catch (error) {
    console.error("[v0] Error reading database schema:", error)
    throw new Error(`Failed to read database schema: ${error instanceof Error ? error.message : String(error)}`)
  }
}

/**
 * Convert DatabaseSchema to Catalog format for decomposer
 */
export function schemaToCatalog(schema: DatabaseSchema) {
  const metrics: Record<string, any> = {}
  const dimensions: Record<string, any> = {}

  for (const table of schema.tables) {
    for (const col of table.columns) {
      const fullName = `${table.name}.${col.name}`
      const isNumeric = ["BIGINT", "INTEGER", "DOUBLE", "FLOAT", "DECIMAL"].includes(col.type.toUpperCase())
      const isDate = ["DATE", "TIMESTAMP", "DATETIME"].includes(col.type.toUpperCase())

      const colInfo = {
        table: table.name,
        type: col.type,
        synonyms: [col.name],
      }

      if (isNumeric) {
        // Numeric columns can be metrics
        metrics[fullName] = colInfo
      } else if (isDate) {
        // Date columns are dimensions
        dimensions[fullName] = colInfo
      } else {
        // String/other columns are dimensions
        dimensions[fullName] = colInfo
      }
    }
  }

  return {
    tables: schema.tables.map((t) => t.name),
    metrics,
    dimensions,
    defaultView: `SELECT * FROM ${schema.tables[0]?.name || "data"}`,
  }
}

/**
 * Print schema in human-readable format
 */
export function printSchema(schema: DatabaseSchema): string {
  let output = "\n📊 DATABASE SCHEMA\n"
  output += "=".repeat(60) + "\n\n"

  for (const table of schema.tables) {
    output += `📋 Table: ${table.name} (${table.rowCount} rows)\n`
    output += "─".repeat(40) + "\n"

    for (const col of table.columns) {
      const nullable = col.nullable ? "(nullable)" : ""
      output += `  • ${col.name}: ${col.type} ${nullable}\n`
    }

    output += "\n"
  }

  return output
}
