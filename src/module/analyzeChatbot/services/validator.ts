import type { Catalog } from "./gcs-catalog"

export interface ValidationResult {
  isValid: boolean
  errors: string[]
  warnings: string[]
}

const DANGEROUS_KEYWORDS = [
  "DROP",
  "DELETE",
  "INSERT",
  "UPDATE",
  "ALTER",
  "TRUNCATE",
  "EXEC",
  "EXECUTE",
  "SCRIPT",
  "GRANT",
  "REVOKE",
]

const ALLOWED_KEYWORDS = ["SELECT", "FROM", "WHERE", "GROUP", "ORDER", "LIMIT", "AND", "OR"]

export class SQLValidator {
  catalog: Catalog

  constructor(catalog: Catalog) {
    this.catalog = catalog
  }

  validateSQLSafety(sql: string): ValidationResult {
    const errors: string[] = []
    const warnings: string[] = []

    // Check for dangerous keywords
    const upperSql = sql.toUpperCase()
    for (const keyword of DANGEROUS_KEYWORDS) {
      if (upperSql.includes(keyword)) {
        errors.push(`Dangerous SQL operation detected: ${keyword}`)
      }
    }

    // Check for common SQL injection patterns
    const injectionPatterns = [
      /['"];[\s]*-{2}/,
      /['"];[\s]*\/\*/,
      /['"];[\s]*(OR|AND)[\s]+'?'?=/,
      /;[\s]*(DROP|DELETE|INSERT|UPDATE)/,
    ]

    for (const pattern of injectionPatterns) {
      if (pattern.test(sql)) {
        errors.push("Potential SQL injection detected")
      }
    }

    // Validate against catalog
    const catalogErrors = this.validateAgainstCatalog(sql)
    errors.push(...catalogErrors)

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    }
  }

  validateAgainstCatalog(sql: string): string[] {
    const errors: string[] = []

    // Extract all identifiers from SQL (simplified)
    const identifierPattern = /(?:FROM|WHERE|GROUP\s+BY|ORDER\s+BY)\s+(\w+)/gi
    const matches = sql.matchAll(identifierPattern)

    const catalogItems = new Set<string>()
    this.catalog.tables.forEach((t) => {
      catalogItems.add(t.name)
      t.columns.forEach((c) => catalogItems.add(c.name))
    })
    this.catalog.metrics.forEach((m) => catalogItems.add(m.name))

    for (const match of matches) {
      const identifier = match[1]
      if (!catalogItems.has(identifier) && identifier.toUpperCase() !== "BY") {
        errors.push(`Unknown identifier: ${identifier}`)
      }
    }

    return errors
  }

  validateQueryExecution(sql: string, maxRows = 1000): ValidationResult {
    const safetyCheck = this.validateSQLSafety(sql)
    if (!safetyCheck.isValid) {
      return safetyCheck
    }

    // Check LIMIT clause
    if (!sql.toUpperCase().includes("LIMIT")) {
      return {
        isValid: false,
        errors: ["Query must have a LIMIT clause (max 1000 rows)"],
        warnings: [],
      }
    }

    return {
      isValid: true,
      errors: [],
      warnings: [],
    }
  }
}
