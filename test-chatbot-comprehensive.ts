/**
 * Comprehensive Chatbot Test Suite
 * Test tất cả các chức năng của chatbot: intent classification, NL2SQL, strategic reasoning, etc.
 */

import 'dotenv/config'
import { classifyIntent, initializeEmbeddings } from './src/module/analyzeChatbot/ai/embedding-intent-classifier.service'
import { isStrategicQuestion } from './src/module/analyzeChatbot/ai/strategic-reasoning.service'

// ============================================================================
// TEST DATA
// ============================================================================

const mockColumns = [
  { name: 'customer_id', displayName: 'Mã khách hàng', dataType: 'VARCHAR' },
  { name: 'customer_name', displayName: 'Tên khách hàng', dataType: 'VARCHAR' },
  { name: 'revenue', displayName: 'Doanh thu', dataType: 'DOUBLE' },
  { name: 'order_count', displayName: 'Số đơn hàng', dataType: 'INTEGER' },
  { name: 'region', displayName: 'Vùng', dataType: 'VARCHAR' },
  { name: 'product_category', displayName: 'Danh mục sản phẩm', dataType: 'VARCHAR' },
  { name: 'order_date', displayName: 'Ngày đặt hàng', dataType: 'DATE' },
  { name: 'total_amount', displayName: 'Tổng tiền', dataType: 'DOUBLE' },
]

// ============================================================================
// TEST CASES
// ============================================================================

interface TestCase {
  question: string
  expectedIntent: string
  category: string
  description?: string
}

