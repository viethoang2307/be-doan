import "dotenv/config"
import { GroqChatbotService } from "./src/module/analyzeChatbot/services/groq-chatbot.service"

async function testAdvancedQueries() {
  console.log("🧪 Testing Groq with ADVANCED Queries\n")

  try {
    // Initialize
    await GroqChatbotService.initializeDefaultSession()

    // Advanced test queries
    const queries = [
      // 1. JOIN queries
      {
        query: "Tên khách hàng và tổng số đơn hàng của họ",
        difficulty: "Medium",
        expected: "JOIN customers + orders, GROUP BY",
      },
      {
        query: "Danh sách sản phẩm đã được mua kèm tên khách hàng",
        difficulty: "Hard",
        expected: "JOIN 4 tables: customers, orders, order_items, products",
      },
      {
        query: "Top 3 khách hàng có tổng giá trị đơn hàng cao nhất",
        difficulty: "Medium",
        expected: "JOIN + SUM + ORDER BY + LIMIT",
      },

      // 2. Aggregation queries
      {
        query: "Tổng doanh thu theo từng quốc gia",
        difficulty: "Medium",
        expected: "JOIN customers + orders, GROUP BY country",
      },
      {
        query: "Số lượng sản phẩm bán ra theo từng danh mục",
        difficulty: "Medium",
        expected: "JOIN order_items + products, GROUP BY category",
      },
      {
        query: "Giá trị trung bình của mỗi đơn hàng",
        difficulty: "Easy",
        expected: "AVG(total_amount)",
      },

      // 3. Complex filtering
      {
        query: "Khách hàng nào đã mua sản phẩm có giá trên 100?",
        difficulty: "Hard",
        expected: "JOIN multiple tables + WHERE price > 100",
      },
      {
        query: "Đơn hàng có trạng thái completed và giá trị trên 500",
        difficulty: "Medium",
        expected: "WHERE status = 'completed' AND total_amount > 500",
      },
      {
        query: "Sản phẩm nào chưa được bán lần nào?",
        difficulty: "Hard",
        expected: "LEFT JOIN + WHERE order_items.product_id IS NULL",
      },

      // 4. Time-based queries
      {
        query: "Đơn hàng được tạo trong tháng 1 năm 2024",
        difficulty: "Medium",
        expected: "WHERE order_date BETWEEN ... or EXTRACT(MONTH)",
      },
      {
        query: "Khách hàng đăng ký gần đây nhất",
        difficulty: "Easy",
        expected: "ORDER BY created_at DESC LIMIT 1",
      },

      // 5. Statistical queries
      {
        query: "Tổng số lượng sản phẩm trong kho",
        difficulty: "Easy",
        expected: "SUM(stock)",
      },
      {
        query: "Sản phẩm có giá cao nhất và thấp nhất",
        difficulty: "Medium",
        expected: "MAX(price) and MIN(price) or UNION",
      },
      {
        query: "Tỷ lệ phần trăm đơn hàng đã hoàn thành",
        difficulty: "Hard",
        expected: "COUNT with CASE WHEN or subquery",
      },

      // 6. Subquery challenges
      {
        query: "Khách hàng có số đơn hàng nhiều hơn trung bình",
        difficulty: "Hard",
        expected: "Subquery with AVG",
      },
      {
        query: "Sản phẩm bán chạy nhất (theo số lượng)",
        difficulty: "Hard",
        expected: "JOIN + SUM(quantity) + ORDER BY + LIMIT 1",
      },

      // 7. Vietnamese complex queries
      {
        query: "Cho tôi biết khách hàng nào ở USA đã mua laptop",
        difficulty: "Hard",
        expected: "Multiple JOINs + WHERE country='USA' AND product name LIKE '%laptop%'",
      },
      {
        query: "Doanh thu trung bình mỗi khách hàng",
        difficulty: "Medium",
        expected: "SUM(total_amount) / COUNT(DISTINCT customer_id)",
      },
      {
        query: "Sản phẩm nào có tồn kho dưới 50 và giá trên 100",
        difficulty: "Easy",
        expected: "WHERE stock < 50 AND price > 100",
      },

      // 8. Edge cases
      {
        query: "Có bao nhiêu khách hàng chưa đặt đơn hàng nào?",
        difficulty: "Hard",
        expected: "LEFT JOIN + WHERE orders.order_id IS NULL",
      },
    ]

    let successCount = 0
    let failCount = 0
    let clarificationCount = 0

    for (const test of queries) {
      console.log("\n" + "=".repeat(80))
      console.log(`📝 Query: "${test.query}"`)
      console.log(`🎯 Difficulty: ${test.difficulty}`)
      console.log(`💭 Expected: ${test.expected}`)
      console.log("=".repeat(80))

      const startTime = Date.now()
      const response = await GroqChatbotService.processQuery({ query: test.query })
      const responseTime = Date.now() - startTime

      if (response.status === "success") {
        successCount++
        console.log(`✅ Status: ${response.status}`)
        console.log(`📊 SQL: ${response.sql}`)
        console.log(`💡 Explanation: ${response.explanation}`)
        console.log(`🎯 Confidence: ${response.confidence}`)
        console.log(`📈 Results: ${response.results?.rowCount} rows`)
        console.log(`⏱️  Response time: ${responseTime}ms`)

        if (response.results && response.results.rowCount > 0) {
          console.log("\n📋 Sample data:")
          console.log(JSON.stringify(response.results.rows.slice(0, 2), null, 2))
        }
      } else if (response.status === "clarification") {
        clarificationCount++
        console.log(`❓ Status: ${response.status}`)
        console.log(`💬 Message: ${response.message}`)
        console.log(`⏱️  Response time: ${responseTime}ms`)
      } else {
        failCount++
        console.log(`❌ Status: ${response.status}`)
        console.log(`⚠️  Error: ${response.error}`)
        console.log(`⏱️  Response time: ${responseTime}ms`)
      }

      // Wait between queries to respect rate limits
      await new Promise((resolve) => setTimeout(resolve, 2000))
    }

    // Summary
    console.log("\n" + "=".repeat(80))
    console.log("📊 TEST SUMMARY")
    console.log("=".repeat(80))
    console.log(`Total queries: ${queries.length}`)
    console.log(`✅ Success: ${successCount} (${((successCount / queries.length) * 100).toFixed(1)}%)`)
    console.log(
      `❓ Clarification: ${clarificationCount} (${((clarificationCount / queries.length) * 100).toFixed(1)}%)`,
    )
    console.log(`❌ Failed: ${failCount} (${((failCount / queries.length) * 100).toFixed(1)}%)`)

    const totalHandled = successCount + clarificationCount
    console.log(
      `\n🎯 Overall Success Rate: ${((totalHandled / queries.length) * 100).toFixed(1)}%`,
    )

    // Difficulty breakdown
    const easyQueries = queries.filter((q) => q.difficulty === "Easy").length
    const mediumQueries = queries.filter((q) => q.difficulty === "Medium").length
    const hardQueries = queries.filter((q) => q.difficulty === "Hard").length

    console.log("\n📈 Difficulty Breakdown:")
    console.log(`   Easy: ${easyQueries} queries`)
    console.log(`   Medium: ${mediumQueries} queries`)
    console.log(`   Hard: ${hardQueries} queries`)

    console.log("\n✅ Advanced tests completed!")
  } catch (error) {
    console.error("\n❌ Test failed:", error)
    process.exit(1)
  }
}

testAdvancedQueries()
