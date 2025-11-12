import type { Database } from "duckdb"
import { SchemaAnalyzer } from "./schema-analyzer"
import { buildOrGetIndex } from "./semantic-index"
import { Decomposer } from "./decomposer"
import { SQLBuilder } from "./sql-builder"
import { SQLValidator } from "./validator"
import { DuckDBExecutor } from "./duckdb-executor"
import { SQLiteExecutor } from "./sqlite-executor"
import { initializeEmbeddingModel } from "./embedding"
import { readDatabaseSchema, printSchema, type DatabaseSchema } from "./db-schema-reader"
import { initializeMockDatabase } from "./mock-database"
import type { Catalog } from "./gcs-catalog"
import type { ChatbotSession, SessionState, QueryRequest, QueryResponse } from "../interfaces/chatbot.interface"
import { SessionModel } from "../../../models/entity/session.model"

export class ChatbotService {
  private static isInitialized = false

  /**
   * Initialize chatbot with DuckDB database
   */
  static async initializeWithDuckDB(db: Database, datasetId: string): Promise<ChatbotSession> {
    const startTime = Date.now()
    
    console.log("\n" + "=".repeat(80))
    console.log("🤖 Initializing Chatbot...")
    console.log("=".repeat(80))

    // Step 1: Initialize embedding model
    console.log("\n📦 Step 1/5: Loading embedding model...")
    await initializeEmbeddingModel()
    console.log("   ✅ Embedding model ready")

    // Step 2: Analyze database schema
    console.log("\n🔍 Step 2/5: Analyzing database schema...")
    const analyzer = new SchemaAnalyzer(db)
    const { catalog, insights, suggestions } = await analyzer.analyzeAndBuildCatalog(datasetId)
    
    console.log("   ✅ Schema analyzed:")
    console.log(`      • ${insights.totalTables} tables`)
    console.log(`      • ${insights.totalColumns} columns`)
    console.log(`      • ${insights.detectedMetrics.length} metrics detected`)
    console.log(`      • ${insights.detectedForeignKeys.length} relationships found`)

    // Step 3: Build semantic index
    console.log("\n🔨 Step 3/5: Building semantic index...")
    const semanticIndex = await buildOrGetIndex(catalog)
    console.log(`   ✅ Indexed ${semanticIndex.items.length} items`)

    // Step 4: Initialize NL2SQL components
    console.log("\n⚙️  Step 4/5: Initializing NL2SQL engine...")
    const decomposer = new Decomposer(catalog, semanticIndex)
    const sqlBuilder = new SQLBuilder(catalog)
    const validator = new SQLValidator(catalog)
    const executor = new DuckDBExecutor(":memory:")
    console.log("   ✅ Engine ready")

    // Step 5: Show suggestions
    console.log("\n💡 Step 5/5: Generating query suggestions...")
    console.log("   ✅ Suggestions ready:")
    suggestions.forEach(s => console.log(`      • ${s}`))

    const initTime = Date.now() - startTime

    console.log("\n" + "=".repeat(80))
    console.log(`✅ Chatbot initialized in ${initTime}ms`)
    console.log("=".repeat(80))
    console.log("\n🎉 Ready to answer questions!\n")

    return {
      datasetId,
      catalog,
      decomposer,
      sqlBuilder,
      validator,
      executor,
      insights,
      ready: true,
      initTime
    }
  }

