  import type { Catalog } from "../services/gcs-catalog"
  import type { Decomposer } from "../services/decomposer"
  import type { SQLBuilder } from "../services/sql-builder"
  import type { SQLValidator } from "../services/validator"
  import type { DuckDBExecutor } from "../services/duckdb-executor"
  import type { SQLiteExecutor } from "../services/sqlite-executor"
  import type { DatabaseSchema } from "../services/db-schema-reader"

  export interface ChatbotSession {
    datasetId: string
    catalog: Catalog
    decomposer: Decomposer
    sqlBuilder: SQLBuilder
    validator: SQLValidator
    executor: DuckDBExecutor
    insights: any
    ready: boolean
    initTime: number
  }

  export interface SessionState {
    catalog: Catalog
    decomposer: Decomposer
    sqlBuilder: SQLBuilder
    executor: SQLiteExecutor
    schema: DatabaseSchema
  }

  export interface QueryRequest {
    query: string
    datasetId?: string
    userId?: string
  }

  export interface QueryResponse {
    status: "success" | "error" | "clarification"
    query: string
    sql?: string
    plan?: QueryPlan
    results?: QueryResults
    warnings?: string[]
    error?: string
    choices?: any[]
    message?: string
  }

  export interface QueryPlan {
    metrics: any[]
    dimensions: any[]
    filters: any[]
    timeFilter?: any
    orderBy?: any
    limit?: number
  }

  export interface QueryResults {
    rows: any[]
    rowCount: number
    columns: string[]
    executionTime: number
  }

  export interface SchemaResponse {
    tables: TableInfo[]
    metrics: MetricInfo[]
    summary: SchemaSummary
  }

  export interface TableInfo {
    name: string
    rowCount?: number
    columns: ColumnInfo[]
  }

  export interface ColumnInfo {
    name: string
    type: string
    nullable?: boolean
  }

  export interface MetricInfo {
    name: string
    operation: string
    description: string
  }

  export interface SchemaSummary {
    totalTables: number
    totalColumns: number
    totalMetrics: number
    loadedAt: string
  }

  export interface ExamplesResponse {
    examples: ExampleCategory[]
    metrics: string[]
    tables: string[]
  }

  export interface ExampleCategory {
    category: string
    queries: string[]
  }
