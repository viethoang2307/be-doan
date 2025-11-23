/**
 * Report Generator Service
 * Generates analysis reports in various formats
 */

import { injectable, inject } from 'tsyringe'
import { AnalysisSessionService } from './analysis-session.service'
import { InsightGeneratorService } from './insight-generator.service'
import { analysisReportRepository } from '@/repository/analysisRepo/analysisReport.repository'
import { analysisSessionRepository } from '@/repository/analysisRepo/analysisSession.repository'
import { AnalysisReportEntity } from '@/models/entity/analysisReport.entity'

export interface ReportSection {
  type: string
  title: string
  content?: any
  charts?: any[]
  tables?: any[]
  insights?: any[]
}

@injectable()
export class ReportGeneratorService {
  constructor(
    @inject(AnalysisSessionService)
    private readonly sessionService: AnalysisSessionService,
    @inject(InsightGeneratorService)
    private readonly insightService: InsightGeneratorService
  ) {}

  /**
   * Generate summary report
   */
  async generateSummaryReport(sessionId: number): Promise<AnalysisReportEntity> {
    const session = await analysisSessionRepository.findOne({
      where: { id: sessionId },
      relations: ['dataset', 'user']
    })

    if (!session) {
      throw new Error('Session not found')
    }

    const overview = await this.sessionService.getSessionOverview(sessionId)
    const insights = await this.insightService.getInsights(sessionId)

    // Build report sections
    const sections: ReportSection[] = [
      {
        type: 'overview',
        title: 'Dataset Overview',
        content: {
          datasetName: session.dataset?.name || 'Unknown',
          sessionName: session.sessionName,
          totalRows: session.totalRows,
          totalColumns: session.totalColumns,
          fileSize: overview.overview.fileSize,
          completeness: overview.overview.completeness,
          qualityScore: overview.overview.dataQualityScore,
          dataLoadedAt: session.dataLoadedAt,
          isCleaned: session.isCleaned
        }
      },
      {
        type: 'summary',
        title: 'Quick Statistics',
        content: {
          numericColumns: overview.columns.filter((col) => col.minValue !== null).length,
          textColumns: overview.columns.filter((col) => col.minLength !== null).length,
          columnsWithNulls: overview.columns.filter((col) => col.nullCount > 0).length,
          averageNullPercentage:
            overview.columns.reduce((sum, col) => sum + col.nullPercentage, 0) / overview.columns.length
        }
      },
      {
        type: 'insights',
        title: 'Key Findings',
        insights: insights.map((insight) => ({
          type: insight.insightType,
          category: insight.category,
          title: insight.title,
          description: insight.description,
          severity: insight.severity,
          affectedColumns: insight.affectedColumns,
          metrics: insight.metrics
        }))
      }
    ]

    // Create report
    const report = analysisReportRepository.create({
      session,
      reportType: 'summary',
      title: `Summary Report - ${session.sessionName}`,
      sections,
      format: 'json',
      generatedAt: new Date()
    })

    return analysisReportRepository.save(report)
  }

  /**
   * Generate detailed report
   */
  async generateDetailedReport(sessionId: number): Promise<AnalysisReportEntity> {
    const session = await analysisSessionRepository.findOne({
      where: { id: sessionId },
      relations: ['dataset', 'user']
    })

    if (!session) {
      throw new Error('Session not found')
    }

    const overview = await this.sessionService.getSessionOverview(sessionId)
    const insights = await this.insightService.getInsights(sessionId)

    // Build detailed sections
    const sections: ReportSection[] = [
      {
        type: 'overview',
        title: 'Dataset Overview',
        content: {
          datasetName: session.dataset?.name || 'Unknown',
          sessionName: session.sessionName,
          totalRows: session.totalRows,
          totalColumns: session.totalColumns,
          fileSize: overview.overview.fileSize,
          completeness: overview.overview.completeness,
          qualityScore: overview.overview.dataQualityScore,
          dataLoadedAt: session.dataLoadedAt,
          isCleaned: session.isCleaned,
          cleaningOptions: session.cleaningOptions
        }
      },
      {
        type: 'columns',
        title: 'Column Details',
        tables: [
          {
            title: 'Column Statistics',
            headers: ['Column', 'Type', 'Nulls', 'Unique', 'Min', 'Max', 'Mean'],
            rows: overview.columns.map((col) => [
              col.columnName,
              col.dataType,
              `${col.nullPercentage.toFixed(1)}%`,
              col.uniqueCount,
              col.minValue?.toFixed(2) || 'N/A',
              col.maxValue?.toFixed(2) || 'N/A',
              col.meanValue?.toFixed(2) || 'N/A'
            ])
          }
        ]
      },
      {
        type: 'quality',
        title: 'Data Quality Analysis',
        content: {
          overallQuality: overview.overview.dataQualityScore,
          completeness: overview.overview.completeness,
          issues: insights.filter((i) => i.category === 'data_quality').length,
          recommendations: this.generateRecommendations(insights)
        }
      },
      {
        type: 'insights',
        title: 'Detailed Insights',
        insights: insights.map((insight) => ({
          type: insight.insightType,
          category: insight.category,
          title: insight.title,
          description: insight.description,
          severity: insight.severity,
          affectedColumns: insight.affectedColumns,
          metrics: insight.metrics,
          createdAt: insight.createdAt
        }))
      },
      {
        type: 'recommendations',
        title: 'Recommendations',
        content: {
          recommendations: this.generateRecommendations(insights)
        }
      }
    ]

    // Create report
    const report = analysisReportRepository.create({
      session,
      reportType: 'detailed',
      title: `Detailed Analysis Report - ${session.sessionName}`,
      sections,
      format: 'json',
      generatedAt: new Date()
    })

    return analysisReportRepository.save(report)
  }

