/**
 * Report Generator Service
 * Generates AI-powered analysis reports
 */

import { injectable, inject } from 'tsyringe'
import { AnalysisSessionService } from './analysis-session.service'
import { InsightGeneratorService } from './insight-generator.service'
import { analysisReportRepository } from '@/repository/analysisRepo/analysisReport.repository'
import { analysisSessionRepository } from '@/repository/analysisRepo/analysisSession.repository'
import { chatMessageRepository } from '@/repository/analysisRepo/chatMessage.repository'
import { AnalysisReportEntity } from '@/models/entity/analysisReport.entity'
import { generateAIReport, type AIReportOutput, type AIReportInput } from '../ai/report-ai.service'

export interface ReportSection {
  type: string
  title: string
  content?: any
  charts?: any[]
  tables?: any[]
  insights?: any[]
}

export type ReportType = 'summary' | 'detailed' | 'executive'

// Map to entity types
const REPORT_TYPE_MAP: Record<ReportType, 'summary' | 'detailed' | 'custom'> = {
  summary: 'summary',
  detailed: 'detailed',
  executive: 'summary' // executive maps to summary in DB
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
   * Generate report with AI content
   */
  async generateReport(sessionId: number, reportType: ReportType = 'detailed'): Promise<AnalysisReportEntity> {
    const session = await analysisSessionRepository.findOne({
      where: { id: sessionId },
      relations: ['dataset', 'user']
    })

    if (!session) {
      throw new Error('Session not found')
    }

    // Gather all data for AI
    const overview = await this.sessionService.getSessionOverview(sessionId)
    const insights = await this.insightService.getInsights(sessionId)
    const chatHistory = await this.getChatHistory(sessionId)

    // Prepare AI input
    const aiInput: AIReportInput = {
      sessionName: session.sessionName,
      datasetName: session.dataset?.name || 'Unknown',
      totalRows: session.totalRows,
      totalColumns: session.totalColumns,
      completeness: overview.overview.completeness,
      qualityScore: overview.overview.dataQualityScore,
      columns: overview.columns.map((col) => ({
        name: col.columnName,
        type: col.dataType,
        nullPercentage: col.nullPercentage,
        uniqueCount: col.uniqueCount,
        min: col.minValue ?? undefined,
        max: col.maxValue ?? undefined,
        mean: col.meanValue ?? undefined
      })),
      insights: insights.map((i) => ({
        type: i.insightType,
        title: i.title,
        description: i.description,
        severity: i.severity
      })),
      chatHistory: chatHistory.map((c) => ({
        question: c.content,
        resultCount: c.data?.length || 0
      }))
    }

    // Generate AI content
    console.log(`[report-generator] Generating ${reportType} report for session ${sessionId}...`)
    const aiContent = await generateAIReport(aiInput)

    // Build sections based on report type
    const sections = this.buildSections(reportType, overview, insights, aiContent)

    // Create report entity
    const report = new AnalysisReportEntity()
    report.session = session
    report.reportType = REPORT_TYPE_MAP[reportType]
    report.title = this.generateTitle(reportType, session.sessionName)
    report.sections = sections
    report.format = 'json'
    report.generatedAt = new Date()
    // Store AI content in sections or as metadata
    ;(report as any).aiContent = {
      executiveSummary: aiContent.executiveSummary,
      keyFindings: aiContent.keyFindings,
      dataQualityAnalysis: aiContent.dataQualityAnalysis,
      recommendations: aiContent.recommendations,
      suggestedQueries: aiContent.suggestedQueries,
      conclusion: aiContent.conclusion
    }

    const savedReport = await analysisReportRepository.save(report)
    console.log(`[report-generator] Report ${savedReport.id} generated successfully`)

    return savedReport
  }

  /**
   * Get chat history for context
   */
  private async getChatHistory(sessionId: number) {
    return chatMessageRepository.find({
      where: { session: { id: sessionId }, role: 'user' },
      order: { createdAt: 'DESC' },
      take: 10
    })
  }

  /**
   * Generate report title
   */
  private generateTitle(reportType: ReportType, sessionName: string): string {
    const titles = {
      summary: `Báo cáo tóm tắt - ${sessionName}`,
      detailed: `Báo cáo phân tích chi tiết - ${sessionName}`,
      executive: `Báo cáo tổng quan - ${sessionName}`
    }
    return titles[reportType]
  }

  /**
   * Build report sections based on type
   */
  private buildSections(
    reportType: ReportType,
    overview: any,
    insights: any[],
    aiContent: AIReportOutput
  ): ReportSection[] {
    const sections: ReportSection[] = []

    // Executive summary (all types)
    sections.push({
      type: 'executive_summary',
      title: 'Tóm tắt',
      content: {
        summary: aiContent.executiveSummary,
        keyFindings: aiContent.keyFindings
      }
    })

    // Overview section
    sections.push({
      type: 'overview',
      title: 'Tổng quan Dataset',
      content: {
        totalRows: overview.session.totalRows,
        totalColumns: overview.session.totalColumns,
        fileSize: overview.overview.fileSize,
        completeness: overview.overview.completeness,
        qualityScore: overview.overview.dataQualityScore,
        dataLoadedAt: overview.session.dataLoadedAt,
        isCleaned: overview.session.isCleaned
      }
    })

    // Data quality (detailed and executive)
    if (reportType !== 'summary') {
      sections.push({
        type: 'data_quality',
        title: 'Phân tích chất lượng dữ liệu',
        content: {
          analysis: aiContent.dataQualityAnalysis,
          completeness: overview.overview.completeness,
          qualityScore: overview.overview.dataQualityScore
        }
      })
    }

    // Column statistics (detailed only)
    if (reportType === 'detailed') {
      sections.push({
        type: 'columns',
        title: 'Chi tiết các cột',
        tables: [
          {
            title: 'Thống kê cột',
            headers: ['Tên cột', 'Kiểu', 'Null %', 'Unique', 'Min', 'Max', 'Mean'],
            rows: overview.columns.map((col: any) => [
              col.columnName,
              col.dataType,
              `${col.nullPercentage.toFixed(1)}%`,
              col.uniqueCount,
              col.minValue?.toFixed(2) || '-',
              col.maxValue?.toFixed(2) || '-',
              col.meanValue?.toFixed(2) || '-'
            ])
          }
        ]
      })
    }

    // Insights
    if (insights.length > 0) {
      sections.push({
        type: 'insights',
        title: 'Insights tự động phát hiện',
        insights: insights.map((i) => ({
          type: i.insightType,
          category: i.category,
          title: i.title,
          description: i.description,
          severity: i.severity,
          affectedColumns: i.affectedColumns
        }))
      })
    }

    // Recommendations
    sections.push({
      type: 'recommendations',
      title: 'Đề xuất',
      content: {
        recommendations: aiContent.recommendations
      }
    })

    // Suggested queries
    sections.push({
      type: 'suggested_queries',
      title: 'Câu hỏi gợi ý',
      content: {
        queries: aiContent.suggestedQueries
      }
    })

    // Conclusion
    sections.push({
      type: 'conclusion',
      title: 'Kết luận',
      content: {
        conclusion: aiContent.conclusion
      }
    })

    return sections
  }

  /**
   * Generate summary report (backward compatible)
   */
  async generateSummaryReport(sessionId: number): Promise<AnalysisReportEntity> {
    return this.generateReport(sessionId, 'summary')
  }

  /**
   * Generate detailed report (backward compatible)
   */
  async generateDetailedReport(sessionId: number): Promise<AnalysisReportEntity> {
    return this.generateReport(sessionId, 'detailed')
  }

  /**
   * Generate executive report
   */
  async generateExecutiveReport(sessionId: number): Promise<AnalysisReportEntity> {
    return this.generateReport(sessionId, 'executive')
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
