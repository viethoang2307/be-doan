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
  user: any
  datasetFile?: Express.Multer.File
  thumbnailFile?: Express.Multer.File
}
