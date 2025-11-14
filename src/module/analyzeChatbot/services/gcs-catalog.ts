import { Storage } from "@google-cloud/storage"
import { LRUCache } from "lru-cache"

export interface Column {
  name: string
  dataType: string
  synonyms: string[]
  description?: string
}

export interface Metric {
  name: string
  op: string // 'sum', 'avg', 'count', etc.
  expr: string // SQL expression
  synonyms: string[]
  description?: string
}

export interface Source {
  view: string
  gcs_uri: string
}

export interface Catalog {
  datasetId: string
  defaultView: string
  tables: Array<{
    name: string
    columns: Column[]
  }>
  metrics: Metric[]
  sources: Source[]
}

// In-memory catalog cache with LRU eviction
const catalogCache = new LRUCache<string, Catalog>({
  max: 100,
  ttl: 1000 * 60 * 60, // 1 hour
})

let gcsClient: Storage

export function initGCSClient(projectId?: string) {
  gcsClient = new Storage({ projectId })
}

export async function loadCatalog(bucket: string, datasetId: string): Promise<Catalog> {
  // Check cache first
  const cacheKey = `${bucket}/${datasetId}`
  const cached = catalogCache.get(cacheKey)
  if (cached) return cached

  // Load from GCS
  const file = gcsClient.bucket(bucket).file(`datasets/${datasetId}/catalog.json`)

  const exists = await file.exists()
  if (!exists[0]) {
    throw new Error(`Catalog not found: gs://${bucket}/datasets/${datasetId}/catalog.json`)
  }

  const [contents] = await file.download()
  const catalog: Catalog = JSON.parse(contents.toString("utf8"))

  // Validate schema
  if (!catalog.datasetId || !catalog.defaultView || !catalog.tables || !catalog.metrics) {
    throw new Error("Invalid catalog schema")
  }

  catalogCache.set(cacheKey, catalog)
  return catalog
}

export function getGCSSignedUrl(bucket: string, objectPath: string, expirationHours = 24): Promise<string> {
  return gcsClient
    .bucket(bucket)
    .file(objectPath)
    .getSignedUrl({
      version: "v4",
      action: "read",
      expires: Date.now() + expirationHours * 60 * 60 * 1000,
    })
    .then((urls) => urls[0])
}

export function getCatalogMetadata(catalog: Catalog) {
  return {
    datasetId: catalog.datasetId,
    defaultView: catalog.defaultView,
    columns: catalog.tables.flatMap((t) => t.columns),
    metrics: catalog.metrics,
    sources: catalog.sources,
  }
}
