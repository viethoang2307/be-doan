import Groq from 'groq-sdk'

/**
 * Natural Language Result Explainer
 * Generates human-readable explanations for query results
 */

let groqClient: Groq | null = null

export interface ExplainRequest {
  query: string
  sql: string
  results: any[]
  columns: string[]
  rowCount: number
  executionTime: number
}

export interface ExplainResponse {
  summary: string
  insights: string[]
  suggestions: string[]
}

export class ResultExplainerService {
  /**
   * Initialize Groq client
   */
  static initialize(): void {
    const apiKey = process.env.GROQ_API_KEY
    if (apiKey && !groqClient) {
      groqClient = new Groq({ apiKey })
    }
  }

  /**
   * Generate natural language explanation for query results
   */
  static async explainResults(request: ExplainRequest): Promise<ExplainResponse> {
    const { query, results, columns, rowCount, executionTime } = request

    // Quick explanation without AI for simple cases
    if (rowCount === 0) {
      return {
        summary: 'Không tìm thấy kết quả nào phù hợp với yêu cầu của bạn.',
        insights: ['Thử mở rộng điều kiện tìm kiếm hoặc kiểm tra lại dữ liệu'],
        suggestions: ['Xem tất cả dữ liệu', 'Thử với điều kiện khác']
      }
    }

    if (rowCount === 1 && columns.length === 1) {
      const value = results[0][columns[0]]
      return {
        summary: `Kết quả: ${this.formatValue(value)}`,
        insights: [],
        suggestions: ['Xem chi tiết theo nhóm', 'So sánh với khoảng thời gian khác']
      }
    }

    // Use AI for complex explanations
    if (groqClient && rowCount > 1) {
      try {
        return await this.generateAIExplanation(request)
      } catch (error) {
        console.error('[result-explainer] AI explanation failed:', error)
      }
    }

    // Rule-based explanation
    return this.generateRuleBasedExplanation(request)
  }

  /**
   * Generate AI-powered explanation
   */
  private static async generateAIExplanation(request: ExplainRequest): Promise<ExplainResponse> {
    const { query, results, columns, rowCount } = request
    const sampleData = results.slice(0, 5)
    const dataPreview = JSON.stringify(sampleData, null, 2)

    const prompt = `Analyze this data query result and provide a brief explanation in Vietnamese.

User Question: "${query}"
Columns: ${columns.join(', ')}
Total Rows: ${rowCount}
Sample Data:
${dataPreview}

Respond with JSON:
{
  "summary": "Brief 1-2 sentence summary",
  "insights": ["Key insight 1", "Key insight 2"],
  "suggestions": ["Follow-up question 1", "Follow-up question 2"]
}

Keep it concise.`

    const response = await groqClient!.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 500,
      response_format: { type: 'json_object' }
    })

    const content = response.choices[0]?.message?.content
    if (content) {
      return JSON.parse(content) as ExplainResponse
    }
    throw new Error('No response from AI')
  }

  /**
   * Generate rule-based explanation (fallback)
   */
  private static generateRuleBasedExplanation(request: ExplainRequest): ExplainResponse {
    const { query, results, columns, rowCount, executionTime } = request
    const insights: string[] = []
    const suggestions: string[] = []

    const numericColumns = columns.filter(col => 
      typeof results[0]?.[col] === 'number' || !isNaN(Number(results[0]?.[col]))
    )

    let summary = `Tìm thấy ${rowCount} kết quả`
    if (executionTime < 100) {
      summary += ` trong ${executionTime}ms.`
    } else {
      summary += '.'
    }

    if (numericColumns.length > 0) {
      const col = numericColumns[0]
      const values = results.map(r => Number(r[col])).filter(v => !isNaN(v))
      
      if (values.length > 0) {
        const sum = values.reduce((a, b) => a + b, 0)
        const avg = sum / values.length
        const max = Math.max(...values)
        const min = Math.min(...values)

        insights.push(`${col}: Tổng ${this.formatValue(sum)}, TB ${this.formatValue(avg)}`)
        if (max !== min) {
          insights.push(`Khoảng giá trị: ${this.formatValue(min)} - ${this.formatValue(max)}`)
        }
      }
    }

    if (query.toLowerCase().includes('group') || query.toLowerCase().includes('theo')) {
      const firstCol = columns[0]
      const uniqueGroups = new Set(results.map(r => r[firstCol])).size
      insights.push(`Có ${uniqueGroups} nhóm khác nhau`)
    }

    if (query.toLowerCase().includes('top') || query.toLowerCase().includes('cao nhất')) {
      suggestions.push('Xem thêm chi tiết của mục đầu tiên')
      suggestions.push('So sánh với khoảng thời gian trước')
    } else {
      suggestions.push('Lọc theo điều kiện cụ thể')
      suggestions.push('Xem thống kê tổng hợp')
    }

    return { summary, insights, suggestions }
  }

  private static formatValue(value: any): string {
    if (value === null || value === undefined) return 'N/A'
    if (typeof value === 'number') {
      if (Number.isInteger(value)) return value.toLocaleString('vi-VN')
      return value.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
    }
    return String(value)
  }

  static generateQuickStats(results: any[], columns: string[]): Record<string, any> {
    const stats: Record<string, any> = { rowCount: results.length, columnCount: columns.length }
    if (results.length === 0) return stats

    for (const col of columns) {
      const values = results.map(r => r[col])
      const numericValues = values.map(v => Number(v)).filter(v => !isNaN(v))

      if (numericValues.length === values.length && numericValues.length > 0) {
        stats[col] = {
          type: 'numeric',
          min: Math.min(...numericValues),
          max: Math.max(...numericValues),
          avg: numericValues.reduce((a, b) => a + b, 0) / numericValues.length,
          sum: numericValues.reduce((a, b) => a + b, 0)
        }
      } else {
        stats[col] = {
          type: 'categorical',
          uniqueCount: new Set(values).size,
          topValues: Array.from(new Set(values)).slice(0, 5)
        }
      }
    }
    return stats
  }
}
