import { LRUCache } from "lru-cache"
import OpenAI from "openai"

const embeddingCache = new LRUCache<string, number[]>({
  max: 10000,
  ttl: 1000 * 60 * 60, // 1 hour
})

let openaiClient: OpenAI | null = null

export async function initializeEmbeddingModel(): Promise<void> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY environment variable is required")
  }

  openaiClient = new OpenAI({ apiKey })
  console.log("[embedding] OpenAI client initialized successfully")
}

export async function encodeText(text: string, type: "query" | "document"): Promise<number[]> {
  const cacheKey = `${type}:${text}`
  const cached = embeddingCache.get(cacheKey)
  if (cached) return cached

  if (!openaiClient) {
    throw new Error("OpenAI client not initialized. Call initializeEmbeddingModel() first")
  }

  try {
    const response = await openaiClient.embeddings.create({
      model: "text-embedding-3-small", // Fast, cheap, multilingual
      input: text,
      encoding_format: "float",
    })

    const embedding = response.data[0].embedding
    embeddingCache.set(cacheKey, embedding)
    return embedding
  } catch (error) {
    console.error("[embedding] Error generating embedding:", error)
    const message = error instanceof Error ? error.message : "Unknown error"
    throw new Error(`Failed to generate embedding: ${message}`)
  }
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error("Vectors must have the same length")
  }

  let dotProduct = 0
  let normA = 0
  let normB = 0

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }

  normA = Math.sqrt(normA)
  normB = Math.sqrt(normB)

  if (normA === 0 || normB === 0) return 0
  return dotProduct / (normA * normB)
}

export async function findTopMatches(
  queryText: string,
  documents: Array<{ id: string; text: string }>,
  topK = 5,
): Promise<Array<{ id: string; similarity: number }>> {
  const queryEmbed = await encodeText(queryText, "query")

  const similarities = await Promise.all(
    documents.map(async (doc) => {
      const docEmbed = await encodeText(doc.text, "document")
      return {
        id: doc.id,
        similarity: cosineSimilarity(queryEmbed, docEmbed),
      }
    }),
  )

  return similarities.sort((a, b) => b.similarity - a.similarity).slice(0, topK)
}
