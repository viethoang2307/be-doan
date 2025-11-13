// Type utilities and shared interfaces

export interface CatalogMetadata {
  datasetId: string
  defaultView: string
  columnCount: number
  metricCount: number
}

export interface QueryPlan {
  dimensions: string[]
  metrics: string[]
  filters: Array<{ column: string; operator: string; value: string }>
  timeRange?: { start: string; end: string }
}

export interface ExecutionTrace {
  stage: string
  duration: number
  status: "ok" | "warning" | "error"
  details?: Record<string, unknown>
}

export interface RequestMetadata {
  requestId: string
  timestamp: string
  userId?: string
  datasetId: string
}
