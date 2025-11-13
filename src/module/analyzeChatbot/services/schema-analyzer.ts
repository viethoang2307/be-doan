// Schema Analyzer - Automatically understand database structure
import type { Database } from "duckdb"
import type { Catalog, Column, Metric } from "./gcs-catalog"

export interface AnalyzedSchema {
  catalog: Catalog
  insights: SchemaInsights
  suggestions: string[]
}

export interface SchemaInsights {
  totalTables: number
  totalColumns: number
  detectedMetrics: string[]
  detectedDimensions: string[]
  detectedDateColumns: string[]
  detectedForeignKeys: Array<{ from: string; to: string }>
  commonPatterns: string[]
}

export class SchemaAnalyzer {
  private db: Database

  constructor(db: Database) {
    this.db = db
  }

  /**
   * Analyze database and generate intelligent catalog
   */
  async analyzeAndBuildCatalog(datasetId: string): Promise<AnalyzedSchema> {
    console.log(`[schema-analyzer] Analyzing database for ${datasetId}...`)

    // Step 1: Read raw schema
    const tables = await this.readTables()
    
    // Step 2: Detect column types and purposes
    const analyzedTables = tables.map(table => ({
      name: table.name,
      columns: table.columns.map(col => this.enrichColumn(col, table.name))
    }))

    // Step 3: Auto-detect metrics
    const metrics = this.detectMetrics(analyzedTables)

    // Step 4: Detect relationships
    const foreignKeys = this.detectForeignKeys(analyzedTables)

    // Step 5: Generate insights
    const insights = this.generateInsights(analyzedTables, metrics, foreignKeys)

    // Step 6: Build catalog
    const catalog: Catalog = {
      datasetId,
      defaultView: tables[0]?.name || "data",
      tables: analyzedTables,
      metrics,
      sources: []
    }

    const suggestions = this.generateSuggestions(insights)

    console.log(`[schema-analyzer] Analysis complete!`)
    console.log(`   Tables: ${insights.totalTables}`)
    console.log(`   Columns: ${insights.totalColumns}`)
    console.log(`   Metrics: ${insights.detectedMetrics.length}`)
    console.log(`   Foreign Keys: ${insights.detectedForeignKeys.length}`)

    return { catalog, insights, suggestions }
  }

  /**
   * Enrich column with intelligent synonyms
   */
  private enrichColumn(col: any, tableName: string): Column {
    const synonyms = this.generateSynonyms(col.name, col.dataType, tableName)
    
    return {
      name: col.name,
      dataType: col.dataType,
      synonyms,
      description: this.generateDescription(col.name, col.dataType)
    }
  }

  /**
   * Generate intelligent synonyms for a column using SynonymGenerator
   */
  private generateSynonyms(columnName: string, dataType: string, tableName: string): string[] {
    // Use advanced synonym generator
    const { SynonymGenerator } = require('./synonym-generator')
    return SynonymGenerator.generate(columnName, dataType, tableName)
  }

  /* Old implementation - removed for now
  private generateSynonymsOld(columnName: string, dataType: string, tableName: string): string[] {
    const synonyms: string[] = [columnName]
    
    // Remove underscores and add variations
    const withoutUnderscore = columnName.replace(/_/g, ' ')
    if (withoutUnderscore !== columnName) {
      synonyms.push(withoutUnderscore)
    }

    // Common patterns
    const patterns: Record<string, string[]> = {
      // IDs
      'id': ['mã', 'id', 'identifier', 'code'],
      'customer_id': ['id khách hàng', 'mã khách', 'customer id', 'khách hàng'],
      'product_id': ['id sản phẩm', 'mã sp', 'product id', 'sản phẩm'],
      'order_id': ['id đơn hàng', 'mã đơn', 'order id', 'đơn hàng'],
      
      // Names
      'name': ['tên', 'họ tên', 'name'],
      'customer_name': ['tên khách hàng', 'tên khách', 'customer name'],
      'product_name': ['tên sản phẩm', 'tên sp', 'product name'],
      
      // Amounts
      'amount': ['số tiền', 'tiền', 'amount', 'giá trị'],
      'total_amount': ['tổng tiền', 'tổng số tiền', 'total amount', 'giá trị đơn hàng'],
      'price': ['giá', 'giá bán', 'price', 'đơn giá'],
      'unit_price': ['đơn giá', 'giá đơn vị', 'unit price'],
      
      // Dates
      'date': ['ngày', 'date', 'thời gian'],
      'created_at': ['ngày tạo', 'ngày đăng ký', 'created date'],
      'order_date': ['ngày đặt', 'ngày order', 'order date', 'ngày đặt hàng'],
      'updated_at': ['ngày cập nhật', 'updated date'],
      
      // Status
      'status': ['trạng thái', 'tình trạng', 'status'],
      
      // Quantities
      'quantity': ['số lượng', 'quantity', 'qty'],
      'stock': ['tồn kho', 'hàng tồn', 'inventory', 'stock'],
      
      // Contact
      'email': ['email', 'địa chỉ email', 'email address'],
      'phone': ['số điện thoại', 'điện thoại', 'phone', 'sdt'],
      
      // Location
      'country': ['quốc gia', 'nước', 'country'],
      'city': ['thành phố', 'city'],
      'address': ['địa chỉ', 'address'],
      
      // Category
      'category': ['danh mục', 'loại', 'category', 'nhóm'],
      'type': ['loại', 'type', 'kiểu'],
    }

    // Check exact match
    if (patterns[columnName]) {
      synonyms.push(...patterns[columnName])
    }

    // Check partial match
    for (const [pattern, syns] of Object.entries(patterns)) {
      if (columnName.includes(pattern) && !patterns[columnName]) {
        synonyms.push(...syns)
      }
    }

    // Add table context
    if (tableName && !columnName.includes(tableName)) {
      synonyms.push(`${tableName} ${withoutUnderscore}`)
    }

    // Remove duplicates
    return [...new Set(synonyms)]
  }
  */

