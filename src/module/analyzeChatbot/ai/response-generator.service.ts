import Groq from "groq-sdk"

interface GenerateResponseRequest {
  query: string
  sql: string
  results: {
    rows: any[]
    rowCount: number
    columns: string[]
  }
  explanation?: string
}

interface NaturalResponse {
  message: string
  summary?: string
  highlights?: string[]
}

let groqClient: Groq | null = null

function getGroqClient(): Groq {
  if (!groqClient) {
    const apiKey = process.env.GROQ_API_KEY
    if (!apiKey) {
      throw new Error("GROQ_API_KEY environment variable is required")
    }
    groqClient = new Groq({ apiKey })
  }
  return groqClient
}

/**
 * Generate a natural, conversational response based on query results
 */
export async function generateNaturalResponse(request: GenerateResponseRequest): Promise<NaturalResponse> {
  const { query, results, explanation } = request

  // For simple queries with few results, generate response locally
  if (results.rowCount <= 5 && results.columns.length <= 3) {
    return generateSimpleResponse(query, results, explanation)
  }

  try {
    const client = getGroqClient()

    const systemPrompt = `Bạn là một trợ lý phân tích dữ liệu thân thiện. Nhiệm vụ của bạn là tóm tắt kết quả truy vấn một cách tự nhiên, dễ hiểu bằng tiếng Việt.

# Quy tắc:
- Trả lời ngắn gọn, thân thiện như đang nói chuyện
- Highlight những con số quan trọng
- Không lặp lại câu hỏi của người dùng
- Nếu có nhiều dữ liệu, tóm tắt điểm chính
- Sử dụng emoji phù hợp để làm sinh động (nhưng đừng quá nhiều)

# Response Format (JSON):
{
  "message": "Câu trả lời tự nhiên...",
  "summary": "Tóm tắt ngắn (optional)",
  "highlights": ["Điểm nổi bật 1", "Điểm nổi bật 2"] (optional)
}`

    const userPrompt = `Câu hỏi: "${query}"
Số dòng kết quả: ${results.rowCount}
Các cột: ${results.columns.join(", ")}
Dữ liệu mẫu (tối đa 5 dòng đầu):
${JSON.stringify(results.rows.slice(0, 5), null, 2)}

Hãy tạo câu trả lời tự nhiên cho kết quả này.`

    const response = await client.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 500,
      response_format: { type: "json_object" },
    })

    const content = response.choices[0]?.message?.content?.trim()
    if (!content) {
      return generateSimpleResponse(query, results, explanation)
    }

    return JSON.parse(content) as NaturalResponse
  } catch (error) {
    console.error("[response-generator] Error:", error)
    return generateSimpleResponse(query, results, explanation)
  }
}

/**
 * Generate simple response without AI for basic queries
 */
function generateSimpleResponse(
  query: string,
  results: { rows: any[]; rowCount: number; columns: string[] },
  explanation?: string
): NaturalResponse {
  const { rows, rowCount, columns } = results

  // No results
  if (rowCount === 0) {
    return {
      message: "Không tìm thấy dữ liệu nào phù hợp với yêu cầu của bạn. Bạn có thể thử với điều kiện khác nhé! 🔍",
    }
  }

  // Single value result (e.g., COUNT, SUM)
  if (rowCount === 1 && columns.length === 1) {
    const value = rows[0][columns[0]]
    const formattedValue = formatValue(value)
    const columnLabel = formatColumnName(columns[0])
    return {
      message: `${columnLabel} là **${formattedValue}** 📊`,
      summary: explanation,
    }
  }

  // Single row with multiple columns
  if (rowCount === 1) {
    const details = columns.map((col) => {
      const value = rows[0][col]
      return `• ${formatColumnName(col)}: **${formatValue(value)}**`
    })
    return {
      message: `Đây là kết quả cho bạn:\n\n${details.join('\n')}`,
      highlights: details,
    }
  }

  // Multiple rows - provide summary with key insights
  const highlights = generateDataHighlights(rows, columns)
  
  let message = rowCount <= 10
    ? `Mình tìm thấy **${rowCount} kết quả** cho bạn! 📋`
    : `Có **${rowCount.toLocaleString("vi-VN")} kết quả** phù hợp với yêu cầu của bạn 📊`

  if (highlights.length > 0) {
    message += `\n\n📌 **Điểm nổi bật:**\n${highlights.join('\n')}`
  }

  return {
    message,
    summary: explanation,
    highlights,
  }
}

