  import type { DuckDBExecutor, SQLiteExecutor } from "../database"
  import type { DatabaseSchema } from "../schema"

  // AI Chatbot Session
  export interface ChatbotSession {
    datasetId: string
    schema: DatabaseSchema
    executor: DuckDBExecutor | SQLiteExecutor
    conversationHistory: Array<{ role: "user" | "assistant"; content: string }>
    ready: boolean
  }

  export interface SessionState {
    datasetId: string
    schema: DatabaseSchema
    executor: SQLiteExecutor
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
    explanation?: string
    confidence?: number
  }

  // Legacy - not used in AI service
  export interface QueryPlan {
    metrics?: any[]
    dimensions?: any[]
    filters?: any[]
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
