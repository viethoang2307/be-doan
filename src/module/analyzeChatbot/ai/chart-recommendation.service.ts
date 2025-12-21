import Groq from 'groq-sdk'

/**
 * Helper function to convert BigInt values to strings for JSON serialization
 */
function sanitizeForJSON(obj: any): any {
  if (obj === null || obj === undefined) return obj
  if (typeof obj === 'bigint') return obj.toString()
  if (Array.isArray(obj)) return obj.map(sanitizeForJSON)
  if (typeof obj === 'object') {
    const result: any = {}
    for (const [key, value] of Object.entries(obj)) {
      result[key] = sanitizeForJSON(value)
    }
    return result
  }
  return obj
}

export type ChartType =
  | 'bar'
  | 'line'
  | 'pie'
  | 'donut'
  | 'scatter'
  | 'area'
  | 'stacked_bar'
  | 'histogram'
  | 'heatmap'
  | 'table'

export interface ChartRecommendation {
  type: ChartType
  title: string
  subtitle?: string
  description: string
  xAxis: string
  yAxis: string
  config: ChartConfig
  insights?: string[]
  confidence: number
}

export interface ChartConfig {
  colors?: string[]
  showLegend?: boolean
  showGrid?: boolean
  showLabels?: boolean
  labelFormat?: string
  valueFormat?: string
  dateFormat?: string
  sortBy?: 'value' | 'label' | 'none'
  sortOrder?: 'asc' | 'desc'
  limit?: number
  stacked?: boolean
  annotations?: ChartAnnotation[]
}


export interface ChartAnnotation {
  type: 'max' | 'min' | 'average' | 'threshold' | 'trend'
  label: string
  value?: number
  color?: string
}

interface RecommendationRequest {
  userQuery: string
  columns: string[]
  rows: any[]
  rowCount: number
  columnTypes: Record<string, 'numeric' | 'string' | 'date' | 'boolean'>
}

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

const CHART_SYSTEM_PROMPT = `Bạn là chuyên gia data visualization. Nhiệm vụ của bạn là phân tích dữ liệu và đề xuất loại biểu đồ phù hợp nhất.

# Các loại biểu đồ có sẵn:
- bar: So sánh giá trị giữa các categories (top N, ranking)
- line: Hiển thị trend theo thời gian
- area: Giống line nhưng cho cumulative/stacked data
- pie: Tỷ lệ phần trăm (< 7 categories)
- donut: Giống pie nhưng đẹp hơn, có thể hiển thị tổng ở giữa
- scatter: Mối quan hệ giữa 2 biến số
- stacked_bar: So sánh nhiều series cùng lúc
- histogram: Phân bố của 1 biến số
- heatmap: Ma trận tương quan hoặc pivot table
- table: Khi data phức tạp hoặc không phù hợp visualize

# Quy tắc chọn chart:
1. Trend theo thời gian → line hoặc area
2. So sánh categories → bar (horizontal nếu tên dài)
3. Tỷ lệ/phần trăm → pie (< 7 items) hoặc donut
4. Top N ranking → bar (sorted)
5. Phân bố dữ liệu → histogram
6. Correlation → scatter hoặc heatmap
7. Nhiều series → stacked_bar hoặc grouped bar
8. Data phức tạp/chi tiết → table

# Response Format (JSON):
{
  "type": "bar",
  "title": "Tiêu đề ngắn gọn bằng tiếng Việt",
  "subtitle": "Mô tả thêm (optional)",
  "description": "Giải thích chart này hiển thị gì",
  "xAxis": "tên cột cho trục X",
  "yAxis": "tên cột cho trục Y",
  "config": {
    "colors": ["#3B82F6", "#10B981", "#F59E0B"],
    "showLegend": true,
    "showGrid": true,
    "showLabels": true,
    "valueFormat": "number|currency|percent",
    "dateFormat": "DD/MM/YYYY",
    "sortBy": "value|label|none",
    "sortOrder": "asc|desc",
    "limit": 10
  },
  "insights": ["Insight 1 từ data", "Insight 2"],
  "confidence": 0.9
}`

