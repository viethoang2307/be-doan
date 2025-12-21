import Groq from "groq-sdk"

export interface AIReportInput {
  sessionName: string
  datasetName: string
  totalRows: number
  totalColumns: number
  completeness: number
  qualityScore: number
  columns: ColumnSummary[]
  insights: InsightSummary[]
  chatHistory?: ChatSummary[]
}

export interface ColumnSummary {
  name: string
  type: string
  nullPercentage: number
  uniqueCount: number
  min?: number
  max?: number
  mean?: number
}

export interface InsightSummary {
  type: string
  title: string
  description: string
  severity: string
}

export interface ChatSummary {
  question: string
  resultCount: number
}

export interface AIReportOutput {
  executiveSummary: string
  keyFindings: string[]
  dataQualityAnalysis: string
  recommendations: AIRecommendation[]
  suggestedQueries: string[]
  conclusion: string
}

export interface AIRecommendation {
  priority: "high" | "medium" | "low"
  title: string
  description: string
  action: string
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

const REPORT_SYSTEM_PROMPT = `Bạn là chuyên gia phân tích dữ liệu. Nhiệm vụ của bạn là tạo báo cáo phân tích chuyên nghiệp từ thông tin dataset được cung cấp.

# Yêu cầu:
- Viết bằng tiếng Việt, chuyên nghiệp nhưng dễ hiểu
- Executive summary ngắn gọn, tập trung vào điểm quan trọng nhất
- Key findings phải cụ thể, có số liệu
- Recommendations phải actionable, có priority rõ ràng
- Suggested queries giúp user khám phá data sâu hơn

# Response Format (JSON):
{
  "executiveSummary": "Tóm tắt 2-3 câu cho management...",
  "keyFindings": [
    "Finding 1 với số liệu cụ thể",
    "Finding 2...",
    "Finding 3..."
  ],
  "dataQualityAnalysis": "Phân tích chất lượng dữ liệu...",
  "recommendations": [
    {
      "priority": "high|medium|low",
      "title": "Tiêu đề ngắn",
      "description": "Mô tả vấn đề",
      "action": "Hành động cụ thể cần làm"
    }
  ],
  "suggestedQueries": [
    "Câu hỏi gợi ý 1",
    "Câu hỏi gợi ý 2"
  ],
  "conclusion": "Kết luận tổng quan..."
}`

/**
 * Generate AI-powered report content
 */
export async function generateAIReport(input: AIReportInput): Promise<AIReportOutput> {
  const client = getGroqClient()

  const userPrompt = buildReportPrompt(input)

  try {
    const response = await client.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: REPORT_SYSTEM_PROMPT },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.4,
      max_tokens: 2000,
      response_format: { type: "json_object" }
    })

    const content = response.choices[0]?.message?.content?.trim()
    if (!content) {
      return generateFallbackReport(input)
    }

    const result = JSON.parse(content) as AIReportOutput
    return validateReportOutput(result, input)
  } catch (error) {
    console.error("[report-ai] Error generating report:", error)
    return generateFallbackReport(input)
  }
}

/**
 * Build prompt from input data
 */
function buildReportPrompt(input: AIReportInput): string {
  const {
    sessionName,
    datasetName,
    totalRows,
    totalColumns,
    completeness,
    qualityScore,
    columns,
    insights,
    chatHistory
  } = input

  let prompt = `# Thông tin Dataset
- Tên: ${datasetName}
- Session: ${sessionName}
- Số dòng: ${totalRows.toLocaleString()}
- Số cột: ${totalColumns}
- Độ hoàn thiện: ${completeness.toFixed(1)}%
- Điểm chất lượng: ${qualityScore}/100

# Chi tiết các cột (${columns.length} cột):
`

  for (const col of columns.slice(0, 20)) {
    prompt += `- ${col.name} (${col.type}): ${col.nullPercentage.toFixed(1)}% null, ${col.uniqueCount} unique`
    if (col.min !== undefined) {
      prompt += `, min=${col.min}, max=${col.max}, mean=${col.mean?.toFixed(2)}`
    }
    prompt += "\n"
  }

  if (insights.length > 0) {
    prompt += `\n# Insights đã phát hiện (${insights.length}):\n`
    for (const insight of insights.slice(0, 10)) {
      prompt += `- [${insight.severity}] ${insight.title}: ${insight.description}\n`
    }
  }

  if (chatHistory && chatHistory.length > 0) {
    prompt += `\n# Các câu hỏi user đã hỏi:\n`
    for (const chat of chatHistory.slice(0, 10)) {
      prompt += `- "${chat.question}" → ${chat.resultCount} kết quả\n`
    }
  }

  prompt += "\nHãy tạo báo cáo phân tích chi tiết cho dataset này."

  return prompt
}

