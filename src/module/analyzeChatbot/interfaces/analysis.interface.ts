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
  type: 'bar' | 'line' | 'pie' | 'donut' | 'scatter' | 'area' | 'stacked_bar' | 'histogram' | 'heatmap' | 'table'
  title: string
  subtitle?: string
  description: string
  xAxis: string // Column name (technical)
  yAxis: string // Column name (technical)
  xAxisLabel?: string // Human-friendly label (e.g., "Mã khách hàng" instead of "customer_id")
  yAxisLabel?: string // Human-friendly label (e.g., "Đánh giá trung bình" instead of "avg_rating")
  config?: IChartConfig
  insights?: string[]
  confidence?: number
}

export interface IChartConfig {
  colors?: string[]
  showLegend?: boolean
  showGrid?: boolean
  showLabels?: boolean
  labelFormat?: string
  valueFormat?: string
  dateFormat?: string
  sortBy?: 'value' | 'label' | 'none'
  sortOrder?: 'asc' | 'desc'
  limit?: number
  stacked?: boolean
  annotations?: IChartAnnotation[]
}

export interface IChartAnnotation {
  type: 'max' | 'min' | 'average' | 'threshold' | 'trend'
  label: string
  value?: number
  color?: string
}
