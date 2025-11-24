import type { Database } from "duckdb"
import { DuckDBExecutor, SQLiteExecutor, initializeMockDatabase } from "../database"
import { initializeNL2SQL, generateSQLWithRetry } from "./nl2sql.service"
import { readDatabaseSchema, type DatabaseSchema } from "../schema"
import type { QueryRequest, QueryResponse } from "../interfaces/chatbot.interface"

interface ChatbotAISession {
  datasetId: string
  schema: DatabaseSchema
  executor: DuckDBExecutor | SQLiteExecutor
  conversationHistory: Array<{ role: "user" | "assistant"; content: string }>
  ready: boolean
}

export class ChatbotAIService {
  private static sessions = new Map<string, ChatbotAISession>()
  private static isInitialized = false

  /**
   * Initialize Groq-based chatbot with DuckDB
   */
  static async initializeWithDuckDB(db: Database, datasetId: string): Promise<ChatbotAISession> {
    const startTime = Date.now()

    console.log("\n" + "=".repeat(80))
    console.log("🤖 Initializing AI-Powered Chatbot...")
    console.log("=".repeat(80))

    // Step 1: Initialize NL2SQL
    console.log("\n📦 Step 1/3: Initializing NL2SQL engine...")
    await initializeNL2SQL()
    console.log("   ✅ Groq engine ready")

    // Step 2: Analyze database schema
    console.log("\n🔍 Step 2/3: Analyzing database schema...")
    const executor = new DuckDBExecutor(":memory:")
    const schema = await readDatabaseSchema(executor)

    console.log("   ✅ Schema analyzed:")
    console.log(`      • ${schema.tables.length} tables`)
    console.log(
      `      • ${schema.tables.reduce((sum, t) => sum + t.columns.length, 0)} columns`,
    )
    console.log(
      `      • ${schema.tables.reduce((sum, t) => sum + (t.rowCount || 0), 0)} total rows`,
    )

    // Step 3: Create session
    console.log("\n⚙️  Step 3/3: Creating session...")
    const session: ChatbotAISession = {
      datasetId,
      schema,
      executor,
      conversationHistory: [],
      ready: true,
    }

    this.sessions.set(datasetId, session)
    this.isInitialized = true

    const initTime = Date.now() - startTime

    console.log("\n" + "=".repeat(80))
    console.log(`✅ AI Chatbot initialized in ${initTime}ms`)
    console.log("=".repeat(80))
    console.log("\n🎉 Ready to answer questions!\n")

    return session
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

      // Step 1: Initialize NL2SQL
      console.log("\n📦 Step 1/3: Initializing NL2SQL engine...")
      await initializeNL2SQL()
      console.log("   ✅ NL2SQL engine ready")

      // Step 2: Create database
      console.log("\n🗄️  Step 2/3: Creating mock database...")
      const executor = new SQLiteExecutor(":memory:")
      await initializeMockDatabase(executor)
      console.log("   ✅ Mock database created")

      // Step 3: Read schema
      console.log("\n📊 Step 3/3: Reading database schema...")
      const schema = await readDatabaseSchema(executor)

      console.log(`
📊 Database Info:
   • Tables: ${schema.tables.length}
   • Columns: ${schema.tables.reduce((sum, t) => sum + t.columns.length, 0)}
   • Rows: ${schema.tables.reduce((sum, t) => sum + (t.rowCount || 0), 0)}
`)

      // Create session
      const session: ChatbotAISession = {
        datasetId: "default",
        schema,
        executor,
        conversationHistory: [],
        ready: true,
      }

      this.sessions.set("default", session)
      this.isInitialized = true

      console.log("\n" + "=".repeat(80))
      console.log("✅ Service initialized successfully!")
      console.log("=".repeat(80))
      console.log("\n🎯 Ready to process queries!\n")
    } catch (err) {
      console.error("\n❌ Initialization failed:", err)
      throw err
    }
  }

  /**
   * Process natural language query with Groq
   */
  static async processQuery(request: QueryRequest): Promise<QueryResponse> {
    const { query, datasetId = "default", userId } = request

    console.log(`\n[ai-query] "${query}" (dataset=${datasetId}, user=${userId || "anonymous"})`)

    // Get session
    const session = this.sessions.get(datasetId)
    if (!session) {
      return {
        status: "error",
        error: `Session not found for dataset: ${datasetId}`,
        query,
      }
    }

    try {
      // Generate SQL using Groq
      const nl2sqlResult = await generateSQLWithRetry({
        query,
        schema: session.schema,
        conversationHistory: session.conversationHistory.slice(-6), // Last 3 exchanges
      })

      // Handle clarification
      if (nl2sqlResult.status === "clarification") {
        return {
          status: "clarification",
          query,
          message: nl2sqlResult.clarificationQuestion || "Please provide more details",
        }
      }

      // Handle error
      if (nl2sqlResult.status === "error") {
        return {
          status: "error",
          error: nl2sqlResult.error,
          query,
        }
      }

      // Execute SQL
      const sql = nl2sqlResult.sql!
      console.log(`[ai-query] Generated SQL: ${sql}`)

      const result = await session.executor.executeQuery(sql)

      if (result.error) {
        // Add to conversation history for context
        session.conversationHistory.push(
          { role: "user", content: query },
          {
            role: "assistant",
            content: `Error executing SQL: ${result.error}. SQL was: ${sql}`,
          },
        )

        return {
          status: "error",
          error: result.error,
          sql,
          query,
        }
      }

      // Add to conversation history
      session.conversationHistory.push(
        { role: "user", content: query },
        {
          role: "assistant",
          content: `Generated SQL: ${sql}. Returned ${result.rowCount} rows.`,
        },
      )

      // Keep conversation history manageable
      if (session.conversationHistory.length > 20) {
        session.conversationHistory = session.conversationHistory.slice(-20)
      }

      // Success response
      return {
        status: "success",
        query,
        sql,
        explanation: nl2sqlResult.explanation,
        confidence: nl2sqlResult.confidence,
        results: {
          rows: result.rows,
          rowCount: result.rowCount,
          columns: result.columns,
          executionTime: result.executionTime,
        },
      }
    } catch (error) {
      console.error("[ai-query] Error:", error)
      const message = error instanceof Error ? error.message : "Unknown error"

      return {
        status: "error",
        error: message,
        query,
      }
    }
  }

  /**
   * Get database schema
   */
  static getSchema(datasetId: string = "default") {
    const session = this.sessions.get(datasetId)
    if (!session) {
      throw new Error(`Session not found: ${datasetId}`)
    }

    return {
      tables: session.schema.tables.map((t) => ({
        name: t.name,
        rowCount: t.rowCount,
        columns: t.columns.map((c) => ({
          name: c.name,
          type: c.type,
          nullable: c.nullable,
          isPrimary: c.isPrimary,
        })),
      })),
      summary: {
        totalTables: session.schema.tables.length,
        totalColumns: session.schema.tables.reduce((sum, t) => sum + t.columns.length, 0),
        totalRows: session.schema.tables.reduce((sum, t) => sum + (t.rowCount || 0), 0),
        loadedAt: new Date(session.schema.timestamp).toISOString(),
      },
    }
  }

  /**
   * Clear conversation history
   */
  static clearHistory(datasetId: string = "default"): void {
    const session = this.sessions.get(datasetId)
    if (session) {
      session.conversationHistory = []
      console.log(`[ai-chatbot] Cleared conversation history for ${datasetId}`)
    }
  }

  /**
   * Get service metrics
   */
  static getMetrics() {
    return {
      initialized: this.isInitialized,
      activeSessions: this.sessions.size,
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

  /**
   * Generate SQL from natural language prompt
   * Used by ChatbotAnalysisService
   */
  async generateSQL(prompt: string): Promise<string> {
    // Initialize if not already done
    if (!ChatbotAIService.isInitialized) {
      await ChatbotAIService.initializeDefaultSession()
    }

    // Use Groq to generate SQL
    const result = await generateSQLWithRetry({
      query: prompt,
      schema: { tables: [], timestamp: Date.now() }, // Empty schema, prompt contains schema info
      conversationHistory: []
    })

    if (result.status === 'error') {
      throw new Error(result.error || 'Failed to generate SQL')
    }

    if (result.status === 'clarification') {
      throw new Error('Need clarification: ' + result.clarificationQuestion)
    }

    return result.sql || ''
  }
}