/**
 * Validate and sanitize AI output
 */
function validateReportOutput(result: AIReportOutput, input: AIReportInput): AIReportOutput {
  // Ensure all required fields exist
  if (!result.executiveSummary) {
    result.executiveSummary = `Dataset ${input.datasetName} gồm ${input.totalRows.toLocaleString()} dòng và ${input.totalColumns} cột với độ hoàn thiện ${input.completeness.toFixed(1)}%.`
  }

  if (!result.keyFindings || result.keyFindings.length === 0) {
    result.keyFindings = [
      `Dataset có ${input.totalRows.toLocaleString()} records`,
      `Độ hoàn thiện dữ liệu: ${input.completeness.toFixed(1)}%`,
      `Điểm chất lượng: ${input.qualityScore}/100`
    ]
  }

  if (!result.dataQualityAnalysis) {
    result.dataQualityAnalysis = `Dữ liệu có độ hoàn thiện ${input.completeness.toFixed(1)}% và điểm chất lượng ${input.qualityScore}/100.`
  }

  if (!result.recommendations || result.recommendations.length === 0) {
    result.recommendations = [{
      priority: "medium",
      title: "Khám phá dữ liệu",
      description: "Tiếp tục phân tích để tìm insights",
      action: "Sử dụng chatbot để đặt câu hỏi về dữ liệu"
    }]
  }

  if (!result.suggestedQueries || result.suggestedQueries.length === 0) {
    result.suggestedQueries = [
      "Tổng quan về dữ liệu",
      "Thống kê theo các nhóm chính",
      "Xu hướng theo thời gian"
    ]
  }

  if (!result.conclusion) {
    result.conclusion = "Dữ liệu đã sẵn sàng để phân tích chi tiết hơn."
  }

  return result
}

/**
 * Fallback report when AI fails
 */
function generateFallbackReport(input: AIReportInput): AIReportOutput {
  const { datasetName, totalRows, totalColumns, completeness, qualityScore, columns, insights } = input

  // Find columns with issues
  const highNullCols = columns.filter((c) => c.nullPercentage > 10)
  const numericCols = columns.filter((c) => c.min !== undefined)

  const keyFindings: string[] = [
    `Dataset gồm ${totalRows.toLocaleString()} dòng và ${totalColumns} cột`,
    `Độ hoàn thiện dữ liệu: ${completeness.toFixed(1)}%`
  ]

  if (highNullCols.length > 0) {
    keyFindings.push(`${highNullCols.length} cột có tỷ lệ null >10%`)
  }

  if (numericCols.length > 0) {
    keyFindings.push(`${numericCols.length} cột số có thể dùng cho phân tích thống kê`)
  }

  const recommendations: AIRecommendation[] = []

  if (highNullCols.length > 0) {
    recommendations.push({
      priority: "high",
      title: "Xử lý dữ liệu thiếu",
      description: `${highNullCols.length} cột có >10% giá trị null`,
      action: "Sử dụng chức năng data cleaning để xử lý missing values"
    })
  }

  if (qualityScore < 80) {
    recommendations.push({
      priority: "medium",
      title: "Cải thiện chất lượng dữ liệu",
      description: `Điểm chất lượng hiện tại: ${qualityScore}/100`,
      action: "Review và clean data trước khi phân tích"
    })
  }

  recommendations.push({
    priority: "low",
    title: "Khám phá dữ liệu",
    description: "Tiếp tục phân tích để tìm insights",
    action: "Đặt câu hỏi qua chatbot để khám phá patterns trong data"
  })

  return {
    executiveSummary: `Dataset "${datasetName}" gồm ${totalRows.toLocaleString()} dòng và ${totalColumns} cột. Độ hoàn thiện ${completeness.toFixed(1)}%, điểm chất lượng ${qualityScore}/100.`,
    keyFindings,
    dataQualityAnalysis: `Dữ liệu có độ hoàn thiện ${completeness.toFixed(1)}%. ${highNullCols.length > 0 ? `Cần chú ý ${highNullCols.length} cột có tỷ lệ null cao.` : "Không có vấn đề nghiêm trọng về missing data."}`,
    recommendations,
    suggestedQueries: [
      "Thống kê tổng quan về dữ liệu",
      "Top 10 giá trị phổ biến nhất",
      "Phân bố dữ liệu theo các nhóm chính"
    ],
    conclusion: `Dữ liệu đã sẵn sàng để phân tích. ${recommendations.length > 0 ? `Có ${recommendations.length} đề xuất cần xem xét.` : ""}`
  }
}
