/**
 * Query Suggestions Service
 * Generates AI-powered query suggestions with difficulty levels
 */

import Groq from 'groq-sdk'

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
})

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'expert'

export interface QuerySuggestion {
  question: string
  description: string
  difficulty: DifficultyLevel
  category: 'basic' | 'aggregation' | 'comparison' | 'trend' | 'advanced' | 'strategic'
  expectedComplexity: string // e.g., "Simple SELECT", "GROUP BY", "Multiple JOINs", etc.
}

export interface SuggestionsInput {
  columns: Array<{
    name: string
    type: string
    displayName?: string
    sampleValues?: any[]
    nullPercentage?: number
    uniqueCount?: number
  }>
  tableName: string
  totalRows: number
  datasetDescription?: string
}

export interface SuggestionsOutput {
  suggestions: QuerySuggestion[]
  byDifficulty: {
    easy: QuerySuggestion[]
    medium: QuerySuggestion[]
    hard: QuerySuggestion[]
    expert: QuerySuggestion[]
  }
}

/**
 * Generate query suggestions using AI with difficulty levels
 */
export async function generateQuerySuggestions(input: SuggestionsInput): Promise<SuggestionsOutput> {
  const { columns, tableName, totalRows, datasetDescription } = input

  // Build column info for prompt
  const columnInfo = columns.map(col => {
    let info = `- ${col.name} (${col.type})`
    if (col.displayName) info += ` [${col.displayName}]`
    if (col.sampleValues && col.sampleValues.length > 0) {
      info += ` - Ví dụ: ${col.sampleValues.slice(0, 3).join(', ')}`
    }
    if (col.uniqueCount) info += ` - ${col.uniqueCount} giá trị unique`
    return info
  }).join('\n')

  // Identify column types for better suggestions
  const numericCols = columns.filter(c => 
    ['INTEGER', 'DOUBLE', 'DECIMAL', 'BIGINT', 'FLOAT', 'REAL'].some(t => c.type.toUpperCase().includes(t))
  )
  const stringCols = columns.filter(c => 
    ['VARCHAR', 'TEXT', 'STRING', 'CHAR'].some(t => c.type.toUpperCase().includes(t))
  )
  const dateCols = columns.filter(c => 
    ['DATE', 'TIMESTAMP', 'TIME'].some(t => c.type.toUpperCase().includes(t))
  )

  const prompt = `Bạn là chuyên gia phân tích dữ liệu. Hãy tạo các câu hỏi gợi ý cho người dùng để phân tích dataset.

## Thông tin Dataset
- Tên bảng: ${tableName}
- Số dòng: ${totalRows.toLocaleString()}
${datasetDescription ? `- Mô tả: ${datasetDescription}` : ''}

## Các cột dữ liệu
${columnInfo}

## Phân loại cột
- Cột số: ${numericCols.map(c => c.name).join(', ') || 'Không có'}
- Cột text: ${stringCols.map(c => c.name).join(', ') || 'Không có'}
- Cột ngày: ${dateCols.map(c => c.name).join(', ') || 'Không có'}

## Yêu cầu
Tạo 12 câu hỏi gợi ý với 4 mức độ khó (mỗi mức 3 câu):

### 1. EASY (Dễ) - Cho người mới bắt đầu
- Câu hỏi đơn giản, trực tiếp
- Chỉ cần SELECT cơ bản, COUNT, SUM đơn giản
- Ví dụ: "Có bao nhiêu dòng dữ liệu?", "Cho xem 10 dòng đầu tiên"

### 2. MEDIUM (Trung bình) - Phân tích cơ bản
- Sử dụng GROUP BY, ORDER BY
- Aggregation đơn giản (SUM, AVG, COUNT)
- Ví dụ: "Top 10 theo X", "Tổng Y theo Z"

### 3. HARD (Khó) - Phân tích nâng cao
- So sánh, tính toán phức tạp
- Multiple aggregations, HAVING
- Phân tích xu hướng, tỷ lệ phần trăm
- Ví dụ: "So sánh X giữa các nhóm", "Tỷ lệ tăng trưởng"

### 4. EXPERT (Chuyên gia) - Phân tích chiến lược
- Câu hỏi business insight sâu
- Yêu cầu nhiều bước phân tích
- Đề xuất hành động, dự đoán
- Ví dụ: "Phân tích RFM khách hàng", "Dự đoán xu hướng", "Đề xuất chiến lược"

## Output Format (JSON)
{
  "suggestions": [
    {
      "question": "Câu hỏi bằng tiếng Việt",
      "description": "Mô tả ngắn về câu hỏi này giúp gì",
      "difficulty": "easy|medium|hard|expert",
      "category": "basic|aggregation|comparison|trend|advanced|strategic",
      "expectedComplexity": "Mô tả độ phức tạp SQL"
    }
  ]
}

Chỉ trả về JSON, không có text khác.`

  try {
    const response = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        {
          role: 'system',
          content: 'Bạn là AI assistant chuyên tạo câu hỏi phân tích dữ liệu. Luôn trả về JSON hợp lệ.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 2000,
      response_format: { type: 'json_object' }
    })

    const content = response.choices[0]?.message?.content || ''
    
    // Parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      console.error('[query-suggestions] Failed to parse AI response, using fallback')
      return generateFallbackSuggestions(input)
    }

    const parsed = JSON.parse(jsonMatch[0])
    const suggestions: QuerySuggestion[] = parsed.suggestions || []

    // Organize by difficulty
    const byDifficulty = {
      easy: suggestions.filter(s => s.difficulty === 'easy'),
      medium: suggestions.filter(s => s.difficulty === 'medium'),
      hard: suggestions.filter(s => s.difficulty === 'hard'),
      expert: suggestions.filter(s => s.difficulty === 'expert')
    }

    console.log(`[query-suggestions] Generated ${suggestions.length} suggestions`)

    return { suggestions, byDifficulty }
  } catch (error) {
    console.error('[query-suggestions] AI error:', error)
    return generateFallbackSuggestions(input)
  }
}

