import type { Catalog } from "./gcs-catalog"
import type { SemanticIndex } from "./semantic-index"
import { Decomposer } from "./decomposer"
import { SQLBuilder, type SQLDraft, type ChartMetadata } from "./sql-builder"
import { SQLValidator } from "./validator"
import type { DuckDBExecutor, QueryResult } from "./duckdb-executor"

export interface NL2SQLRequest {
  datasetId: string
  message: string
  userId?: string
}

export interface NL2SQLResponse {
  status: "success" | "clarification" | "error"
  sql?: SQLDraft
  chart?: ChartMetadata
  result?: QueryResult
  choices?: Array<{ id: string; type: string; confidence: number }>
  cautions: string[]
  error?: string
}

export class NL2SQLEngine {
  catalog: Catalog
  semanticIndex: SemanticIndex
  decomposer: Decomposer
  sqlBuilder: SQLBuilder
  validator: SQLValidator
  executor: DuckDBExecutor

  constructor(catalog: Catalog, index: SemanticIndex, executor: DuckDBExecutor) {
    this.catalog = catalog
    this.semanticIndex = index
    this.decomposer = new Decomposer(catalog, index)
    this.sqlBuilder = new SQLBuilder(catalog)
    this.validator = new SQLValidator(catalog)
    this.executor = executor
  }

  async process(request: NL2SQLRequest): Promise<NL2SQLResponse> {
    const cautions: string[] = []

    try {
      console.log(`[nl2sql-engine] Processing: "${request.message}"`)

      // Step 1: Decompose natural language to structured query plan
      const decompositionResult = await this.decomposer.decompose(request.message)

      if (decompositionResult.status === "error") {
        return {
          status: "error",
          cautions,
          error: decompositionResult.error || "Failed to understand query",
        }
      }

      if (decompositionResult.status === "needs_clarification") {
        return {
          status: "clarification",
          choices: decompositionResult.choices,
          cautions,
        }
      }

      const plan = decompositionResult.plan!

      // Step 2: Generate SQL
      const sqlDraft = this.sqlBuilder.buildSQL(plan)
      if (sqlDraft.warnings.length > 0) {
        cautions.push(...sqlDraft.warnings)
      }

      // Step 3: Validate SQL
      const validationResult = this.validator.validateSQLSafety(sqlDraft.text)
      if (!validationResult.isValid) {
        return {
          status: "error",
          cautions,
          error: `SQL validation failed: ${validationResult.errors.join("; ")}`,
        }
      }

      if (validationResult.warnings.length > 0) {
        cautions.push(...validationResult.warnings)
      }

      // Step 4: Execute query
      const result = await this.executor.executeQuery(sqlDraft.text)
      if (result.error) {
        cautions.push(result.error)
      }

      // Step 5: Suggest chart type
      const chart = this.sqlBuilder.suggestChartType(plan, sqlDraft.selectedColumns)

      return {
        status: "success",
        sql: sqlDraft,
        chart,
        result,
        cautions,
      }
    } catch (err) {
      console.error("[nl2sql-engine] Process error:", err)
      return {
        status: "error",
        cautions,
        error: `Engine error: ${err instanceof Error ? err.message : "Unknown error"}`,
      }
    }
  }
}
