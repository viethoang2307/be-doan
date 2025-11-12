import type { Catalog } from "./gcs-catalog"
import type { DecomposedQuery } from "./decomposer"
import { JoinResolver } from "./join-resolver"

export interface SQLDraft {
  text: string
  tables: string[]
  selectedColumns: string[]
  warnings: string[]
}

export interface ChartMetadata {
  type: "line" | "bar" | "table" | "pie"
  xAxis?: string
  yAxes: string[]
}

export class SQLBuilder {
  catalog: Catalog
  joinResolver: JoinResolver

  constructor(catalog: Catalog) {
    this.catalog = catalog
    this.joinResolver = new JoinResolver(catalog)
  }

  buildSQL(plan: DecomposedQuery): SQLDraft {
    const warnings: string[] = []
    const selectedColumns: string[] = []

    try {
      // Build SELECT clause
      const selectClauses: string[] = []

      // Add dimensions
      for (const dim of plan.dimensions) {
        selectClauses.push(`  ${dim}`)
        selectedColumns.push(dim)
      }

      // Add metrics with aggregation
      for (const metricName of plan.metrics) {
        const metric = this.catalog.metrics.find((m) => m.name === metricName)
        if (!metric) {
          warnings.push(`Metric '${metricName}' not found in catalog`)
          continue
        }

        // Build aggregation expression
        const aggExpr = this._buildMetricExpression(metric.expr, metric.op)
        selectClauses.push(`  ${aggExpr} AS ${metricName}`)
        selectedColumns.push(metricName)
      }

      if (selectClauses.length === 0) {
        throw new Error("No valid columns or metrics selected")
      }

      // Build WHERE clause
      const whereClauses: string[] = []

      if (plan.timeFilter) {
        whereClauses.push(`${plan.timeFilter.column} BETWEEN '${plan.timeFilter.start}' AND '${plan.timeFilter.end}'`)
      }

      for (const filter of plan.filters) {
        whereClauses.push(`${filter.column} ${filter.operator} '${filter.value}'`)
      }

      // Determine required tables and JOINs
      const allColumns = [...plan.dimensions, ...plan.metrics.map(m => {
        const metric = this.catalog.metrics.find(met => met.name === m)
        return metric?.expr || m
      })]
      
      const requiredTables = this.joinResolver.getRequiredTables(allColumns)
      const joins = this.joinResolver.findJoinPath(requiredTables)
      
      if (joins.length > 0) {
        warnings.push(`Query requires ${joins.length} JOIN(s)`)
      }

      // Build GROUP BY clause
      const groupByClauses = plan.dimensions.length > 0 ? plan.dimensions : []

      // Build ORDER BY clause
      let orderByClause = ""
      if (plan.orderBy) {
        orderByClause = `ORDER BY ${plan.orderBy.column} ${plan.orderBy.direction}`
      }

      // Assemble SQL
      const fromClause = requiredTables.length > 0 ? requiredTables[0] : this.catalog.defaultView
      let sql = `SELECT\n${selectClauses.join(",\n")}\nFROM ${fromClause}`
      
      // Add JOINs
      if (joins.length > 0) {
        sql += `\n${this.joinResolver.buildJoinClause(joins)}`
      }

      if (whereClauses.length > 0) {
        sql += `\nWHERE ${whereClauses.join(" AND ")}`
      }

      if (groupByClauses.length > 0) {
        sql += `\nGROUP BY ${groupByClauses.map((_, i) => i + 1).join(", ")}`
      }

      if (orderByClause) {
        sql += `\n${orderByClause}`
      }

      sql += `\nLIMIT ${Math.min(plan.limit, 1000)};`

      return {
        text: sql,
        tables: [this.catalog.defaultView],
        selectedColumns,
        warnings,
      }
    } catch (err) {
      return {
        text: "",
        tables: [],
        selectedColumns: [],
        warnings: [`SQL generation failed: ${err instanceof Error ? err.message : "Unknown error"}`],
      }
    }
  }

  suggestChartType(plan: DecomposedQuery, selectedColumns: string[]): ChartMetadata {
    const metricCount = plan.metrics.length
    const dimensionCount = plan.dimensions.length

    // Simple heuristics for chart type
    if (dimensionCount === 0 && metricCount === 1) {
      return {
        type: "table",
        yAxes: plan.metrics,
      }
    }

    if (dimensionCount === 1 && (plan.dimensions[0].includes("date") || plan.dimensions[0].includes("month"))) {
      return {
        type: "line",
        xAxis: plan.dimensions[0],
        yAxes: plan.metrics,
      }
    }

    if (dimensionCount === 1 && metricCount <= 2) {
      return {
        type: "bar",
        xAxis: plan.dimensions[0],
        yAxes: plan.metrics,
      }
    }

    if (dimensionCount === 1 && metricCount === 1) {
      return {
        type: "pie",
        xAxis: plan.dimensions[0],
        yAxes: plan.metrics,
      }
    }

    return {
      type: "table",
      yAxes: plan.metrics,
    }
  }

  private _buildMetricExpression(expr: string, op: string): string {
    const ops: { [key: string]: string } = {
      sum: "SUM",
      avg: "AVG",
      count: "COUNT",
      min: "MIN",
      max: "MAX",
    }

    const opFunc = ops[op.toLowerCase()] || "SUM"
    return `${opFunc}(${expr})`
  }
}
