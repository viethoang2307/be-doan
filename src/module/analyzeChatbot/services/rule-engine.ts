import { removeAccents, normalizeText } from "../../../utils/text-utils"
import type { Column, Metric } from "./gcs-catalog"

export interface RuleMatch {
  id: string
  type: "column" | "metric"
  confidence: number
  lexical: number
  semantic: number
}

export function normalizeForMatching(text: string): string {
  return removeAccents(normalizeText(text))
}

export function lexicalMatch(query: string, target: string): number {
  const q = normalizeForMatching(query)
  const t = normalizeForMatching(target)

  if (q === t) return 1.0
  if (t.includes(q) || q.includes(t)) return 0.7
  if (t.split(/\s+/).some((word) => q.includes(word))) return 0.5

  return 0
}

export function matchAgainstCatalog(query: string, columns: Column[], metrics: Metric[]): RuleMatch[] {
  const matches: RuleMatch[] = []

  // Match columns
  for (const col of columns) {
    const directMatch = lexicalMatch(query, col.name)
    const synonymMatches = col.synonyms.map((syn) => lexicalMatch(query, syn))
    const lexicalScore = Math.max(directMatch, ...synonymMatches, 0)

    if (lexicalScore > 0) {
      matches.push({
        id: col.name,
        type: "column",
        confidence: lexicalScore, // Will be blended with semantic in gating
        lexical: lexicalScore,
        semantic: 0, // Will be set by gating engine
      })
    }
  }

  // Match metrics
  for (const metric of metrics) {
    const directMatch = lexicalMatch(query, metric.name)
    const synonymMatches = metric.synonyms.map((syn) => lexicalMatch(query, syn))
    const lexicalScore = Math.max(directMatch, ...synonymMatches, 0)

    if (lexicalScore > 0) {
      matches.push({
        id: metric.name,
        type: "metric",
        confidence: lexicalScore,
        lexical: lexicalScore,
        semantic: 0,
      })
    }
  }

  return matches
}

export function blendConfidence(lexical: number, semantic: number): number {
  return 0.5 * lexical + 0.5 * semantic
}
