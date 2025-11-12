import type { Catalog } from "./gcs-catalog"
import { encodeText, cosineSimilarity, initializeEmbeddingModel } from "./embedding"
import { LRUCache } from "lru-cache"

export interface IndexedItem {
  id: string
  type: "column" | "metric"
  text: string
  embedding?: Float32Array
}

export interface SemanticMatch {
  id: string
  type: "column" | "metric"
  similarity: number
}

// Cache semantic indexes per dataset
const indexCache = new LRUCache<string, SemanticIndex>({
  max: 50,
  ttl: 1000 * 60 * 60,
})

export class SemanticIndex {
  datasetId: string
  items: IndexedItem[] = []
  embeddings: Map<string, Float32Array> = new Map()

  constructor(datasetId: string) {
    this.datasetId = datasetId
  }

  async buildFromCatalog(catalog: Catalog): Promise<void> {
    console.log(`[semantic-index] Building index for ${catalog.datasetId}`)

    // Add columns
    for (const table of catalog.tables) {
      for (const col of table.columns) {
        const text = `${col.name} ${col.description || ""} ${col.synonyms.join(" ")}`
        this.items.push({
          id: col.name,
          type: "column",
          text: text.trim(),
        })
      }
    }

    // Add metrics
    for (const metric of catalog.metrics) {
      const text = `${metric.name} ${metric.description || ""} ${metric.synonyms.join(" ")}`
      this.items.push({
        id: metric.name,
        type: "metric",
        text: text.trim(),
      })
    }

    // Encode all items
    console.log(`[semantic-index] Encoding ${this.items.length} items...`)
    for (const item of this.items) {
      const embedding = await encodeText(item.text, "document")
      this.embeddings.set(item.id, embedding)
      item.embedding = embedding
    }

    console.log("[semantic-index] Index built successfully")
  }

  async search(query: string, topK = 5): Promise<SemanticMatch[]> {
    const queryEmbed = await encodeText(query, "query")

    const similarities = this.items
      .map((item) => {
        const itemEmbed = this.embeddings.get(item.id)
        if (!itemEmbed) return { id: item.id, type: item.type, similarity: 0 }

        return {
          id: item.id,
          type: item.type,
          similarity: cosineSimilarity(queryEmbed, itemEmbed),
        }
      })
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK)

    return similarities
  }
}

export { initializeEmbeddingModel }

export async function buildOrGetIndex(catalog: Catalog): Promise<SemanticIndex> {
  const cached = indexCache.get(catalog.datasetId)
  if (cached) {
    console.log(`[semantic-index] Using cached index for ${catalog.datasetId}`)
    return cached
  }

  const index = new SemanticIndex(catalog.datasetId)
  await index.buildFromCatalog(catalog)
  indexCache.set(catalog.datasetId, index)

  return index
}
