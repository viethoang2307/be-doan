/**
 * Conversational Response Service
 * Dùng LLM để trả lời các câu hỏi không cần SQL (metadata, help, greeting, off_topic)
 */

import Groq from 'groq-sdk'

let groqClient: Groq | null = null

function getGroqClient(): Groq {
  if (!groqClient) {
    groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY })
  }
  return groqClient
}

export interface ConversationalInput {
  question: string
  intent: string
  columns: Array<{ name: string; displayName?: string; dataType: string; nullPercentage?: number; uniqueCount?: number }>
  datasetName?: string
  totalRows?: number
}

const SYSTEM_PROMPT = `Bạn là trợ lý phân tích dữ liệu thông minh. Trả lời ngắn gọn, thân thiện, bằng tiếng Việt.

Quy tắc:
- Với câu hỏi về dataset/columns: giải thích dựa trên thông tin được cung cấp
- Với câu hỏi help: gợi ý các câu hỏi phù hợp với dataset hiện tại
- Với greeting: chào hỏi và giới thiệu ngắn gọn khả năng
- Với off_topic: từ chối lịch sự và hướng về phân tích dữ liệu
- Dùng emoji phù hợp
- KHÔNG bịa thông tin không có trong context`

export async function generateConversationalResponse(input: ConversationalInput): Promise<string> {
  const { question, intent, columns, datasetName, totalRows } = input

  // Build context
  const numericCols = columns.filter(c => /INT|DOUBLE|FLOAT|DECIMAL/i.test(c.dataType))
  const textCols = columns.filter(c => /VARCHAR|TEXT|STRING/i.test(c.dataType))
  const dateCols = columns.filter(c => /DATE|TIME/i.test(c.dataType))

  const context = `
Dataset: ${datasetName || 'Chưa đặt tên'}
Tổng số dòng: ${totalRows?.toLocaleString('vi-VN') || 'Chưa biết'}
Tổng số cột: ${columns.length}

Cột số (${numericCols.length}): ${numericCols.map(c => c.displayName || c.name).join(', ') || 'Không có'}
Cột text (${textCols.length}): ${textCols.map(c => c.displayName || c.name).join(', ') || 'Không có'}
Cột ngày (${dateCols.length}): ${dateCols.map(c => c.displayName || c.name).join(', ') || 'Không có'}

Chi tiết các cột:
${columns.slice(0, 15).map(c => `- ${c.displayName || c.name} (${c.name}): ${c.dataType}${c.uniqueCount ? `, ${c.uniqueCount} unique` : ''}${c.nullPercentage ? `, ${c.nullPercentage.toFixed(1)}% null` : ''}`).join('\n')}
${columns.length > 15 ? `... và ${columns.length - 15} cột khác` : ''}
`.trim()

  const userPrompt = `Intent: ${intent}
Context về dataset:
${context}

Câu hỏi của user: "${question}"

Trả lời:`

  try {
    const client = getGroqClient()
    const response = await client.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.7,
      max_tokens: 500
    })

    return response.choices[0]?.message?.content?.trim() || getFallbackResponse(intent)
  } catch (error) {
    console.error('[conversational] Error:', error)
    return getFallbackResponse(intent)
  }
}

function getFallbackResponse(intent: string): string {
  switch (intent) {
    case 'greeting':
      return 'Xin chào! 👋 Tôi là trợ lý phân tích dữ liệu. Bạn có thể hỏi tôi về dataset này!'
    case 'help':
      return 'Bạn có thể hỏi về thống kê, xếp hạng, xu hướng, hoặc thông tin dataset.'
    case 'metadata':
      return 'Hãy hỏi cụ thể về cột nào bạn muốn biết!'
    case 'off_topic':
      return 'Xin lỗi, tôi chỉ có thể giúp phân tích dữ liệu trong dataset này.'
    default:
      return 'Bạn có thể mô tả rõ hơn câu hỏi được không?'
  }
}