const intentTestCases: TestCase[] = [
  // ==================== QUERY INTENT ====================
  { question: 'tổng doanh thu là bao nhiêu', expectedIntent: 'query', category: 'Query - Aggregation' },
  { question: 'có bao nhiêu khách hàng', expectedIntent: 'query', category: 'Query - Count' },
  { question: 'top 10 sản phẩm bán chạy', expectedIntent: 'query', category: 'Query - Ranking' },
  { question: 'doanh thu theo tháng', expectedIntent: 'query', category: 'Query - Group By' },
  { question: 'so sánh doanh thu q1 và q2', expectedIntent: 'query', category: 'Query - Comparison' },
  { question: 'trung bình giá trị đơn hàng', expectedIntent: 'query', category: 'Query - Average' },
  { question: 'khách hàng ở hà nội', expectedIntent: 'query', category: 'Query - Filter' },
  { question: 'liệt kê các đơn hàng', expectedIntent: 'query', category: 'Query - List' },
  { question: 'show me the data', expectedIntent: 'query', category: 'Query - English' },
  { question: 'count total orders', expectedIntent: 'query', category: 'Query - English' },
  { question: 'sum of revenue', expectedIntent: 'query', category: 'Query - English' },
  { question: 'tháng nào có doanh thu cao nhất', expectedIntent: 'query', category: 'Query - Max' },
  { question: 'sản phẩm nào bán chạy nhất', expectedIntent: 'query', category: 'Query - Ranking' },
  { question: 'lọc theo điều kiện', expectedIntent: 'query', category: 'Query - Filter' },
  { question: 'thống kê theo ngày', expectedIntent: 'query', category: 'Query - Group By' },

  // ==================== STRATEGIC INTENT ====================
  { question: 'tại sao doanh thu giảm', expectedIntent: 'strategic', category: 'Strategic - Why' },
  { question: 'why is revenue declining', expectedIntent: 'strategic', category: 'Strategic - Why English' },
  { question: 'nguyên nhân doanh số thấp', expectedIntent: 'strategic', category: 'Strategic - Root Cause' },
  { question: 'làm sao để tăng doanh thu', expectedIntent: 'strategic', category: 'Strategic - How To' },
  { question: 'how to increase sales', expectedIntent: 'strategic', category: 'Strategic - How To English' },
  { question: 'cách cải thiện hiệu suất', expectedIntent: 'strategic', category: 'Strategic - Improvement' },
  { question: 'đề xuất chiến lược kinh doanh', expectedIntent: 'strategic', category: 'Strategic - Recommendation' },
  { question: 'phân tích xu hướng thị trường', expectedIntent: 'strategic', category: 'Strategic - Trend' },
  { question: 'dự đoán doanh thu quý tới', expectedIntent: 'strategic', category: 'Strategic - Forecast' },
  { question: 'khách hàng nào có tiềm năng', expectedIntent: 'strategic', category: 'Strategic - Potential' },
  { question: 'sản phẩm nào nên đẩy mạnh', expectedIntent: 'strategic', category: 'Strategic - Focus' },
  { question: 'phân tích điểm mạnh điểm yếu', expectedIntent: 'strategic', category: 'Strategic - SWOT' },
  { question: 'tối ưu hóa danh mục sản phẩm', expectedIntent: 'strategic', category: 'Strategic - Optimization' },
  { question: 'chiến lược giữ chân khách hàng', expectedIntent: 'strategic', category: 'Strategic - Retention' },
  { question: 'insight từ dữ liệu', expectedIntent: 'strategic', category: 'Strategic - Insight' },
  { question: 'phân tích nguyên nhân', expectedIntent: 'strategic', category: 'Strategic - Root Cause' },
  { question: 'giải pháp cho vấn đề', expectedIntent: 'strategic', category: 'Strategic - Solution' },
  { question: 'rủi ro tiềm ẩn', expectedIntent: 'strategic', category: 'Strategic - Risk' },
  { question: 'cơ hội tăng trưởng', expectedIntent: 'strategic', category: 'Strategic - Opportunity' },

  // ==================== METADATA INTENT ====================
  { question: 'dataset này là gì', expectedIntent: 'metadata', category: 'Metadata - Overview' },
  { question: 'có những cột nào', expectedIntent: 'metadata', category: 'Metadata - Columns' },
  { question: 'giải thích cột revenue', expectedIntent: 'metadata', category: 'Metadata - Column Explain' },
  { question: 'ý nghĩa của cột này', expectedIntent: 'metadata', category: 'Metadata - Column Meaning' },
  { question: 'mô tả dataset', expectedIntent: 'metadata', category: 'Metadata - Description' },
  { question: 'what columns are available', expectedIntent: 'metadata', category: 'Metadata - English' },
  { question: 'describe the dataset', expectedIntent: 'metadata', category: 'Metadata - English' },
  { question: 'schema của bảng', expectedIntent: 'metadata', category: 'Metadata - Schema' },
  { question: 'kiểu dữ liệu của cột', expectedIntent: 'metadata', category: 'Metadata - Data Type' },
  { question: 'dữ liệu này từ đâu', expectedIntent: 'metadata', category: 'Metadata - Source' },

  // ==================== HELP INTENT ====================
  { question: 'làm sao để xem dữ liệu', expectedIntent: 'help', category: 'Help - How To' },
  { question: 'hướng dẫn sử dụng', expectedIntent: 'help', category: 'Help - Guide' },
  { question: 'có thể hỏi gì', expectedIntent: 'help', category: 'Help - What Can Ask' },
  { question: 'tôi có thể làm gì', expectedIntent: 'help', category: 'Help - Capabilities' },
  { question: 'help me', expectedIntent: 'help', category: 'Help - English' },
  { question: 'how to use', expectedIntent: 'help', category: 'Help - English' },
  { question: 'ví dụ câu hỏi', expectedIntent: 'help', category: 'Help - Examples' },
  { question: 'chỉ tôi cách', expectedIntent: 'help', category: 'Help - Show Me' },

  // ==================== GREETING INTENT ====================
  { question: 'xin chào', expectedIntent: 'greeting', category: 'Greeting - Vietnamese' },
  { question: 'chào bạn', expectedIntent: 'greeting', category: 'Greeting - Vietnamese' },
  { question: 'hello', expectedIntent: 'greeting', category: 'Greeting - English' },
  { question: 'hi', expectedIntent: 'greeting', category: 'Greeting - English' },
  { question: 'hey', expectedIntent: 'greeting', category: 'Greeting - Casual' },
  { question: 'chào buổi sáng', expectedIntent: 'greeting', category: 'Greeting - Morning' },
  { question: 'good morning', expectedIntent: 'greeting', category: 'Greeting - English Morning' },

  // ==================== OFF-TOPIC INTENT ====================
  { question: 'thời tiết hôm nay thế nào', expectedIntent: 'off_topic', category: 'Off-topic - Weather' },
  { question: 'tin tức mới nhất', expectedIntent: 'off_topic', category: 'Off-topic - News' },
  { question: 'viết code python cho tôi', expectedIntent: 'off_topic', category: 'Off-topic - Code' },
  { question: 'kể chuyện cười', expectedIntent: 'off_topic', category: 'Off-topic - Joke' },
  { question: 'bạn là ai', expectedIntent: 'off_topic', category: 'Off-topic - Identity' },
  { question: 'what is the weather', expectedIntent: 'off_topic', category: 'Off-topic - English' },
  { question: 'tell me a joke', expectedIntent: 'off_topic', category: 'Off-topic - English' },
  { question: 'công thức nấu phở', expectedIntent: 'off_topic', category: 'Off-topic - Recipe' },
  { question: 'gợi ý phim hay', expectedIntent: 'off_topic', category: 'Off-topic - Movie' },

  // ==================== CLARIFICATION INTENT ====================
  { question: 'cái gì', expectedIntent: 'clarification', category: 'Clarification - What' },
  { question: 'hả', expectedIntent: 'clarification', category: 'Clarification - Huh' },
  { question: '???', expectedIntent: 'clarification', category: 'Clarification - Question Marks' },
  { question: 'không hiểu', expectedIntent: 'clarification', category: 'Clarification - Not Understand' },
  { question: 'ok', expectedIntent: 'clarification', category: 'Clarification - OK' },
  { question: 'ừ', expectedIntent: 'clarification', category: 'Clarification - Yes' },
  { question: 'hmm', expectedIntent: 'clarification', category: 'Clarification - Hmm' },
  { question: '...', expectedIntent: 'clarification', category: 'Clarification - Dots' },
]

