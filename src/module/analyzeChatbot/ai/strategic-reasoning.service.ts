import Groq from 'groq-sdk'

/**
 * Strategic Reasoning Service
 * 
 * Handles business-level questions that require:
 * 1. Query Decomposition - Break complex questions into SQL-able sub-queries
 * 2. Multi-query Execution - Run multiple queries to gather insights
 * 3. Reasoning Layer - Analyze results and generate strategic recommendations
 * 
 * Architecture:
 * User Question (Business-level)
 *     ↓
 * [Query Decomposer] → Tách thành nhiều SQL queries
 *     ↓
 * [SQL Layer] → Chạy các queries, lấy raw data/insights
 *     ↓
 * [Reasoning Layer] → LLM phân tích kết quả, đưa ra chiến lược
 *     ↓
 * Final Response (với đề xuất chiến lược)
 */

let groqClient: Groq | null = null

function getGroqClient(): Groq {
  if (!groqClient) {
    const apiKey = process.env.GROQ_API_KEY
    if (!apiKey) {
      throw new Error('GROQ_API_KEY environment variable is required')
    }
    groqClient = new Groq({ apiKey })
  }
  return groqClient
}

export interface ColumnInfo {
  name: string
  type: string
  displayName?: string
}

export interface DecomposedQuery {
  subQueries: SubQuery[]
  reasoning: string
  isStrategicQuestion: boolean
}

export interface SubQuery {
  id: string
  purpose: string // Mục đích của query này
  sql: string
  dependsOn?: string[] // IDs of queries this depends on
}

export interface QueryInsight {
  queryId: string
  purpose: string
  data: any[]
  summary: string
}

export interface StrategicAnalysis {
  insights: QueryInsight[]
  strategy: string
  recommendations: string[]
  confidence: number
}

/**
 * Detect if a question requires strategic reasoning (not just simple SQL)
 */
export function isStrategicQuestion(question: string): boolean {
  const strategicPatterns = [
    // Strategy/recommendation keywords
    /đề xuất|chiến lược|tối ưu|cải thiện|nên làm gì|recommend|strategy|optimize|improve/i,
    // Analysis keywords
    /phân tích|mối quan hệ|ảnh hưởng|tác động|correlation|relationship|impact|affect/i,
    // Decision keywords
    /quyết định|lựa chọn|nên chọn|decide|choose|which.*best/i,
    // Insight keywords
    /insight|nhận định|kết luận|conclusion|takeaway/i,
    // Why questions
    /tại sao|vì sao|why|nguyên nhân|reason/i,
    // Prediction/forecast
    /dự đoán|xu hướng|forecast|predict|trend.*future/i,
    // Comparison for decision
    /so sánh.*để|compare.*to decide|nên.*hay/i,
  ]

  return strategicPatterns.some(pattern => pattern.test(question))
}


