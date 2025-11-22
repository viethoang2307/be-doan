/**
 * Data Cleaning Functions using DuckDB
 * 
 * These functions clean CSV data before storing to GCS
 */

import { DuckDBExecutor } from "../database/duckdb-executor"

export interface CleaningOptions {
  removeDuplicates?: boolean
  trimWhitespace?: boolean
  handleMissingValues?: "remove" | "fill" | "keep"
  fixDataTypes?: boolean
  removeOutliers?: boolean
  standardizeText?: boolean
}

export interface CleaningResult {
  success: boolean
  originalRowCount: number
  cleanedRowCount: number
  rowsRemoved: number
  issues: CleaningIssue[]
  cleanedTableName: string
}

export interface CleaningIssue {
  type: string
  column?: string
  count: number
  action: string
}

export class DataCleaner {
  private executor: DuckDBExecutor

  constructor(executor: DuckDBExecutor) {
    this.executor = executor
  }

  /**
   * Main cleaning function
   */
  async cleanData(
    sourceTable: string,
    options: CleaningOptions = {}
  ): Promise<CleaningResult> {
    const issues: CleaningIssue[] = []

    // Get original row count
    const originalCount = await this.getRowCount(sourceTable)

    // Create working table
    let currentTable = sourceTable
    const timestamp = Date.now()
    let stepNumber = 0

    // Step 1: Remove completely empty rows
    if (options.handleMissingValues !== "keep") {
      const nextTable = `clean_${timestamp}_${++stepNumber}`
      const removed = await this.removeEmptyRows(currentTable, nextTable)
      if (removed > 0) {
        issues.push({
          type: "empty_rows",
          count: removed,
          action: "removed",
        })
      }
      currentTable = nextTable
    }

    // Step 2: Trim whitespace
    if (options.trimWhitespace !== false) {
      const nextTable = `clean_${timestamp}_${++stepNumber}`
      await this.trimWhitespace(currentTable, nextTable)
      issues.push({
        type: "whitespace",
        count: 0,
        action: "trimmed all text columns",
      })
      currentTable = nextTable
    }

    // Step 3: Fix data types
    if (options.fixDataTypes !== false) {
      const nextTable = `clean_${timestamp}_${++stepNumber}`
      const fixed = await this.fixDataTypes(currentTable, nextTable)
      if (fixed.length > 0) {
        fixed.forEach((f) => issues.push(f))
      }
      currentTable = nextTable
    }

    // Step 4: Handle missing values
    if (options.handleMissingValues === "remove") {
      const nextTable = `clean_${timestamp}_${++stepNumber}`
      const removed = await this.removeRowsWithNulls(currentTable, nextTable)
      if (removed > 0) {
        issues.push({
          type: "missing_values",
          count: removed,
          action: "removed rows with nulls",
        })
      }
      currentTable = nextTable
    } else if (options.handleMissingValues === "fill") {
      const nextTable = `clean_step_${++stepNumber}`
      await this.fillMissingValues(currentTable, nextTable)
      issues.push({
        type: "missing_values",
        count: 0,
        action: "filled with defaults",
      })
      currentTable = nextTable
    }

    // Step 5: Remove duplicates
    if (options.removeDuplicates !== false) {
      const nextTable = `clean_${timestamp}_${++stepNumber}`
      const removed = await this.removeDuplicates(currentTable, nextTable)
      if (removed > 0) {
        issues.push({
          type: "duplicates",
          count: removed,
          action: "removed",
        })
      }
      currentTable = nextTable
    }

    // Step 6: Standardize text
    if (options.standardizeText) {
      const nextTable = `clean_${timestamp}_${++stepNumber}`
      await this.standardizeText(currentTable, nextTable)
      issues.push({
        type: "text_standardization",
        count: 0,
        action: "standardized text columns",
      })
      currentTable = nextTable
    }

    // Get final row count
    const cleanedCount = await this.getRowCount(currentTable)

    return {
      success: true,
      originalRowCount: originalCount,
      cleanedRowCount: cleanedCount,
      rowsRemoved: originalCount - cleanedCount,
      issues,
      cleanedTableName: currentTable,
    }
  }

  /**
   * Get row count of a table
   */
  private async getRowCount(tableName: string): Promise<number> {
    const result = await this.executor.all(`SELECT COUNT(*) as count FROM ${tableName}`)
    return Number(result[0].count)
  }

  /**
   * Remove completely empty rows
   */
  private async removeEmptyRows(sourceTable: string, targetTable: string): Promise<number> {
    const beforeCount = await this.getRowCount(sourceTable)

    // Get all columns
    const columns = await this.executor.all(`DESCRIBE ${sourceTable}`)
    const columnNames = columns.map((c: any) => c.column_name)

    // Create condition: at least one column is not null
    const conditions = columnNames.map((col) => `${col} IS NOT NULL`).join(" OR ")

    await this.executor.exec(`
      CREATE TABLE ${targetTable} AS
      SELECT * FROM ${sourceTable}
      WHERE ${conditions};
    `)

    const afterCount = await this.getRowCount(targetTable)
    return beforeCount - afterCount
  }