  /**
   * Initialize default session with SQLite
   */
  static async initializeDefaultSession(): Promise<void> {
    if (this.isInitialized) return

    try {
      console.log("\n" + "=".repeat(80))
      console.log("🚀 Initializing NL2SQL Service...")
      console.log("=".repeat(80))

      // Step 1: Initialize embedding model
      console.log("\n📦 Step 1/4: Loading embedding model...")
      await initializeEmbeddingModel()
      console.log("   ✅ Embedding model ready")

      // Step 2: Create database
      console.log("\n🗄️  Step 2/4: Creating mock database...")
      const executor = new SQLiteExecutor(":memory:")
      await initializeMockDatabase(executor)
      console.log("   ✅ Mock database created")

      // Step 3: Read schema
      console.log("\n📊 Step 3/4: Reading database schema...")
      const schema = await readDatabaseSchema(executor)
      console.log(printSchema(schema))

      // Step 4: Build catalog and semantic index
      console.log("🔨 Step 4/4: Building semantic index...")
      
      const catalog = this.createCatalogFromSchema(schema)
      const semanticIndex = await buildOrGetIndex(catalog)
      const decomposer = new Decomposer(catalog, semanticIndex)
      const sqlBuilder = new SQLBuilder(catalog)

      // Store session
      SessionModel.set("default", {
        catalog,
        decomposer,
        sqlBuilder,
        executor,
        schema
      })

      this.isInitialized = true

      console.log("\n" + "=".repeat(80))
      console.log("✅ Service initialized successfully!")
      console.log("=".repeat(80))
      console.log(`
📊 Database Info:
   • Tables: ${schema.tables.length}
   • Columns: ${schema.tables.reduce((sum, t) => sum + t.columns.length, 0)}
   • Rows: ${schema.tables.reduce((sum, t) => sum + (t.rowCount || 0), 0)}
   • Metrics: ${catalog.metrics.length}

🎯 Ready to process queries!
`)

    } catch (err) {
      console.error("\n❌ Initialization failed:", err)
      throw err
    }
  }

  /**
   * Process natural language query
   */
  static async processQuery(request: QueryRequest): Promise<QueryResponse> {
    const { query, datasetId = "default", userId } = request

    console.log(`\n[query] "${query}" (dataset=${datasetId}, user=${userId || "anonymous"})`)

    // Get session
    const session = SessionModel.get(datasetId)

    // Decompose query
    const decompositionResult = await session.decomposer.decompose(query)

    if (decompositionResult.status === "error") {
      return {
        status: "error",
        error: decompositionResult.error,
        query
      }
    }

    if (decompositionResult.status === "needs_clarification") {
      return {
        status: "clarification",
        query,
        choices: decompositionResult.choices,
        message: "Please clarify what you're looking for"
      }
    }

    // Generate SQL
    const plan = decompositionResult.plan!
    const sqlDraft = session.sqlBuilder.buildSQL(plan)

    if (sqlDraft.warnings.length > 0) {
      console.log(`[query] Warnings: ${sqlDraft.warnings.join(', ')}`)
    }

    // Execute query
    const result = await session.executor.executeQuery(sqlDraft.text)

    if (result.error) {
      return {
        status: "error",
        error: result.error,
        sql: sqlDraft.text,
        query
      }
    }

    // Success response
    return {
      status: "success",
      query,
      sql: sqlDraft.text,
      plan: {
        metrics: plan.metrics,
        dimensions: plan.dimensions,
        filters: plan.filters,
        timeFilter: plan.timeFilter,
        orderBy: plan.orderBy,
        limit: plan.limit
      },
      results: {
        rows: result.rows,
        rowCount: result.rowCount,
        columns: result.columns,
        executionTime: result.executionTime
      },
      warnings: sqlDraft.warnings
    }
  }

  /**
   * Get database schema
   */
  static getSchema(datasetId: string = "default") {
    const session = SessionModel.get(datasetId)
    
    return {
      tables: session.schema.tables.map((t) => ({
        name: t.name,
        rowCount: t.rowCount,
        columns: t.columns.map((c) => ({
          name: c.name,
          type: c.type,
          nullable: c.nullable,
        })),
      })),
      metrics: session.catalog.metrics.map(m => ({
        name: m.name,
        operation: m.op,
        description: m.description
      })),
      summary: {
        totalTables: session.schema.tables.length,
        totalColumns: session.schema.tables.reduce((sum, t) => sum + t.columns.length, 0),
        totalMetrics: session.catalog.metrics.length,
        loadedAt: new Date(session.schema.timestamp).toISOString(),
      },
    }
  }