const DECOMPOSE_SYSTEM_PROMPT = `Bạn là chuyên gia phân tích dữ liệu. Nhiệm vụ của bạn là phân tách câu hỏi business-level thành các SQL queries cụ thể.

# Quy tắc:
1. Câu hỏi business-level thường cần NHIỀU queries để trả lời
2. Mỗi sub-query phải có mục đích rõ ràng
3. Sử dụng DuckDB syntax
4. Queries có thể phụ thuộc vào nhau (dependsOn)

# Response Format (JSON):
{
  "isStrategicQuestion": true,
  "reasoning": "Giải thích tại sao cần nhiều queries",
  "subQueries": [
    {
      "id": "q1",
      "purpose": "Mục đích của query này",
      "sql": "SELECT ...",
      "dependsOn": []
    },
    {
      "id": "q2", 
      "purpose": "Mục đích query 2",
      "sql": "SELECT ...",
      "dependsOn": ["q1"]
    }
  ]
}

# Ví dụ:
Câu hỏi: "Đề xuất chiến lược tối ưu vận hành dựa trên mối quan hệ giữa tốc độ giao hàng, mức độ hài lòng và doanh thu"

Response:
{
  "isStrategicQuestion": true,
  "reasoning": "Câu hỏi này cần phân tích mối quan hệ giữa 3 yếu tố, cần nhiều queries để so sánh",
  "subQueries": [
    {
      "id": "q1",
      "purpose": "Phân tích ảnh hưởng của tốc độ giao hàng đến mức độ hài lòng",
      "sql": "SELECT delivery_speed_category, AVG(satisfaction_rating) as avg_rating, COUNT(*) as order_count FROM table GROUP BY delivery_speed_category ORDER BY avg_rating DESC",
      "dependsOn": []
    },
    {
      "id": "q2",
      "purpose": "Phân tích ảnh hưởng của tốc độ giao hàng đến doanh thu",
      "sql": "SELECT delivery_speed_category, AVG(order_value) as avg_order_value, SUM(order_value) as total_revenue FROM table GROUP BY delivery_speed_category",
      "dependsOn": []
    },
    {
      "id": "q3",
      "purpose": "Tìm điểm ngọt - nhóm có cả hài lòng cao và doanh thu tốt",
      "sql": "SELECT delivery_speed_category, AVG(satisfaction_rating) as avg_rating, AVG(order_value) as avg_value, COUNT(*) as orders FROM table GROUP BY delivery_speed_category HAVING AVG(satisfaction_rating) > 3.5 ORDER BY avg_value DESC",
      "dependsOn": []
    }
  ]
}`

/**
 * Decompose a business-level question into multiple SQL queries
 */
export async function decomposeQuestion(
  question: string,
  tableName: string,
  columns: ColumnInfo[]
): Promise<DecomposedQuery> {
  const client = getGroqClient()

  const columnInfo = columns
    .map(c => `${c.name} (${c.type})${c.displayName ? ` - ${c.displayName}` : ''}`)
    .join('\n')

  const userPrompt = `Câu hỏi: "${question}"

Bảng dữ liệu: ${tableName}
Các cột:
${columnInfo}

Hãy phân tách câu hỏi này thành các SQL queries cần thiết.`

  try {
    const response = await client.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: DECOMPOSE_SYSTEM_PROMPT },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.2,
      max_tokens: 2000,
      response_format: { type: 'json_object' }
    })

    const content = response.choices[0]?.message?.content?.trim()
    if (!content) {
      throw new Error('No response from AI')
    }

    const result = JSON.parse(content) as DecomposedQuery

    // Validate and clean SQL
    result.subQueries = result.subQueries.map(sq => ({
      ...sq,
      sql: cleanSQL(sq.sql)
    }))

    return result
  } catch (error) {
    console.error('[decomposeQuestion] Error:', error)
    throw error
  }
}