  /**
   * Trim whitespace from all text columns
   */
  private async trimWhitespace(sourceTable: string, targetTable: string): Promise<void> {
    const columns = await this.executor.all(`DESCRIBE ${sourceTable}`)

    const selectClauses = columns.map((col: any) => {
      const colName = col.column_name
      const colType = col.column_type.toUpperCase()

      // Trim text columns
      if (colType.includes("VARCHAR") || colType.includes("TEXT")) {
        return `TRIM(${colName}) as ${colName}`
      }
      return colName
    })

    await this.executor.exec(`
      CREATE TABLE ${targetTable} AS
      SELECT ${selectClauses.join(", ")}
      FROM ${sourceTable};
    `)
  }

  /**
   * Fix data types (convert strings to proper types)
   */
  private async fixDataTypes(
    sourceTable: string,
    targetTable: string
  ): Promise<CleaningIssue[]> {
    const issues: CleaningIssue[] = []
    const columns = await this.executor.all(`DESCRIBE ${sourceTable}`)

    const selectClauses = columns.map((col: any) => {
      const colName = col.column_name
      const colType = col.column_type.toUpperCase()

      // Try to detect and fix numeric columns stored as VARCHAR
      if (colType.includes("VARCHAR")) {
        // Check if column looks like numbers
        // For now, just return as-is
        // TODO: Add smart type detection
      }

      return colName
    })

    await this.executor.exec(`
      CREATE TABLE ${targetTable} AS
      SELECT ${selectClauses.join(", ")}
      FROM ${sourceTable};
    `)

    return issues
  }

  /**
   * Remove rows with any NULL values
   */
  private async removeRowsWithNulls(
    sourceTable: string,
    targetTable: string
  ): Promise<number> {
    const beforeCount = await this.getRowCount(sourceTable)

    const columns = await this.executor.all(`DESCRIBE ${sourceTable}`)
    const columnNames = columns.map((c: any) => c.column_name)

    // Create condition: all columns must not be null
    const conditions = columnNames.map((col) => `${col} IS NOT NULL`).join(" AND ")

    await this.executor.exec(`
      CREATE TABLE ${targetTable} AS
      SELECT * FROM ${sourceTable}
      WHERE ${conditions};
    `)

    const afterCount = await this.getRowCount(targetTable)
    return beforeCount - afterCount
  }

  /**
   * Fill missing values with defaults
   */
  private async fillMissingValues(sourceTable: string, targetTable: string): Promise<void> {
    const columns = await this.executor.all(`DESCRIBE ${sourceTable}`)

    const selectClauses = columns.map((col: any) => {
      const colName = col.column_name
      const colType = col.column_type.toUpperCase()

      // Fill with appropriate defaults
      if (colType.includes("INTEGER") || colType.includes("BIGINT")) {
        return `COALESCE(${colName}, 0) as ${colName}`
      } else if (colType.includes("DOUBLE") || colType.includes("DECIMAL")) {
        return `COALESCE(${colName}, 0.0) as ${colName}`
      } else if (colType.includes("VARCHAR") || colType.includes("TEXT")) {
        return `COALESCE(${colName}, '') as ${colName}`
      } else if (colType.includes("BOOLEAN")) {
        return `COALESCE(${colName}, false) as ${colName}`
      }

      return colName
    })

    await this.executor.exec(`
      CREATE TABLE ${targetTable} AS
      SELECT ${selectClauses.join(", ")}
      FROM ${sourceTable};
    `)
  }

  /**
   * Remove duplicate rows
   */
  private async removeDuplicates(sourceTable: string, targetTable: string): Promise<number> {
    const beforeCount = await this.getRowCount(sourceTable)

    await this.executor.exec(`
      CREATE TABLE ${targetTable} AS
      SELECT DISTINCT * FROM ${sourceTable};
    `)

    const afterCount = await this.getRowCount(targetTable)
    return beforeCount - afterCount
  }

  /**
   * Standardize text (uppercase, lowercase, etc.)
   */
  private async standardizeText(sourceTable: string, targetTable: string): Promise<void> {
    const columns = await this.executor.all(`DESCRIBE ${sourceTable}`)

    const selectClauses = columns.map((col: any) => {
      const colName = col.column_name
      const colType = col.column_type.toUpperCase()

      // Standardize text columns
      if (colType.includes("VARCHAR") || colType.includes("TEXT")) {
        // Check column name to decide standardization
        if (colName.toLowerCase().includes("email")) {
          return `LOWER(${colName}) as ${colName}`
        } else if (
          colName.toLowerCase().includes("status") ||
          colName.toLowerCase().includes("code")
        ) {
          return `UPPER(${colName}) as ${colName}`
        } else if (colName.toLowerCase().includes("name")) {
          // Title case for names - DuckDB compatible
          return `CONCAT(UPPER(LEFT(${colName}, 1)), LOWER(SUBSTRING(${colName}, 2))) as ${colName}`
        }
      }

      return colName
    })

    await this.executor.exec(`
      CREATE TABLE ${targetTable} AS
      SELECT ${selectClauses.join(", ")}
      FROM ${sourceTable};
    `)
  }

  /**
   * Export cleaned data to CSV
   */
  async exportToCSV(tableName: string, outputPath: string): Promise<void> {
    await this.executor.exec(`
      COPY ${tableName} TO '${outputPath}' (HEADER, DELIMITER ',');
    `)
  }

  /**
   * Export cleaned data to Parquet
   */
  async exportToParquet(tableName: string, outputPath: string): Promise<void> {
    await this.executor.exec(`
      COPY ${tableName} TO '${outputPath}' (FORMAT PARQUET);
    `)
  }
}
