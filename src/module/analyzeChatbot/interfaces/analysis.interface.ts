import { AnalysisSessionEntity } from '@/models/entity/analysisSession.entity'
import { SessionColumnEntity } from '@/models/entity/sessionColumn.entity'
import { CleaningOptions } from '../cleaning/data-cleaner'

export interface ICreateSessionRequest {
  userId: number
  datasetId: number
  sessionName?: string
  autoClean?: boolean
  cleaningOptions?: CleaningOptions
}

export interface ISessionOverview {
  session: AnalysisSessionEntity
  columns: SessionColumnEntity[]
  overview: {
    fileSize: string
    completeness: number
    dataQualityScore: number
  }
}

export interface IColumnStatistics {
  columnName: string
  dataType: string
  nullCount: number
  nullPercentage: number
  uniqueCount: number
  minValue?: number
  maxValue?: number
  meanValue?: number
  medianValue?: number
  stdDev?: number
  minLength?: number
  maxLength?: number
  avgLength?: number
  sampleValues?: any[]
}

export interface IQueryResult {
  columns: string[]
  rows: any[]
  rowCount: number
  executionTimeMs: number
}

export interface IChartData {
  type: 'bar' | 'line' | 'pie' | 'scatter' | 'table'
  data: {
    labels?: string[]
    datasets?: Array<{
      label: string
      data: number[]
      backgroundColor?: string | string[]
      borderColor?: string | string[]
    }>
  }
  config?: any
}