/**
 * Format value for display
 */
function formatValue(value: any): string {
  if (value === null || value === undefined) return 'N/A'
  if (typeof value === 'bigint') return Number(value).toLocaleString('vi-VN')
  if (typeof value === 'number') {
    // Format large numbers with commas
    if (Math.abs(value) >= 1000000) {
      return (value / 1000000).toFixed(1) + 'M'
    }
    if (Math.abs(value) >= 1000) {
      return value.toLocaleString('vi-VN')
    }
    // Format decimals
    if (!Number.isInteger(value)) {
      return value.toFixed(2)
    }
    return value.toLocaleString('vi-VN')
  }
  if (value instanceof Date) {
    return value.toLocaleDateString('vi-VN')
  }
  return String(value)
}

/**
 * Format column name to be more readable
 */
function formatColumnName(name: string): string {
  // Convert snake_case or camelCase to readable format
  return name
    .replace(/_/g, ' ')
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, str => str.toUpperCase())
    .trim()
}

/**
 * Generate highlights from data
 */
function generateDataHighlights(rows: any[], columns: string[]): string[] {
  const highlights: string[] = []
  
  if (rows.length === 0) return highlights

  // Find numeric columns for statistics
  const numericColumns = columns.filter(col => {
    const value = rows[0][col]
    return typeof value === 'number' || typeof value === 'bigint'
  })

  // Calculate stats for first numeric column
  if (numericColumns.length > 0) {
    const col = numericColumns[0]
    const values = rows.map(r => Number(r[col])).filter(v => !isNaN(v))
    
    if (values.length > 0) {
      const max = Math.max(...values)
      const min = Math.min(...values)
      const sum = values.reduce((a, b) => a + b, 0)
      const avg = sum / values.length

      // Find row with max value
      const maxRow = rows.find(r => Number(r[col]) === max)
      const labelCol = columns.find(c => c !== col && typeof rows[0][c] === 'string')
      
      if (maxRow && labelCol) {
        highlights.push(`• Cao nhất: **${maxRow[labelCol]}** với ${formatColumnName(col)} = **${formatValue(max)}**`)
      }
      
      if (rows.length > 3) {
        highlights.push(`• Trung bình ${formatColumnName(col)}: **${formatValue(avg)}**`)
        highlights.push(`• Tổng ${formatColumnName(col)}: **${formatValue(sum)}**`)
      }
    }
  }

  return highlights.slice(0, 3) // Max 3 highlights
}

/**
 * Generate clarification message variations
 */
export function generateClarificationMessage(baseQuestion?: string): string {
  const variations = [
    "Bạn có thể mô tả rõ hơn được không?",
    "Mình cần thêm thông tin để giúp bạn tốt hơn nhé!",
    "Câu hỏi hơi chung, bạn có thể cho mình biết cụ thể hơn không?",
    "Bạn muốn xem thông tin gì cụ thể? Mình sẽ giúp bạn ngay!",
  ]

  if (baseQuestion) {
    return baseQuestion
  }

  return variations[Math.floor(Math.random() * variations.length)]
}

/**
 * Generate error message in a friendly way
 */
export function generateFriendlyErrorMessage(error: string): string {
  if (error.includes("no such table") || error.includes("does not exist")) {
    return "Hmm, mình không tìm thấy bảng dữ liệu này. Bạn có thể kiểm tra lại tên bảng không? 🤔"
  }

  if (error.includes("no such column")) {
    return "Cột dữ liệu này không tồn tại. Bạn thử hỏi theo cách khác xem sao nhé! 💡"
  }

  if (error.includes("syntax error")) {
    return "Có lỗi xảy ra khi xử lý câu hỏi. Bạn thử diễn đạt lại câu hỏi được không? 🔄"
  }

  return "Có lỗi xảy ra khi xử lý yêu cầu của bạn. Bạn thử lại hoặc hỏi theo cách khác nhé! 🙏"
}
