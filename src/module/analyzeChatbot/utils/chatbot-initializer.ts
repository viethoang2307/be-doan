// Chatbot Initializer - Setup AI chatbot before user interaction
import type { Database } from "duckdb"
import { ChatbotAIService } from "../ai/chatbot-ai.service"
import type { ChatbotSession } from "../interfaces/chatbot.interface"

export class ChatbotInitializer {
  /**
   * Initialize AI chatbot with database
   * This should be called BEFORE user starts asking questions
   */
  static async initialize(db: Database, datasetId: string): Promise<ChatbotSession> {
    const session = await ChatbotAIService.initializeWithDuckDB(db, datasetId)
    return session as ChatbotSession
  }

  /**
   * Initialize with default mock database
   */
  static async initializeDefault(): Promise<void> {
    await ChatbotAIService.initializeDefaultSession()
  }

  /**
   * Show database schema information
   */
  static showSchema(datasetId: string = "default"): void {
    const schema = ChatbotAIService.getSchema(datasetId)

    console.log("\n" + "=".repeat(80))
    console.log("🧠 Database Schema")
    console.log("=".repeat(80))

    console.log("\n📊 Tables:")
    schema.tables.forEach((table) => {
      console.log(`   • ${table.name} (${table.columns.length} columns, ${table.rowCount || 0} rows)`)
    })

    console.log("\n📈 Summary:")
    console.log(`   • Total tables: ${schema.summary.totalTables}`)
    console.log(`   • Total columns: ${schema.summary.totalColumns}`)
    console.log(`   • Total rows: ${schema.summary.totalRows}`)
    console.log(`   • Loaded at: ${schema.summary.loadedAt}`)

    console.log("\n� Examploe queries you can ask:")
    const examples = [
      "tổng doanh thu",
      "có bao nhiêu khách hàng",
      "top 10 sản phẩm",
      "đơn hàng tháng này",
      "doanh thu theo quốc gia",
    ]
    examples.forEach((ex) => console.log(`   • "${ex}"`))

    console.log("\n" + "=".repeat(80))
  }

  /**
   * Test AI chatbot with sample queries
   */
  static async testQueries(datasetId: string = "default"): Promise<void> {
    console.log("\n" + "=".repeat(80))
    console.log("🧪 Testing AI Chatbot")
    console.log("=".repeat(80))

    const testQueries = ["tổng doanh thu", "có bao nhiêu khách hàng", "top 5 sản phẩm"]

    for (const query of testQueries) {
      console.log(`\n📝 "${query}"`)

      try {
        const result = await ChatbotAIService.processQuery({ query, datasetId })

        if (result.status === "success") {
          console.log(`   ✅ Success!`)
          console.log(`   SQL: ${result.sql}`)
          console.log(`   Confidence: ${result.confidence}`)
          console.log(`   Results: ${result.results?.rowCount} rows`)
        } else if (result.status === "clarification") {
          console.log(`   ❓ Need clarification: ${result.message}`)
        } else {
          console.log(`   ❌ Error: ${result.error}`)
        }
      } catch (err: any) {
        console.log(`   ❌ Error: ${err.message}`)
      }

      // Wait between queries
      await new Promise((resolve) => setTimeout(resolve, 1000))
    }

    console.log("\n" + "=".repeat(80))
  }
}

/**
 * Quick initialization function
 */
export async function initializeChatbot(db: Database, datasetId: string): Promise<ChatbotSession> {
  return await ChatbotInitializer.initialize(db, datasetId)
}

/**
 * Quick default initialization
 */
export async function initializeDefaultChatbot(): Promise<void> {
  return await ChatbotInitializer.initializeDefault()
}

// Re-export for convenience
export type { ChatbotSession } from "../interfaces/chatbot.interface"