  /**
   * Generate custom report
   */
  async generateCustomReport(
    sessionId: number,
    title: string,
    sectionTypes: string[]
  ): Promise<AnalysisReportEntity> {
    const session = await analysisSessionRepository.findOne({
      where: { id: sessionId },
      relations: ['dataset']
    })

    if (!session) {
      throw new Error('Session not found')
    }

    const sections: ReportSection[] = []

    // Build sections based on requested types
    for (const sectionType of sectionTypes) {
      switch (sectionType) {
        case 'overview':
          const overview = await this.sessionService.getSessionOverview(sessionId)
          sections.push({
            type: 'overview',
            title: 'Overview',
            content: {
              totalRows: session.totalRows,
              totalColumns: session.totalColumns,
              fileSize: overview.overview.fileSize,
              completeness: overview.overview.completeness,
              qualityScore: overview.overview.dataQualityScore
            }
          })
          break

        case 'insights':
          const insights = await this.insightService.getInsights(sessionId)
          sections.push({
            type: 'insights',
            title: 'Insights',
            insights: insights.map((i) => ({
              title: i.title,
              description: i.description,
              severity: i.severity
            }))
          })
          break

        case 'statistics':
          const columns = await this.sessionService.getColumnDetails(sessionId)
          sections.push({
            type: 'statistics',
            title: 'Statistics',
            content: {
              numericColumns: columns.filter((col) => col.minValue !== null).length,
              textColumns: columns.filter((col) => col.minLength !== null).length
            }
          })
          break
      }
    }

    // Create report
    const report = analysisReportRepository.create({
      session,
      reportType: 'custom',
      title,
      sections,
      format: 'json',
      generatedAt: new Date()
    })

    return analysisReportRepository.save(report)
  }

  /**
   * Get report by ID
   */
  async getReport(reportId: number): Promise<AnalysisReportEntity | null> {
    return analysisReportRepository.findOne({
      where: { id: reportId },
      relations: ['session']
    })
  }

  /**
   * Get all reports for a session
   */
  async getSessionReports(sessionId: number): Promise<AnalysisReportEntity[]> {
    return analysisReportRepository.find({
      where: { session: { id: sessionId } },
      order: { generatedAt: 'DESC' }
    })
  }

  /**
   * Export report to JSON
   */
  async exportToJSON(reportId: number): Promise<string> {
    const report = await this.getReport(reportId)
    if (!report) {
      throw new Error('Report not found')
    }

    return JSON.stringify(
      {
        title: report.title,
        reportType: report.reportType,
        generatedAt: report.generatedAt,
        sections: report.sections
      },
      null,
      2
    )
  }

  /**
   * Generate recommendations based on insights
   */
  private generateRecommendations(insights: any[]): string[] {
    const recommendations: string[] = []

    // Check for data quality issues
    const qualityIssues = insights.filter((i) => i.category === 'data_quality')
    if (qualityIssues.length > 0) {
      recommendations.push('Consider data cleaning to improve data quality')
      
      const missingDataIssues = qualityIssues.filter((i) => i.insightType === 'missing_data')
      if (missingDataIssues.length > 0) {
        recommendations.push('Handle missing values through imputation or removal')
      }
    }

    // Check for outliers
    const outliers = insights.filter((i) => i.insightType === 'outlier')
    if (outliers.length > 0) {
      recommendations.push('Investigate outliers - they may represent errors or important edge cases')
    }

    // Check for categorical columns
    const categorical = insights.filter((i) => i.insightType === 'distribution')
    if (categorical.length > 0) {
      recommendations.push('Use categorical columns for grouping and filtering in analysis')
    }

    // Default recommendations
    if (recommendations.length === 0) {
      recommendations.push('Data quality looks good - proceed with analysis')
      recommendations.push('Consider exploring correlations between numeric columns')
      recommendations.push('Look for trends over time if date columns are available')
    }

    return recommendations
  }

  /**
   * Delete report
   */
  async deleteReport(reportId: number): Promise<void> {
    await analysisReportRepository.softDelete(reportId)
  }
}
