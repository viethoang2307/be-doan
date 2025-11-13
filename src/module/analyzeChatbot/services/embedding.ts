import { env, type AutoTokenizer, type CLIPTextModelWithProjection } from "@xenova/transformers"
import { LRUCache } from "lru-cache"

// Configure transformers to allow downloading models
env.allowLocalModels = true
env.allowRemoteModels = true
env.useFS = true

const MODEL_ID = "Xenova/multilingual-e5-small"
const embeddingCache = new LRUCache<string, Float32Array>({
  max: 10000,
  ttl: 1000 * 60 * 60, // 1 hour
})

let model: CLIPTextModelWithProjection | null = null
let tokenizer: AutoTokenizer | null = null

export async function initializeEmbeddingModel(): Promise<void> {
  console.log("[embedding] Loading multilingual-e5-small model...")

  const { pipeline } = await import("@xenova/transformers")
  const extractor = await pipeline("feature-extraction", MODEL_ID)

  model = extractor.model
  tokenizer = extractor.tokenizer

  console.log("[embedding] Model loaded successfully")
}

export async function encodeText(text: string, type: "query" | "document"): Promise<Float32Array> {
  const cacheKey = `${type}:${text}`
  const cached = embeddingCache.get(cacheKey)
  if (cached) return cached

  if (!model || !tokenizer) {
    throw new Error("Embedding model not initialized")
  }

  // Prefix as per E5 convention
  const prefix = type === "query" ? "query: " : "passage: "
  const input = prefix + text

  // Tokenize
  const encoded = tokenizer(input, { padding: true, truncation: true })

  // Forward pass
  const output = await model(encoded)
  const embedding = output.last_hidden_state.data as Float32Array

  embeddingCache.set(cacheKey, embedding)
  return embedding
}

export function cosineSimilarity(a: Float32Array, b: Float32Array): number {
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
