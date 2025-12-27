/**
 * Embedding-based Intent Classifier
 * Sử dụng sentence embeddings + cosine similarity để phân loại intent
 */

import * as fs from 'fs'
import * as path from 'path'

export type IntentType = 'query' | 'strategic' | 'metadata' | 'help' | 'greeting' | 'off_topic' | 'clarification'

export interface ClassifiedIntent {
  intent: IntentType
  confidence: number
  suggestedResponse?: string
}

export interface ClassifyInput {
  question: string
  columns: Array<{ name: string; displayName?: string; dataType: string }>
  datasetName?: string
}

let embedder: any = null

async function getEmbedder() {
  if (!embedder) {
    const { pipeline } = await import('@xenova/transformers')
    console.log('[embedding] Loading model...')
    embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2')
    console.log('[embedding] Model loaded!')
  }
  return embedder
}

// ============================================================================
// INTENT SAMPLES & EMBEDDINGS
// ============================================================================

let centroidEmbeddings: Map<IntentType, number[]> | null = null

function loadIntentSamples(): Record<IntentType, string[]> {
  const samplesPath = path.join(__dirname, 'intent-samples.json')
  try {
    const data = JSON.parse(fs.readFileSync(samplesPath, 'utf-8'))
    const samples: Record<string, string[]> = {}
    for (const [intent, config] of Object.entries(data.intents) as any) {
      samples[intent] = config.samples
    }
    return samples as Record<IntentType, string[]>
  } catch {
    return {
      query: ['tổng doanh thu', 'top 10', 'có bao nhiêu'],
      strategic: ['tại sao', 'làm sao để', 'đề xuất'],
      metadata: ['dataset này là gì', 'có những cột nào'],
      help: ['hướng dẫn', 'có thể hỏi gì'],
      greeting: ['xin chào', 'hello'],
      off_topic: ['thời tiết', 'kể chuyện'],
      clarification: ['hả', '???'],
    }
  }
}

async function computeCentroids(): Promise<void> {
  if (centroidEmbeddings) return

  const embed = await getEmbedder()
  const samples = loadIntentSamples()
  centroidEmbeddings = new Map()

  for (const [intent, intentSamples] of Object.entries(samples)) {
    const embeddings: number[][] = []
    for (const sample of intentSamples) {
      const output = await embed(sample, { pooling: 'mean', normalize: true })
      embeddings.push(Array.from(output.data))
    }
    // Compute centroid
    const dim = embeddings[0].length
    const centroid = new Array(dim).fill(0)
    for (const emb of embeddings) {
      for (let i = 0; i < dim; i++) centroid[i] += emb[i]
    }
    for (let i = 0; i < dim; i++) centroid[i] /= embeddings.length
    const norm = Math.sqrt(centroid.reduce((s, v) => s + v * v, 0))
    centroidEmbeddings.set(intent as IntentType, centroid.map(v => v / norm))
  }
}

export async function classifyIntent(input: ClassifyInput): Promise<ClassifiedIntent> {
  const q = input.question.trim().toLowerCase()

  // Very short input
  if (q.length <= 2) {
    return { intent: 'clarification', confidence: 0.95, suggestedResponse: 'Bạn có thể mô tả rõ hơn?' }
  }

  await computeCentroids()
  const embed = await getEmbedder()
  const output = await embed(input.question, { pooling: 'mean', normalize: true })
  const questionEmb = Array.from(output.data) as number[]

  // Find best match
  let best: { intent: IntentType; score: number } = { intent: 'query', score: -1 }
  for (const [intent, centroid] of centroidEmbeddings!.entries()) {
    let score = centroid.reduce((sum, v, i) => sum + v * questionEmb[i], 0) // cosine similarity
    // Boost strategic if keywords detected
    if (intent === 'strategic' && /tại sao|why|làm sao|how to|đề xuất|insight|xu hướng|dự đoán/i.test(q)) {
      score += 0.15
    }
    if (score > best.score) best = { intent, score }
  }

  const confidence = Math.min(0.99, Math.max(0.3, (best.score - 0.2) / 0.5 * 0.7 + 0.3))

  // Low confidence → default to query
  if (confidence < 0.5) {
    return { intent: 'clarification', confidence, suggestedResponse: 'Bạn có thể diễn đạt rõ hơn?' }
  }
  if (confidence < 0.65 && !['greeting', 'clarification'].includes(best.intent)) {
    return { intent: 'query', confidence }
  }

  return { intent: best.intent, confidence }
}

export async function initializeEmbeddings(): Promise<void> {
  await computeCentroids()
}
