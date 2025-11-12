import type { Catalog } from "./gcs-catalog"
import type { SemanticIndex } from "./semantic-index"
import { matchAgainstCatalog, blendConfidence } from "./rule-engine"
import { parseDateRange, parseFilters, parseOrderBy, parseLimit } from "./date-parser"

export interface DecomposedQuery {
  dimensions: string[]
  metrics: string[]
  filters: Array<{ column: string; operator: string; value: string }>
  timeFilter?: { column: string; start: string; end: string }
  orderBy?: { column: string; direction: "ASC" | "DESC" }
  limit: number
}

export interface DecompositionResult {
  status: "accept" | "needs_clarification" | "error"
  plan?: DecomposedQuery
  choices?: Array<{ id: string; type: string; confidence: number }>
  error?: string
  confidences?: Map<string, number>
}

const CONFIDENCE_ACCEPT_THRESHOLD = 0.65  // Lowered from 0.8
const CONFIDENCE_AMBIGUOUS_THRESHOLD = 0.55  // Lowered from 0.68
const MIN_CONFIDENCE_THRESHOLD = 0.5  // Minimum to consider

export class Decomposer {
  catalog: Catalog
  semanticIndex: SemanticIndex

  constructor(catalog: Catalog, index: SemanticIndex) {
    this.catalog = catalog
    this.semanticIndex = index
  }

  async decompose(userQuery: string): Promise<DecompositionResult> {
    console.log(`[decomposer] Processing: "${userQuery}"`)

    try {
      const catalogMetadata = {
        columns: this.catalog.tables.flatMap((t) => t.columns),
        metrics: this.catalog.metrics,
      }

      // Step 1: Rule-based matching
      const ruleMatches = matchAgainstCatalog(userQuery, catalogMetadata.columns, catalogMetadata.metrics)

      // Step 2: Semantic matching
      const semanticMatches = await this.semanticIndex.search(userQuery, 10)

      // Step 3: Blend lexical + semantic confidence
      const confidenceMap = new Map<string, number>()

      for (const match of ruleMatches) {
        const semanticScore = semanticMatches.find((m) => m.id === match.id)?.similarity || 0
        const blended = blendConfidence(match.lexical, semanticScore)
        confidenceMap.set(match.id, blended)
      }

      // Add semantic-only matches if they score well
      for (const match of semanticMatches) {
        if (!confidenceMap.has(match.id) && match.similarity > 0.5) {
          confidenceMap.set(match.id, match.similarity)
        }
      }

      // Step 4: Decision gating - Only take top 5 most relevant matches
      const topMatches = Array.from(confidenceMap.entries())
        .map(([id, conf]) => ({ id, conf }))
        .filter(m => m.conf >= MIN_CONFIDENCE_THRESHOLD)
        .sort((a, b) => b.conf - a.conf)
        .slice(0, 5)

      if (topMatches.length === 0) {
        return {
          status: "error",
          error: "No relevant columns or metrics found in query",
        }
      }

      const topConfidence = topMatches[0].conf

      if (topConfidence >= CONFIDENCE_ACCEPT_THRESHOLD) {
        console.log(`[decomposer] Status: ACCEPT (conf=${topConfidence.toFixed(2)})`)
        return {
          status: "accept",
          plan: this.buildDefaultPlan(topMatches.map((m) => m.id), userQuery),
          confidences: confidenceMap,
        }
      } else if (topConfidence >= CONFIDENCE_AMBIGUOUS_THRESHOLD) {
        console.log(`[decomposer] Status: AMBIGUOUS (conf=${topConfidence.toFixed(2)})`)
        return {
          status: "needs_clarification",
          choices: topMatches.slice(0, 3).map((m) => ({
            id: m.id,
            type: this.getItemType(m.id),
            confidence: m.conf,
          })),
          confidences: confidenceMap,
        }
      } else {
        console.log(`[decomposer] Status: LOW CONFIDENCE (conf=${topConfidence.toFixed(2)})`)
        return {
          status: "error",
          error: `Low confidence match (${topConfidence.toFixed(2)}). Try: "${this.suggestRephrase(userQuery, topMatches)}"`,
        }
      }
    } catch (err) {
      console.error("[decomposer] Error:", err)
      return {
        status: "error",
        error: `Decomposition failed: ${err instanceof Error ? err.message : "Unknown error"}`,
      }
    }
  }

  private suggestRephrase(query: string, matches: Array<{ id: string; conf: number }>): string {
    if (matches.length === 0) return query
    
    const topMatch = matches[0]
    const isMetric = this.catalog.metrics.some(m => m.name === topMatch.id)
    
    if (isMetric) {
      return `show ${topMatch.id}`
    } else {
      return `list ${topMatch.id}`
    }
  }

  private buildDefaultPlan(selectedIds: string[], userQuery: string): DecomposedQuery {
    const metrics: string[] = []
    const dimensions: string[] = []

    // Prioritize metrics - take first 2 metrics found
    for (const id of selectedIds) {
      const isMetric = this.catalog.metrics.some((m) => m.name === id)
      if (isMetric && metrics.length < 2) {
        metrics.push(id)
      }
    }

    // If no metrics, add top 2-3 dimensions
    if (metrics.length === 0) {
      for (const id of selectedIds.slice(0, 3)) {
        const isDimension = this.catalog.tables.some(t => 
          t.columns.some(c => c.name === id)
        )
        if (isDimension) {
          dimensions.push(id)
        }
      }
    }

    // Parse date range from query
    const dateRange = parseDateRange(userQuery)
    const timeFilter = dateRange ? {
      column: dateRange.column,
      start: dateRange.start,
      end: dateRange.end
    } : undefined

    // Parse filters
    const filters = parseFilters(userQuery)

    // Parse order by
    const orderBy = parseOrderBy(userQuery) || {
      column: dimensions[0] || metrics[0] || "order_date",
      direction: "DESC" as const  // Default to DESC for better UX
    }

    // Parse limit
    const limit = parseLimit(userQuery)

    return {
      dimensions: dimensions.length > 0 ? dimensions : [],
      metrics: metrics.length > 0 ? metrics : [],
      filters,
      timeFilter,
      orderBy,
      limit,
    }
  }

  private getItemType(id: string): string {
    if (this.catalog.metrics.some((m) => m.name === id)) return "metric"
    if (this.catalog.tables.flatMap((t) => t.columns).some((c) => c.name === id)) return "column"
    return "unknown"
  }
}
