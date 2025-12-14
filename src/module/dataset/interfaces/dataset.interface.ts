/**
 * Column information extracted from CSV
 */
export interface IColumnInfo {
  columnName: string
  dataType: string
  nullable: boolean
  ordinalPos: number
}

/**
 * Dataset schema information extracted from CSV
 */
export interface IDatasetSchemaInfo {
  tableName: string
  columns: IColumnInfo[]
  rowEstimate: number
}

/**
 * Create dataset request interface
 */
export interface ICreateDatasetRequest {
  name: string
  description?: string
  price: number
  license: string
  terms: string
  visibility?: 'private' | 'org' | 'public'
  tags?: string[] // List of tag names
  user: any
  datasetFile?: Express.Multer.File
  testDatasetFile?: Express.Multer.File
  thumbnailFile?: Express.Multer.File
}

/**
 * Dataset filter interface
 */
export interface IDatasetFilter {
  format?: string[] // mimeType values from storage_objects (e.g., 'text/csv', 'application/json', 'application/zip')
  time?: 'all' | 'today' | 'this_week' | 'this_month' | 'this_year'
  minPrice?: number
  maxPrice?: number
  minRating?: number
  minSize?: number // in MB
  maxSize?: number // in MB
  type?: 'free' | 'paid' // Miễn phí or Trả phí
  tagIds?: number[] // Array of tag IDs to filter datasets
  page?: number
  limit?: number
}