/**
 * Analyze data and recommend best chart type using AI
 */
export async function recommendChart(request: RecommendationRequest): Promise<ChartRecommendation> {
  const { userQuery, columns, rows, rowCount, columnTypes } = request

  const client = getGroqClient()

  // Prepare data sample for AI (sanitize BigInt values)
  const sampleRows = sanitizeForJSON(rows.slice(0, 10))
  const columnInfo = columns.map((col) => `${col} (${columnTypes[col] || 'unknown'})`).join(', ')

  const userPrompt = `Câu hỏi người dùng: "${userQuery}"

Thông tin dữ liệu:
- Số dòng: ${rowCount}
- Các cột: ${columnInfo}
- Dữ liệu mẫu (${sampleRows.length} dòng đầu):
${JSON.stringify(sampleRows, null, 2)}

Hãy đề xuất loại biểu đồ phù hợp nhất và cấu hình chi tiết.`

  const response = await client.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [
      { role: 'system', content: CHART_SYSTEM_PROMPT },
      { role: 'user', content: userPrompt }
    ],
    temperature: 0.3,
    max_tokens: 800,
    response_format: { type: 'json_object' }
  })

  const content = response.choices[0]?.message?.content?.trim()
  if (!content) {
    throw new Error('No response from AI for chart recommendation')
  }

  const result = JSON.parse(content) as ChartRecommendation

  // Validate and sanitize response
  return validateAndSanitize(result, columns)
}

/**
 * Validate and sanitize AI response
 */
function validateAndSanitize(result: ChartRecommendation, columns: string[]): ChartRecommendation {
  const validTypes: ChartType[] = [
    'bar',
    'line',
    'pie',
    'donut',
    'scatter',
    'area',
    'stacked_bar',
    'histogram',
    'heatmap',
    'table'
  ]

  // Validate chart type
  if (!validTypes.includes(result.type)) {
    result.type = 'bar'
  }

  // Validate axes exist in columns
  if (!columns.includes(result.xAxis)) {
    result.xAxis = columns[0]
  }
  if (!columns.includes(result.yAxis) && result.yAxis !== 'count') {
    result.yAxis = columns[1] || columns[0]
  }

  // Ensure config exists
  if (!result.config) {
    result.config = {
      showLegend: true,
      showGrid: true,
      showLabels: true
    }
  }

  // Ensure confidence is valid
  if (typeof result.confidence !== 'number' || result.confidence < 0 || result.confidence > 1) {
    result.confidence = 0.8
  }

  return result
}

/**
 * Detect column types from data
 */
export function detectColumnTypes(
  columns: string[],
  rows: any[]
): Record<string, 'numeric' | 'string' | 'date' | 'boolean'> {
  const types: Record<string, 'numeric' | 'string' | 'date' | 'boolean'> = {}

  for (const col of columns) {
    const sampleValues = rows
      .slice(0, 20)
      .map((r) => r[col])
      .filter((v) => v != null)

    if (sampleValues.length === 0) {
      types[col] = 'string'
      continue
    }

    const firstValue = sampleValues[0]

    if (typeof firstValue === 'bigint' || typeof firstValue === 'number' || !isNaN(Number(firstValue))) {
      types[col] = 'numeric'
    } else if (typeof firstValue === 'boolean') {
      types[col] = 'boolean'
    } else if (isDateValue(firstValue)) {
      types[col] = 'date'
    } else {
      types[col] = 'string'
    }
  }

  return types
}

function isDateValue(value: any): boolean {
  if (value instanceof Date) return true
  if (typeof value !== 'string') return false

  // Check common date patterns
  const datePatterns = [
    /^\d{4}-\d{2}-\d{2}/, // ISO date
    /^\d{2}\/\d{2}\/\d{4}/, // DD/MM/YYYY
    /^\d{2}-\d{2}-\d{4}/ // DD-MM-YYYY
  ]

  return datePatterns.some((p) => p.test(value))
}