// Strategic question detection test cases
const strategicDetectionCases = [
  { question: 'tại sao doanh thu giảm', expected: true },
  { question: 'why is revenue declining', expected: true },
  { question: 'làm sao để tăng doanh thu', expected: true },
  { question: 'đề xuất chiến lược', expected: true },
  { question: 'phân tích xu hướng', expected: true },
  { question: 'dự đoán quý tới', expected: true },
  { question: 'insight từ dữ liệu', expected: true },
  { question: 'tổng doanh thu', expected: false },
  { question: 'top 10 khách hàng', expected: false },
  { question: 'có bao nhiêu đơn hàng', expected: false },
  { question: 'xin chào', expected: false },
  { question: 'dataset này là gì', expected: false },
]

// ============================================================================
// TEST RUNNER
// ============================================================================

interface TestResult {
  passed: boolean
  question: string
  expected: string
  actual: string
  confidence: number
  category: string
}

async function runIntentClassificationTests(): Promise<TestResult[]> {
  console.log('\n' + '='.repeat(80))
  console.log('🧪 INTENT CLASSIFICATION TESTS')
  console.log('='.repeat(80))

  // Initialize embeddings first
  console.log('\n⏳ Initializing embeddings...')
  await initializeEmbeddings()
  console.log('✅ Embeddings initialized!\n')

  const results: TestResult[] = []

  for (const testCase of intentTestCases) {
    const result = await classifyIntent({
      question: testCase.question,
      columns: mockColumns,
      datasetName: 'Test Dataset'
    })

    const passed = result.intent === testCase.expectedIntent
    results.push({
      passed,
      question: testCase.question,
      expected: testCase.expectedIntent,
      actual: result.intent,
      confidence: result.confidence,
      category: testCase.category
    })

    const icon = passed ? '✅' : '❌'
    const confStr = `${(result.confidence * 100).toFixed(0)}%`
    console.log(`${icon} [${testCase.category}] "${testCase.question}"`)
    console.log(`   Expected: ${testCase.expectedIntent} | Actual: ${result.intent} | Confidence: ${confStr}`)
  }

  return results
}

async function runStrategicDetectionTests(): Promise<{ passed: number; failed: number }> {
  console.log('\n' + '='.repeat(80))
  console.log('🎯 STRATEGIC QUESTION DETECTION TESTS')
  console.log('='.repeat(80) + '\n')

  let passed = 0
  let failed = 0

  for (const testCase of strategicDetectionCases) {
    const result = isStrategicQuestion(testCase.question)
    const isCorrect = result === testCase.expected

    if (isCorrect) {
      passed++
      console.log(`✅ "${testCase.question}" → ${result} (expected: ${testCase.expected})`)
    } else {
      failed++
      console.log(`❌ "${testCase.question}" → ${result} (expected: ${testCase.expected})`)
    }
  }

  return { passed, failed }
}