  /**
   * Generate description for column
   */
  private generateDescription(columnName: string, dataType: string): string {
    const descriptions: Record<string, string> = {
      'customer_id': 'ID định danh khách hàng',
      'product_id': 'ID định danh sản phẩm',
      'order_id': 'ID định danh đơn hàng',
      'total_amount': 'Tổng giá trị đơn hàng',
      'order_date': 'Ngày đặt hàng',
      'status': 'Trạng thái đơn hàng',
      'price': 'Giá bán sản phẩm',
      'stock': 'Số lượng tồn kho',
    }

    return descriptions[columnName] || `${dataType} column`
  }

  /**
   * Auto-detect metrics from schema
   */
  private detectMetrics(tables: Array<{ name: string; columns: Column[] }>): Metric[] {
    const metrics: Metric[] = []

    for (const table of tables) {
      for (const col of table.columns) {
        // Detect numeric columns that can be aggregated
        if (['DOUBLE', 'FLOAT', 'DECIMAL', 'INTEGER', 'BIGINT'].includes(col.dataType.toUpperCase())) {
          
          // Revenue/Amount metrics
          if (col.name.includes('amount') || col.name.includes('revenue') || col.name.includes('sales')) {
            metrics.push({
              name: `total_${col.name}`,
              op: 'sum',
              expr: col.name,
              synonyms: [
                `tổng ${col.name}`,
                `total ${col.name}`,
                'doanh thu',
                'revenue',
                'sales',
                'tổng tiền'
              ],
              description: `Tổng ${col.name}`
            })

            metrics.push({
              name: `avg_${col.name}`,
              op: 'avg',
              expr: col.name,
              synonyms: [
                `trung bình ${col.name}`,
                `average ${col.name}`,
                `avg ${col.name}`,
                'giá trị trung bình'
              ],
              description: `Trung bình ${col.name}`
            })
          }

          // Price metrics
          if (col.name.includes('price')) {
            metrics.push({
              name: `avg_${col.name}`,
              op: 'avg',
              expr: col.name,
              synonyms: [
                `giá trung bình`,
                `average price`,
                `trung bình giá`,
                `avg price`
              ],
              description: `Giá trung bình`
            })
          }

          // Quantity metrics
          if (col.name.includes('quantity') || col.name.includes('stock')) {
            metrics.push({
              name: `total_${col.name}`,
              op: 'sum',
              expr: col.name,
              synonyms: [
                `tổng ${col.name}`,
                `total ${col.name}`,
                'tổng số lượng'
              ],
              description: `Tổng ${col.name}`
            })
          }
        }

        // Count metrics for ID columns
        if (col.name.includes('_id') || col.name === 'id') {
          const entityName = col.name.replace('_id', '')
          metrics.push({
            name: `${entityName}_count`,
            op: 'count',
            expr: col.name,
            synonyms: [
              `số ${entityName}`,
              `count ${entityName}`,
              `đếm ${entityName}`,
              `có bao nhiêu ${entityName}`,
              `bao nhiêu ${entityName}`
            ],
            description: `Số lượng ${entityName}`
          })
        }
      }
    }

    // Remove duplicates
    const uniqueMetrics = new Map<string, Metric>()
    for (const metric of metrics) {
      if (!uniqueMetrics.has(metric.name)) {
        uniqueMetrics.set(metric.name, metric)
      }
    }

    return Array.from(uniqueMetrics.values())
  }

