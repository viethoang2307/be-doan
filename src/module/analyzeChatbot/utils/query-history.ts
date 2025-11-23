// Query history for learning user patterns
import { LRUCache } from "lru-cache"

export interface QueryRecord {
  id: string
  datasetId: string
  userId?: string
  query: string
  sql: string
  timestamp: number
  success: boolean
  executionTime: number
}

export interface QuerySuggestion {
  query: string
  sql: string
  frequency: number
  lastUsed: number
}

// In-memory history cache
const historyCache = new LRUCache<string, QueryRecord[]>({
  max: 100,
  ttl: 1000 * 60 * 60 * 24, // 24 hours
})

// Popular queries cache
const popularQueriesCache = new LRUCache<string, QuerySuggestion[]>({
  max: 50,
  ttl: 1000 * 60 * 60, // 1 hour
})

export class QueryHistory {
  datasetId: string

  constructor(datasetId: string) {
    this.datasetId = datasetId
  }

  addQuery(record: Omit<QueryRecord, "id" | "timestamp">): void {
    const fullRecord: QueryRecord = {
      ...record,
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
    }

    const key = this.getCacheKey()
    const existing = historyCache.get(key) || []
    existing.unshift(fullRecord)
    
    // Keep only last 100 queries per dataset
    if (existing.length > 100) {
      existing.pop()
    }
    
    historyCache.set(key, existing)
    
    // Update popular queries
    this.updatePopularQueries(record.query, record.sql)
  }

  getHistory(userId?: string, limit = 20): QueryRecord[] {
    const key = this.getCacheKey()
    const all = historyCache.get(key) || []
    
    let filtered = all
    if (userId) {
      filtered = all.filter(r => r.userId === userId)
    }
    
    return filtered.slice(0, limit)
  }

  getPopularQueries(limit = 10): QuerySuggestion[] {
    const key = `popular:${this.datasetId}`
    const popular = popularQueriesCache.get(key) || []
    return popular.slice(0, limit)
  }

  findSimilarQueries(query: string, limit = 5): QueryRecord[] {
    const key = this.getCacheKey()
    const all = historyCache.get(key) || []
    
    // Simple similarity: check if query contains same keywords
    const queryWords = query.toLowerCase().split(/\s+/)
    
    const scored = all
      .filter(r => r.success)
      .map(r => {
        const recordWords = r.query.toLowerCase().split(/\s+/)
        const commonWords = queryWords.filter(w => recordWords.includes(w))
        const similarity = commonWords.length / Math.max(queryWords.length, recordWords.length)
        return { record: r, similarity }
      })
      .filter(s => s.similarity > 0.3)
      .sort((a, b) => b.similarity - a.similarity)
    
    return scored.slice(0, limit).map(s => s.record)
  }

  private updatePopularQueries(query: string, sql: string): void {
    const key = `popular:${this.datasetId}`
    const popular = popularQueriesCache.get(key) || []
    
    // Find existing or create new
    const existing = popular.find(p => p.query === query)
    if (existing) {
      existing.frequency++
      existing.lastUsed = Date.now()
    } else {
      popular.push({
        query,
        sql,
        frequency: 1,
        lastUsed: Date.now(),
      })
    }
    
    // Sort by frequency and recency
    popular.sort((a, b) => {
      const scoreA = a.frequency * 0.7 + (Date.now() - a.lastUsed) / 1000000 * 0.3
      const scoreB = b.frequency * 0.7 + (Date.now() - b.lastUsed) / 1000000 * 0.3
      return scoreB - scoreA
    })
    
    // Keep top 50
    if (popular.length > 50) {
      popular.splice(50)
    }
    
    popularQueriesCache.set(key, popular)
  }

  private getCacheKey(): string {
    return `history:${this.datasetId}`
  }

  clearHistory(): void {
    historyCache.delete(this.getCacheKey())
    popularQueriesCache.delete(`popular:${this.datasetId}`)
  }
}

export function getQueryHistory(datasetId: string): QueryHistory {
  return new QueryHistory(datasetId)
}