  /**
   * Get example queries
   */
  static getExamples(datasetId: string = "default") {
    const session = SessionModel.get(datasetId)
    
    const examples = [
      {
        category: "Revenue",
        queries: [
          "tổng doanh thu",
          "doanh thu tháng này",
          "total revenue",
          "revenue last 7 days"
        ]
      },
      {
        category: "Customers",
        queries: [
          "có bao nhiêu khách hàng",
          "danh sách khách hàng",
          "how many customers",
          "customer list"
        ]
      },
      {
        category: "Orders",
        queries: [
          "đơn hàng hoàn thành",
          "số đơn hàng",
          "completed orders",
          "orders this month"
        ]
      },
      {
        category: "Products",
        queries: [
          "top 10 sản phẩm",
          "sản phẩm đắt nhất",
          "top 10 products",
          "most expensive product"
        ]
      }
    ]
    
    return {
      examples,
      metrics: session.catalog.metrics.map(m => m.name),
      tables: session.catalog.tables.map(t => t.name)
    }
  }

  /**
   * Get service metrics
   */
  static getMetrics() {
    return {
      initialized: this.isInitialized,
      activeSessions: SessionModel.size(),
      uptime: process.uptime(),
      memoryUsage: process.memoryUsage(),
    }
  }

  /**
   * Check if service is initialized
   */
  static isServiceInitialized(): boolean {
    return this.isInitialized
  }

  // Helper methods
  private static createCatalogFromSchema(schema: DatabaseSchema): Catalog {
    return {
      datasetId: "default",
      defaultView: schema.tables[0]?.name || "orders",
      tables: schema.tables.map(t => ({
        name: t.name,
        columns: t.columns.map(c => ({
          name: c.name,
          dataType: c.type,
          synonyms: this.generateSynonyms(c.name, c.type),
          description: `${c.type} column`
        }))
      })),
      metrics: this.generateMetrics(schema),
      sources: []
    }
  }

  private static generateSynonyms(columnName: string, dataType: string): string[] {
    const synonyms = [columnName]
    
    if (columnName.includes('_')) {
      synonyms.push(columnName.replace(/_/g, ' '))
    }
    
    const patterns: Record<string, string[]> = {
      'customer_id': ['id khách hàng', 'mã khách', 'customer id'],
      'product_id': ['id sản phẩm', 'mã sp', 'product id'],
      'order_id': ['id đơn hàng', 'mã đơn', 'order id'],
      'name': ['tên', 'name'],
      'email': ['email', 'địa chỉ email'],
      'total_amount': ['tổng tiền', 'total', 'amount'],
      'order_date': ['ngày đặt', 'date', 'ngày'],
      'status': ['trạng thái', 'status'],
      'price': ['giá', 'price'],
      'stock': ['tồn kho', 'inventory'],
    }
    
    if (patterns[columnName]) {
      synonyms.push(...patterns[columnName])
    }
    
    return synonyms
  }

  private static generateMetrics(schema: DatabaseSchema) {
    const metrics = []
    
    for (const table of schema.tables) {
      for (const col of table.columns) {
        if (col.name.includes('amount') || col.name.includes('total')) {
          metrics.push({
            name: 'revenue',
            op: 'sum',
            expr: col.name,
            synonyms: ['doanh thu', 'tổng doanh thu', 'revenue', 'sales', 'tổng tiền'],
            description: 'Tổng doanh thu'
          })
        }
        
        if (col.name.includes('_id') || col.name === 'id') {
          const entity = col.name.replace('_id', '')
          metrics.push({
            name: `${entity}_count`,
            op: 'count',
            expr: col.name,
            synonyms: [`số ${entity}`, `count ${entity}`, `có bao nhiêu ${entity}`],
            description: `Số lượng ${entity}`
          })
        }
      }
    }
    
    const uniqueMetrics = new Map()
    for (const metric of metrics) {
      if (!uniqueMetrics.has(metric.name)) {
        uniqueMetrics.set(metric.name, metric)
      }
    }
    
    return Array.from(uniqueMetrics.values())
  }
}