  /**
   * Detect foreign key relationships
   */
  private detectForeignKeys(tables: Array<{ name: string; columns: Column[] }>): Array<{ from: string; to: string }> {
    const foreignKeys: Array<{ from: string; to: string }> = []

    for (const table of tables) {
      for (const col of table.columns) {
        // Pattern: table_id references table
        if (col.name.endsWith('_id')) {
          const referencedTable = col.name.replace('_id', '') + 's'
          const exists = tables.some(t => t.name === referencedTable)
          
          if (exists) {
            foreignKeys.push({
              from: `${table.name}.${col.name}`,
              to: `${referencedTable}.id`
            })
          }
        }
      }
    }

    return foreignKeys
  }

  /**
   * Generate insights about the schema
   */
  private generateInsights(
    tables: Array<{ name: string; columns: Column[] }>,
    metrics: Metric[],
    foreignKeys: Array<{ from: string; to: string }>
  ): SchemaInsights {
    const allColumns = tables.flatMap(t => t.columns)
    
    return {
      totalTables: tables.length,
      totalColumns: allColumns.length,
      detectedMetrics: metrics.map(m => m.name),
      detectedDimensions: allColumns
        .filter(c => ['TEXT', 'VARCHAR', 'STRING'].includes(c.dataType.toUpperCase()))
        .map(c => c.name),
      detectedDateColumns: allColumns
        .filter(c => ['DATE', 'TIMESTAMP', 'DATETIME'].includes(c.dataType.toUpperCase()))
        .map(c => c.name),
      detectedForeignKeys: foreignKeys,
      commonPatterns: this.detectCommonPatterns(tables)
    }
  }

  /**
   * Detect common data patterns
   */
  private detectCommonPatterns(tables: Array<{ name: string; columns: Column[] }>): string[] {
    const patterns: string[] = []

    // Check for e-commerce pattern
    const hasCustomers = tables.some(t => t.name.includes('customer'))
    const hasOrders = tables.some(t => t.name.includes('order'))
    const hasProducts = tables.some(t => t.name.includes('product'))
    
    if (hasCustomers && hasOrders && hasProducts) {
      patterns.push('E-commerce schema detected')
    }

    // Check for time-series data
    const hasDateColumns = tables.some(t => 
      t.columns.some(c => ['DATE', 'TIMESTAMP'].includes(c.dataType.toUpperCase()))
    )
    if (hasDateColumns) {
      patterns.push('Time-series data available')
    }

    // Check for hierarchical data
    const hasCategoryColumns = tables.some(t =>
      t.columns.some(c => c.name.includes('category') || c.name.includes('type'))
    )
    if (hasCategoryColumns) {
      patterns.push('Hierarchical/categorical data present')
    }

    return patterns
  }

  /**
   * Generate suggestions for users
   */
  private generateSuggestions(insights: SchemaInsights): string[] {
    const suggestions: string[] = []

    suggestions.push(`Database has ${insights.totalTables} tables with ${insights.totalColumns} columns`)
    suggestions.push(`Auto-detected ${insights.detectedMetrics.length} metrics`)
    
    if (insights.detectedDateColumns.length > 0) {
      suggestions.push(`You can query by time using: ${insights.detectedDateColumns.slice(0, 3).join(', ')}`)
    }

    if (insights.commonPatterns.length > 0) {
      suggestions.push(`Patterns: ${insights.commonPatterns.join(', ')}`)
    }

    suggestions.push(`Try queries like: "tổng doanh thu", "có bao nhiêu khách hàng", "top 10 sản phẩm"`)

    return suggestions
  }

  /**
   * Read tables from database
   */
  private async readTables(): Promise<Array<{ name: string; columns: any[] }>> {
    // This would use db-schema-reader in real implementation
    // For now, return mock data
    return []
  }
}

/**
 * Quick analyze function
 */
export async function analyzeDatabase(db: Database, datasetId: string): Promise<AnalyzedSchema> {
  const analyzer = new SchemaAnalyzer(db)
  return await analyzer.analyzeAndBuildCatalog(datasetId)
}
