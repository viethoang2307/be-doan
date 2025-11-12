// Chatbot Initializer - Setup bot before user interaction
import type { Database } from "duckdb"
import { ChatbotService } from "./chatbot.service"
import type { ChatbotSession } from "../interfaces/chatbot.interface"

export class ChatbotInitializer {
  /**
   * Initialize chatbot with database
   * This should be called BEFORE user starts asking questions
   */
  static async initialize(db: Database, datasetId: string): Promise<ChatbotSession> {
    return await ChatbotService.initializeWithDuckDB(db, datasetId)
  }

  /**
   * Show what the bot understands
   */
  static showUnderstanding(session: ChatbotSession): void {
    console.log("\n" + "=".repeat(80))
    console.log("🧠 What I Understand About Your Database")
    console.log("=".repeat(80))

    console.log("\n📊 Tables:")
    session.catalog.tables.forEach(table => {
      console.log(`   • ${table.name} (${table.columns.length} columns)`)
    })

    console.log("\n📈 Metrics I can calculate:")
    session.catalog.metrics.forEach(metric => {
      const synonyms = metric.synonyms.slice(0, 3).join(', ')
      console.log(`   • ${metric.name}: ${metric.description}`)
      console.log(`     Synonyms: ${synonyms}...`)
    })

    console.log("\n🔗 Relationships:")
    if (session.insights.detectedForeignKeys.length > 0) {
      session.insights.detectedForeignKeys.forEach((fk: any) => {
        console.log(`   • ${fk.from} → ${fk.to}`)
      })
    } else {
      console.log("   • No foreign keys detected")
    }

    console.log("\n📅 Time columns:")
    session.insights.detectedDateColumns.forEach((col: string) => {
      console.log(`   • ${col}`)
    })

    console.log("\n💬 Example queries you can ask:")
    const examples = [
      "tổng doanh thu",
      "có bao nhiêu khách hàng",
      "top 10 sản phẩm",
      "đơn hàng tháng này",
      "doanh thu 7 ngày qua",
    ]
    examples.forEach(ex => console.log(`   • "${ex}"`))

    console.log("\n" + "=".repeat(80))
  }

  /**
   * Test bot understanding with sample queries
   */
  static async testUnderstanding(session: ChatbotSession): Promise<void> {
    console.log("\n" + "=".repeat(80))
    console.log("🧪 Testing Bot Understanding")
    console.log("=".repeat(80))

    const testQueries = [
      "tổng doanh thu",
      "có bao nhiêu khách hàng",
      "top 10 đơn hàng",
    ]

    for (const query of testQueries) {
      console.log(`\n📝 "${query}"`)
      
      try {
        const result = await session.decomposer.decompose(query)
        
        if (result.status === "accept" && result.plan) {
          const sql = session.sqlBuilder.buildSQL(result.plan)
          console.log(`   ✅ Understood!`)
          console.log(`   SQL: ${sql.text.split('\n')[0]}...`)
        } else if (result.status === "needs_clarification") {
          console.log(`   ⚠️  Need clarification`)
        } else {
          console.log(`   ❌ ${result.error}`)
        }
      } catch (err: any) {
        console.log(`   ❌ Error: ${err.message}`)
      }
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

// Re-export interface for backward compatibility
export type { ChatbotSession } from "../interfaces/chatbot.interface"
