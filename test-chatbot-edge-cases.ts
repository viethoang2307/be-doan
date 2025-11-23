import "dotenv/config"
import { GroqChatbotService } from "./src/module/analyzeChatbot/services/groq-chatbot.service"

async function testEdgeCases() {
  console.log("🧪 Testing Groq with EDGE CASES & TRICKY Queries\n")

  try {
    // Initialize
    await GroqChatbotService.initializeDefaultSession()

    const edgeCases = [
      // 1. Ambiguous queries
      {
        category: "Ambiguous",
        query: "top",
        expectedBehavior: "Should ask for clarification",
      },
      {
        category: "Ambiguous",
        query: "doanh thu",
        expectedBehavior: "Should ask: total, by time, by product?",
      },
      {
        category: "Ambiguous",
        query: "khách hàng",
        expectedBehavior: "Should ask: list, count, or specific info?",
      },

      // 2. Impossible queries
      {
        category: "Impossible",
        query: "Doanh thu năm 2030",
        expectedBehavior: "Should return empty or explain no data",
      },
      {
        category: "Impossible",
        query: "Sản phẩm có giá âm",
        expectedBehavior: "Should return empty result",
      },
      {
        category: "Impossible",
        query: "Khách hàng ở sao Hỏa",
        expectedBehavior: "Should return empty result",
      },

      // 3. Complex logic
      {
        category: "Complex Logic",
        query: "Khách hàng đã mua ít nhất 2 sản phẩm khác nhau",
        expectedBehavior: "HAVING COUNT(DISTINCT product_id) >= 2",
      },
      {
        category: "Complex Logic",
        query: "Sản phẩm được mua bởi nhiều hơn 1 khách hàng",
        expectedBehavior: "GROUP BY product + HAVING COUNT(DISTINCT customer) > 1",
      },
      {
        category: "Complex Logic",
        query: "Đơn hàng có tổng giá trị khác với tổng giá sản phẩm trong đó",
        expectedBehavior: "Compare orders.total_amount with SUM(order_items)",
      },

      // 4. NULL handling
      {
        category: "NULL Handling",
        query: "Sản phẩm không có trong đơn hàng nào",
        expectedBehavior: "LEFT JOIN + WHERE IS NULL",
      },
      {
        category: "NULL Handling",
        query: "Khách hàng chưa có email",
        expectedBehavior: "WHERE email IS NULL",
      },

      // 5. Multiple aggregations
      {
        category: "Multiple Aggregations",
        query: "Tổng doanh thu, số đơn hàng, và giá trị trung bình mỗi đơn",
        expectedBehavior: "SUM, COUNT, AVG in same query",
      },
      {
        category: "Multiple Aggregations",
        query: "Số lượng khách hàng, sản phẩm, và đơn hàng",
        expectedBehavior: "Multiple COUNT from different tables",
      },

      // 6. String matching
      {
        category: "String Matching",
        query: "Sản phẩm có tên chứa 'phone'",
        expectedBehavior: "WHERE name LIKE '%phone%'",
      },
      {
        category: "String Matching",
        query: "Khách hàng có email gmail",
        expectedBehavior: "WHERE email LIKE '%@gmail.com'",
      },
      {
        category: "String Matching",
        query: "Tên khách hàng bắt đầu bằng chữ A",
        expectedBehavior: "WHERE name LIKE 'A%'",
      },

      // 7. Date calculations
      {
        category: "Date Calculations",
        query: "Khách hàng đăng ký trong 30 ngày qua",
        expectedBehavior: "WHERE created_at >= DATE('now', '-30 days')",
      },
      {
        category: "Date Calculations",
        query: "Đơn hàng cũ nhất và mới nhất",
        expectedBehavior: "MIN(order_date) and MAX(order_date)",
      },

      // 8. Ranking queries
      {
        category: "Ranking",
        query: "Top 3 sản phẩm đắt nhất",
        expectedBehavior: "ORDER BY price DESC LIMIT 3",
      },
      {
        category: "Ranking",
        query: "5 khách hàng có tổng chi tiêu thấp nhất",
        expectedBehavior: "ORDER BY total ASC LIMIT 5",
      },

      // 9. Percentage calculations
      {
        category: "Percentage",
        query: "Tỷ lệ đơn hàng hoàn thành",
        expectedBehavior: "COUNT(WHERE status='completed') / COUNT(*) * 100",
      },
      {
        category: "Percentage",
        query: "Phần trăm doanh thu từ mỗi quốc gia",
        expectedBehavior: "SUM by country / total SUM * 100",
      },

      // 10. Comparison queries
      {
        category: "Comparison",
        query: "Sản phẩm có giá cao hơn giá trung bình",
        expectedBehavior: "WHERE price > (SELECT AVG(price))",
      },
      {
        category: "Comparison",
        query: "Khách hàng chi tiêu nhiều hơn 1000",
        expectedBehavior: "HAVING SUM(total_amount) > 1000",
      },

      // 11. Vietnamese slang/informal
      {
        category: "Informal Vietnamese",
        query: "Mấy khách ở Mỹ?",
        expectedBehavior: "Should understand 'mấy' = how many, 'Mỹ' = USA",
      },
      {
        category: "Informal Vietnamese",
        query: "Đồ nào bán chạy?",
        expectedBehavior: "Should understand 'đồ' = product, 'bán chạy' = best selling",
      },
      {
        category: "Informal Vietnamese",
        query: "Ai mua nhiều nhất?",
        expectedBehavior: "Should understand 'ai' = who/which customer",
      },

      // 12. Mixed language
      {
        category: "Mixed Language",
        query: "Top customer ở Vietnam",
        expectedBehavior: "Should handle English + Vietnamese mix",
      },
      {
        category: "Mixed Language",
        query: "Total revenue từ USA",
        expectedBehavior: "Should handle mixed language",
      },
    ]

    const results = {
      success: 0,
      clarification: 0,
      error: 0,
      byCategory: {} as Record<string, { success: number; total: number }>,
    }

    for (const test of edgeCases) {
      console.log("\n" + "=".repeat(80))
      console.log(`📂 Category: ${test.category}`)
      console.log(`📝 Query: "${test.query}"`)
      console.log(`💭 Expected: ${test.expectedBehavior}`)
      console.log("=".repeat(80))

      const startTime = Date.now()
      const response = await GroqChatbotService.processQuery({ query: test.query })
      const responseTime = Date.now() - startTime

      // Track by category
      if (!results.byCategory[test.category]) {
        results.byCategory[test.category] = { success: 0, total: 0 }
      }
      results.byCategory[test.category].total++

      if (response.status === "success") {
        results.success++
        results.byCategory[test.category].success++
        console.log(`✅ Status: ${response.status}`)
        console.log(`📊 SQL: ${response.sql}`)
        console.log(`💡 ${response.explanation}`)
        console.log(`🎯 Confidence: ${response.confidence}`)
        console.log(`📈 ${response.results?.rowCount} rows in ${responseTime}ms`)
      } else if (response.status === "clarification") {
        results.clarification++
        results.byCategory[test.category].success++ // Clarification is good!
        console.log(`❓ Status: ${response.status}`)
        console.log(`💬 ${response.message}`)
        console.log(`⏱️  ${responseTime}ms`)
      } else {
        results.error++
        console.log(`❌ Status: ${response.status}`)
        console.log(`⚠️  ${response.error}`)
        console.log(`⏱️  ${responseTime}ms`)
      }

      // Wait between queries
      await new Promise((resolve) => setTimeout(resolve, 2000))
    }

    // Summary
    console.log("\n" + "=".repeat(80))
    console.log("📊 EDGE CASE TEST SUMMARY")
    console.log("=".repeat(80))
    console.log(`Total queries: ${edgeCases.length}`)
    console.log(`✅ Success: ${results.success}`)
    console.log(`❓ Clarification: ${results.clarification}`)
    console.log(`❌ Error: ${results.error}`)

    const totalHandled = results.success + results.clarification
    console.log(
      `\n🎯 Overall Success Rate: ${((totalHandled / edgeCases.length) * 100).toFixed(1)}%`,
    )

    console.log("\n📈 Success Rate by Category:")
    Object.entries(results.byCategory)
      .sort((a, b) => b[1].success / b[1].total - a[1].success / a[1].total)
      .forEach(([category, stats]) => {
        const rate = ((stats.success / stats.total) * 100).toFixed(1)
        console.log(`   ${category}: ${stats.success}/${stats.total} (${rate}%)`)
      })

    console.log("\n✅ Edge case tests completed!")
  } catch (error) {
    console.error("\n❌ Test failed:", error)
    process.exit(1)
  }
}

testEdgeCases()