/**
 * Generate fallback suggestions when AI fails
 */
function generateFallbackSuggestions(input: SuggestionsInput): SuggestionsOutput {
  const { columns } = input
  
  const numericCols = columns.filter(c => 
    ['INTEGER', 'DOUBLE', 'DECIMAL', 'BIGINT'].some(t => c.type.toUpperCase().includes(t))
  )
  const stringCols = columns.filter(c => 
    ['VARCHAR', 'TEXT'].some(t => c.type.toUpperCase().includes(t))
  )
  const dateCols = columns.filter(c => 
    ['DATE', 'TIMESTAMP'].some(t => c.type.toUpperCase().includes(t))
  )

  const suggestions: QuerySuggestion[] = []

  // Easy questions
  suggestions.push({
    question: 'Cho xem 10 dòng dữ liệu đầu tiên',
    description: 'Xem nhanh cấu trúc và mẫu dữ liệu',
    difficulty: 'easy',
    category: 'basic',
    expectedComplexity: 'SELECT * LIMIT 10'
  })

  suggestions.push({
    question: 'Có bao nhiêu dòng dữ liệu?',
    description: 'Đếm tổng số bản ghi trong dataset',
    difficulty: 'easy',
    category: 'basic',
    expectedComplexity: 'COUNT(*)'
  })

  if (numericCols.length > 0) {
    const col = numericCols[0]
    suggestions.push({
      question: `Tổng ${col.displayName || col.name} là bao nhiêu?`,
      description: `Tính tổng giá trị của cột ${col.displayName || col.name}`,
      difficulty: 'easy',
      category: 'aggregation',
      expectedComplexity: 'SUM(column)'
    })
  }

  // Medium questions
  if (stringCols.length > 0 && numericCols.length > 0) {
    const strCol = stringCols[0]
    const numCol = numericCols[0]
    
    suggestions.push({
      question: `Top 10 ${strCol.displayName || strCol.name} có ${numCol.displayName || numCol.name} cao nhất`,
      description: 'Xếp hạng theo giá trị cao nhất',
      difficulty: 'medium',
      category: 'aggregation',
      expectedComplexity: 'GROUP BY + ORDER BY DESC LIMIT 10'
    })

    suggestions.push({
      question: `${numCol.displayName || numCol.name} trung bình theo ${strCol.displayName || strCol.name}`,
      description: 'Phân tích trung bình theo nhóm',
      difficulty: 'medium',
      category: 'aggregation',
      expectedComplexity: 'AVG() GROUP BY'
    })
  }

  if (dateCols.length > 0 && numericCols.length > 0) {
    const dateCol = dateCols[0]
    const numCol = numericCols[0]
    
    suggestions.push({
      question: `${numCol.displayName || numCol.name} theo tháng`,
      description: 'Xem xu hướng theo thời gian',
      difficulty: 'medium',
      category: 'trend',
      expectedComplexity: 'GROUP BY MONTH(date)'
    })
  }

  // Hard questions
  if (stringCols.length >= 2 && numericCols.length > 0) {
    suggestions.push({
      question: `So sánh ${numericCols[0].displayName || numericCols[0].name} giữa các ${stringCols[0].displayName || stringCols[0].name}`,
      description: 'Phân tích so sánh giữa các nhóm',
      difficulty: 'hard',
      category: 'comparison',
      expectedComplexity: 'Multiple GROUP BY + comparison'
    })
  }

  if (numericCols.length >= 2) {
    suggestions.push({
      question: `Tỷ lệ ${numericCols[0].displayName || numericCols[0].name} trên ${numericCols[1].displayName || numericCols[1].name}`,
      description: 'Tính toán tỷ lệ giữa các chỉ số',
      difficulty: 'hard',
      category: 'advanced',
      expectedComplexity: 'Calculated ratio'
    })
  }

  suggestions.push({
    question: 'Phân tích phân bố dữ liệu theo các nhóm chính',
    description: 'Hiểu cấu trúc phân bố của dataset',
    difficulty: 'hard',
    category: 'advanced',
    expectedComplexity: 'Distribution analysis'
  })

  // Expert questions
  suggestions.push({
    question: 'Phân tích xu hướng và đề xuất hành động cải thiện',
    description: 'Phân tích chiến lược với recommendations',
    difficulty: 'expert',
    category: 'strategic',
    expectedComplexity: 'Multi-query strategic analysis'
  })

  suggestions.push({
    question: 'Những insight quan trọng nhất từ dữ liệu này là gì?',
    description: 'Tổng hợp các phát hiện quan trọng',
    difficulty: 'expert',
    category: 'strategic',
    expectedComplexity: 'Comprehensive analysis'
  })

  suggestions.push({
    question: 'Dự đoán xu hướng trong tương lai dựa trên dữ liệu hiện tại',
    description: 'Phân tích dự báo và trend',
    difficulty: 'expert',
    category: 'strategic',
    expectedComplexity: 'Trend prediction analysis'
  })

  // Organize by difficulty
  const byDifficulty = {
    easy: suggestions.filter(s => s.difficulty === 'easy'),
    medium: suggestions.filter(s => s.difficulty === 'medium'),
    hard: suggestions.filter(s => s.difficulty === 'hard'),
    expert: suggestions.filter(s => s.difficulty === 'expert')
  }

  return { suggestions, byDifficulty }
}

/**
 * Get difficulty label in Vietnamese
 */
export function getDifficultyLabel(difficulty: DifficultyLevel): string {
  const labels: Record<DifficultyLevel, string> = {
    easy: '🟢 Dễ',
    medium: '🟡 Trung bình',
    hard: '🟠 Khó',
    expert: '🔴 Chuyên gia'
  }
  return labels[difficulty]
}

/**
 * Get category label in Vietnamese
 */
export function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    basic: 'Cơ bản',
    aggregation: 'Tổng hợp',
    comparison: 'So sánh',
    trend: 'Xu hướng',
    advanced: 'Nâng cao',
    strategic: 'Chiến lược'
  }
  return labels[category] || category
}