function cleanSQL(sql: string): string {
  let cleaned = sql.trim()
  if (cleaned.startsWith('```sql')) {
    cleaned = cleaned.replace(/```sql\n?/g, '').replace(/```\n?/g, '').trim()
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/```\n?/g, '').trim()
  }
  return cleaned
}


const REASONING_SYSTEM_PROMPT = `Bạn là chuyên gia phân tích kinh doanh. Nhiệm vụ của bạn là phân tích kết quả từ nhiều queries và đưa ra chiến lược/đề xuất.

# Quy tắc:
1. Phân tích dữ liệu một cách khách quan
2. Tìm patterns và mối quan hệ giữa các insights
3. Đưa ra chiến lược cụ thể, actionable
4. Giải thích lý do đằng sau mỗi đề xuất
5. Sử dụng ngôn ngữ tự nhiên, dễ hiểu
6. Trả lời bằng tiếng Việt

# Response Format (JSON):
{
  "summary": "Tóm tắt ngắn gọn các phát hiện chính",
  "insights": [
    {
      "title": "Tiêu đề insight",
      "finding": "Phát hiện cụ thể từ dữ liệu",
      "implication": "Ý nghĩa của phát hiện này"
    }
  ],
  "strategy": "Chiến lược tổng thể được đề xuất (2-3 câu)",
  "recommendations": [
    "Đề xuất cụ thể 1",
    "Đề xuất cụ thể 2",
    "Đề xuất cụ thể 3"
  ],
  "confidence": 0.85,
  "caveats": "Những lưu ý hoặc hạn chế của phân tích này"
}`

export interface ReasoningInput {
  originalQuestion: string
  queryResults: Array<{
    purpose: string
    data: any[]
    columns: string[]
  }>
}

export interface ReasoningOutput {
  summary: string
  insights: Array<{
    title: string
    finding: string
    implication: string
  }>
  strategy: string
  recommendations: string[]
  confidence: number
  caveats?: string
}

/**
 * Sanitize BigInt values for JSON serialization
 */
function sanitizeBigInt(obj: any): any {
  if (obj === null || obj === undefined) return obj
  if (typeof obj === 'bigint') return obj.toString()
  if (Array.isArray(obj)) return obj.map(sanitizeBigInt)
  if (typeof obj === 'object') {
    const result: any = {}
    for (const [key, value] of Object.entries(obj)) {
      result[key] = sanitizeBigInt(value)
    }
    return result
  }
  return obj
}

/**
 * Generate strategic analysis from multiple query results
 */
export async function generateStrategicAnalysis(input: ReasoningInput): Promise<ReasoningOutput> {
  const client = getGroqClient()

  // Format query results for the prompt (sanitize BigInt values)
  const resultsText = input.queryResults.map((qr, idx) => {
    const dataPreview = sanitizeBigInt(qr.data.slice(0, 10)) // Limit to 10 rows & sanitize
    return `
### Query ${idx + 1}: ${qr.purpose}
Columns: ${qr.columns.join(', ')}
Results (${qr.data.length} rows):
${JSON.stringify(dataPreview, null, 2)}
`
  }).join('\n')

  const userPrompt = `Câu hỏi gốc: "${input.originalQuestion}"

Kết quả từ các queries:
${resultsText}

Dựa trên dữ liệu trên, hãy phân tích và đưa ra chiến lược/đề xuất.`

  try {
    const response = await client.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: REASONING_SYSTEM_PROMPT },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.3,
      max_tokens: 2000,
      response_format: { type: 'json_object' }
    })

    const content = response.choices[0]?.message?.content?.trim()
    if (!content) {
      throw new Error('No response from AI')
    }

    return JSON.parse(content) as ReasoningOutput
  } catch (error) {
    console.error('[generateStrategicAnalysis] Error:', error)
    throw error
  }
}

/**
 * Format strategic analysis into a readable response
 */
export function formatStrategicResponse(analysis: ReasoningOutput): string {
  let response = ''

  // Summary
  response += `📊 **Tóm tắt phân tích:**\n${analysis.summary}\n\n`

  // Key insights
  if (analysis.insights && analysis.insights.length > 0) {
    response += `🔍 **Các phát hiện chính:**\n`
    analysis.insights.forEach((insight, idx) => {
      response += `\n**${idx + 1}. ${insight.title}**\n`
      response += `• Phát hiện: ${insight.finding}\n`
      response += `• Ý nghĩa: ${insight.implication}\n`
    })
    response += '\n'
  }

  // Strategy
  response += `🎯 **Chiến lược đề xuất:**\n${analysis.strategy}\n\n`

  // Recommendations
  if (analysis.recommendations && analysis.recommendations.length > 0) {
    response += `💡 **Các đề xuất cụ thể:**\n`
    analysis.recommendations.forEach((rec, idx) => {
      response += `${idx + 1}. ${rec}\n`
    })
    response += '\n'
  }

  // Caveats
  if (analysis.caveats) {
    response += `⚠️ **Lưu ý:** ${analysis.caveats}\n`
  }

  // Confidence
  response += `\n📈 Độ tin cậy phân tích: ${Math.round(analysis.confidence * 100)}%`

  return response
}