function generateSummary(intentResults: TestResult[], strategicResults: { passed: number; failed: number }) {
  console.log('\n' + '='.repeat(80))
  console.log('📊 TEST SUMMARY')
  console.log('='.repeat(80))

  // Intent Classification Summary
  const intentPassed = intentResults.filter(r => r.passed).length
  const intentFailed = intentResults.filter(r => !r.passed).length
  const intentTotal = intentResults.length
  const intentAccuracy = ((intentPassed / intentTotal) * 100).toFixed(1)

  console.log('\n📌 Intent Classification:')
  console.log(`   Total: ${intentTotal} | Passed: ${intentPassed} | Failed: ${intentFailed}`)
  console.log(`   Accuracy: ${intentAccuracy}%`)

  // Group by intent type
  const byIntent: Record<string, { passed: number; total: number }> = {}
  for (const result of intentResults) {
    if (!byIntent[result.expected]) {
      byIntent[result.expected] = { passed: 0, total: 0 }
    }
    byIntent[result.expected].total++
    if (result.passed) byIntent[result.expected].passed++
  }

  console.log('\n   By Intent Type:')
  for (const [intent, stats] of Object.entries(byIntent)) {
    const acc = ((stats.passed / stats.total) * 100).toFixed(0)
    const icon = stats.passed === stats.total ? '✅' : stats.passed > 0 ? '⚠️' : '❌'
    console.log(`   ${icon} ${intent}: ${stats.passed}/${stats.total} (${acc}%)`)
  }

  // Strategic Detection Summary
  const strategicTotal = strategicResults.passed + strategicResults.failed
  const strategicAccuracy = ((strategicResults.passed / strategicTotal) * 100).toFixed(1)

  console.log('\n📌 Strategic Question Detection:')
  console.log(`   Total: ${strategicTotal} | Passed: ${strategicResults.passed} | Failed: ${strategicResults.failed}`)
  console.log(`   Accuracy: ${strategicAccuracy}%`)

  // Failed cases
  const failedCases = intentResults.filter(r => !r.passed)
  if (failedCases.length > 0) {
    console.log('\n❌ Failed Intent Cases:')
    for (const fc of failedCases) {
      console.log(`   • "${fc.question}"`)
      console.log(`     Expected: ${fc.expected} | Got: ${fc.actual} (${(fc.confidence * 100).toFixed(0)}%)`)
    }
  }

  // Overall
  const totalTests = intentTotal + strategicTotal
  const totalPassed = intentPassed + strategicResults.passed
  const overallAccuracy = ((totalPassed / totalTests) * 100).toFixed(1)

  console.log('\n' + '='.repeat(80))
  console.log(`🎯 OVERALL: ${totalPassed}/${totalTests} tests passed (${overallAccuracy}%)`)
  console.log('='.repeat(80))

  return {
    intentAccuracy: parseFloat(intentAccuracy),
    strategicAccuracy: parseFloat(strategicAccuracy),
    overallAccuracy: parseFloat(overallAccuracy)
  }
}

// ============================================================================
// MAIN
// ============================================================================

async function main() {
  console.log('🚀 Starting Comprehensive Chatbot Tests...\n')
  const startTime = Date.now()

  try {
    // Run intent classification tests
    const intentResults = await runIntentClassificationTests()

    // Run strategic detection tests
    const strategicResults = await runStrategicDetectionTests()

    // Generate summary
    const summary = generateSummary(intentResults, strategicResults)

    const duration = ((Date.now() - startTime) / 1000).toFixed(2)
    console.log(`\n⏱️  Total test time: ${duration}s`)

    // Exit with error if accuracy is too low
    if (summary.overallAccuracy < 70) {
      console.log('\n⚠️  Warning: Overall accuracy is below 70%!')
      process.exit(1)
    }

    console.log('\n✅ All tests completed successfully!')
  } catch (error) {
    console.error('\n❌ Test failed with error:', error)
    process.exit(1)
  }
}

main()
