/**
 * SQL Guard Service
 * Bảo vệ hệ thống khỏi SQL Injection
 * 
 * Strategy: Database-level protection + Basic validation
 * - DuckDB chạy ở read-only mode cho queries
 * - Chỉ validate cơ bản để reject rõ ràng malicious
 */

export interface SQLValidationResult {
  isValid: boolean
  sanitizedSQL?: string
  error?: string
}

/**
 * Basic SQL validation
 * Không cần phức tạp vì DuckDB đã chạy read-only mode
 */
export function validateSQL(sql: string, allowedTables: string[] = []): SQLValidationResult {
  if (!sql || typeof sql !== 'string') {
    return { isValid: false, error: 'SQL query is empty' }
  }

  // Clean up markdown
  let cleanSQL = sql.trim()
  if (cleanSQL.startsWith('```')) {
    cleanSQL = cleanSQL.replace(/```sql\n?/gi, '').replace(/```\n?/g, '').trim()
  }

  if (!cleanSQL) {
    return { isValid: false, error: 'SQL query is empty' }
  }

  // Must start with SELECT or WITH
  const upperSQL = cleanSQL.toUpperCase().trim()
  if (!upperSQL.startsWith('SELECT') && !upperSQL.startsWith('WITH')) {
    return { isValid: false, error: 'Only SELECT queries are allowed' }
  }

  // Block obvious dangerous patterns (defense in depth)
  const dangerousPatterns = [
    /;\s*(DROP|DELETE|TRUNCATE|ALTER|CREATE|INSERT|UPDATE)/i,
    /UNION\s+ALL\s+SELECT/i,
    /UNION\s+SELECT/i,
    /INTO\s+OUTFILE/i,
    /INTO\s+DUMPFILE/i,
    /LOAD_FILE\s*\(/i,
  ]

  for (const pattern of dangerousPatterns) {
    if (pattern.test(cleanSQL)) {
      return { isValid: false, error: 'Dangerous SQL pattern detected' }
    }
  }

  // Check table access if specified
  if (allowedTables.length > 0) {
    const tablePattern = /\bFROM\s+["'`]?(\w+)["'`]?/gi
    const joinPattern = /\bJOIN\s+["'`]?(\w+)["'`]?/gi
    
    const allowedLower = allowedTables.map(t => t.toLowerCase())
    let match

    while ((match = tablePattern.exec(cleanSQL)) !== null) {
      const table = match[1].toLowerCase()
      if (!allowedLower.includes(table)) {
        return { isValid: false, error: `Access to table '${match[1]}' not allowed` }
      }
    }

    while ((match = joinPattern.exec(cleanSQL)) !== null) {
      const table = match[1].toLowerCase()
      if (!allowedLower.includes(table)) {
        return { isValid: false, error: `Access to table '${match[1]}' not allowed` }
      }
    }
  }

  return { isValid: true, sanitizedSQL: cleanSQL }
}

export function isSQLSafe(sql: string): boolean {
  return validateSQL(sql).isValid
}

export function sanitizeValue(value: string): string {
  if (typeof value !== 'string') return String(value)
  return value.replace(/'/g, "''")
}
