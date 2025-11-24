import "dotenv/config"
import { GroqChatbotService } from "./src/module/analyzeChatbot/services/groq-chatbot.service"

async function testConversationalQueries() {
  console.log("🧪 Testing Groq with CONVERSATIONAL Context\n")

  try {
    // Initialize
    await GroqChatbotService.initializeDefaultSession()

    // Conversational scenarios
    const conversations = [
      {
        title: "Scenario 1: Customer Analysis",
        queries: [
          "Có bao nhiêu khách hàng?",
          "Họ đến từ những quốc gia nào?",
          "Khách hàng nào ở USA?",
          "Họ đã mua gì?",
        ],
      },
      {
        title: "Scenario 2: Product Deep Dive",
        queries: [
          "Cho tôi xem danh sách sản phẩm",
          "Sản phẩm nào đắt nhất?",
          "Nó đã bán được bao nhiêu?",
          "Ai đã mua nó?",
        ],
      },
      {
        title: "Scenario 3: Revenue Analysis",
        queries: [
          "Tổng doanh thu là bao nhiêu?",
          "Chia theo từng tháng",
          "Tháng nào có doanh thu cao nhất?",
          "Khách hàng nào đóng góp nhiều nhất trong tháng đó?",
        ],
      },
      {
        title: "Scenario 4: Order Investigation",
        queries: [
          "Có bao nhiêu đơn hàng?",
          "Bao nhiêu đơn đã hoàn thành?",
          "Đơn hàng lớn nhất là bao nhiêu?",
          "Đơn đó có những sản phẩm gì?",
        ],
      },
      {
        title: "Scenario 5: Comparison Questions",
        queries: [
          "So sánh doanh thu giữa USA và Canada",
          "Quốc gia nào có nhiều khách hàng hơn?",
          "Sản phẩm nào bán chạy nhất ở mỗi quốc gia?",
        ],
      },
    ]

    for (const scenario of conversations) {
      console.log("\n" + "=".repeat(80))
      console.log(`🎬 ${scenario.title}`)
      console.log("=".repeat(80))

      // Clear history for new scenario
      GroqChatbotService.clearHistory()

      for (let i = 0; i < scenario.queries.length; i++) {
        const query = scenario.queries[i]
        console.log(`\n💬 Turn ${i + 1}: "${query}"`)

        const startTime = Date.now()
        const response = await GroqChatbotService.processQuery({ query })
        const responseTime = Date.now() - startTime

        if (response.status === "success") {
          console.log(`   ✅ SQL: ${response.sql}`)
          console.log(`   💡 ${response.explanation}`)
          console.log(`   📊 ${response.results?.rowCount} rows in ${responseTime}ms`)

          if (response.results && response.results.rowCount > 0 && response.results.rowCount <= 3) {
            console.log(`   📋 Data:`, JSON.stringify(response.results.rows, null, 2))
          }
        } else if (response.status === "clarification") {
          console.log(`   ❓ ${response.message}`)
        } else {
          console.log(`   ❌ Error: ${response.error}`)
        }

        // Wait between queries
        await new Promise((resolve) => setTimeout(resolve, 2000))
      }
    }

    console.log("\n" + "=".repeat(80))
    console.log("✅ Conversational tests completed!")
    console.log("=".repeat(80))
  } catch (error) {
    console.error("\n❌ Test failed:", error)
    process.exit(1)
  }
}

testConversationalQueries()
