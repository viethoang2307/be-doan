import { buildResponse } from '@/exceptions/api'
import { except } from '@/exceptions/index'
import { Request, Response } from 'express'
import { inject, injectable } from 'tsyringe'
import { AnalysisSessionService } from '../services/analysis-session.service'
import { ChatbotAnalysisService } from '../services/chatbot-analysis.service'
import { InsightGeneratorService } from '../services/insight-generator.service'
import { ReportGeneratorService } from '../services/report-generator.service'
import { ICreateSessionRequest } from '../interfaces/analysis.interface'

@injectable()
export class AnalysisController {
  constructor(
    @inject(AnalysisSessionService)
    private readonly analysisSessionService: AnalysisSessionService,
    @inject(ChatbotAnalysisService)
    private readonly chatbotService: ChatbotAnalysisService,
    @inject(InsightGeneratorService)
    private readonly insightService: InsightGeneratorService,
    @inject(ReportGeneratorService)
    private readonly reportService: ReportGeneratorService
  ) {}

  /**
   * Create new analysis session
   */
  public createSession = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user
      if (!user) {
        throw new Error('User authentication required')
      }

      const body = req.body as Record<string, any>

      const request: ICreateSessionRequest = {
        userId: user.id,
        datasetId: Number(body.datasetId),
        sessionName: body.sessionName,
        autoClean: body.autoClean === true || body.autoClean === 'true',
        cleaningOptions: body.cleaningOptions
      }

      const session = await this.analysisSessionService.createSession(request)
      buildResponse(res, {
        data: session,
        message: 'Analysis session created successfully. Data is being loaded...'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create analysis session'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Get user's sessions
   */
  public getUserSessions = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user
      if (!user) {
        throw new Error('User authentication required')
      }

      const sessions = await this.analysisSessionService.getUserSessions(user.id)
      buildResponse(res, {
        data: sessions,
        message: 'Sessions retrieved successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to retrieve sessions'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Get session overview
   */
  public getSessionOverview = async (req: Request, res: Response) => {
    try {
      const sessionId = Number(req.params.id)
      if (!sessionId || isNaN(sessionId)) {
        throw new Error('Invalid session ID')
      }

      const overview = await this.analysisSessionService.getSessionOverview(sessionId)
      buildResponse(res, {
        data: overview,
        message: 'Session overview retrieved successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to retrieve session overview'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Get session details
   */
  public getSession = async (req: Request, res: Response) => {
    try {
      const sessionId = Number(req.params.id)
      if (!sessionId || isNaN(sessionId)) {
        throw new Error('Invalid session ID')
      }

      const session = await this.analysisSessionService.getSession(sessionId)
      if (!session) {
        throw new Error('Session not found')
      }

      buildResponse(res, {
        data: session,
        message: 'Session retrieved successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to retrieve session'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Get column details
   */
  public getColumns = async (req: Request, res: Response) => {
    try {
      const sessionId = Number(req.params.id)
      if (!sessionId || isNaN(sessionId)) {
        throw new Error('Invalid session ID')
      }

      const columnName = req.query.columnName as string | undefined

      const columns = await this.analysisSessionService.getColumnDetails(sessionId, columnName)
      buildResponse(res, {
        data: columns,
        message: 'Column details retrieved successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to retrieve column details'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Apply data cleaning
   */
  public applyDataCleaning = async (req: Request, res: Response) => {
    try {
      const sessionId = Number(req.params.id)
      if (!sessionId || isNaN(sessionId)) {
        throw new Error('Invalid session ID')
      }

      const cleaningOptions = req.body.cleaningOptions
      if (!cleaningOptions) {
        throw new Error('Cleaning options are required')
      }

      await this.analysisSessionService.applyDataCleaning(sessionId, cleaningOptions)
      buildResponse(res, {
        data: null,
        message: 'Data cleaning applied successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to apply data cleaning'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Close session
   */
  public closeSession = async (req: Request, res: Response) => {
    try {
      const sessionId = Number(req.params.id)
      if (!sessionId || isNaN(sessionId)) {
        throw new Error('Invalid session ID')
      }

      await this.analysisSessionService.closeSession(sessionId)
      buildResponse(res, {
        data: null,
        message: 'Session closed successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to close session'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Send chat message
   */
  public sendMessage = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user
      if (!user) {
        throw new Error('User authentication required')
      }

      const sessionId = Number(req.params.id)
      if (!sessionId || isNaN(sessionId)) {
        throw new Error('Invalid session ID')
      }

      const { message } = req.body
      if (!message || typeof message !== 'string') {
        throw new Error('Message is required')
      }

      const response = await this.chatbotService.sendMessage({
        sessionId,
        message,
        userId: user.id
      })

      // Transform to FE-compatible format
      const formattedResponse = {
        role: response.role,
        content: response.answer || response.content,
        sqlQuery: response.sql,
        queryResultPreview: response.data ? response.data.slice(0, 10) : [],
        queryResultCount: response.data ? response.data.length : 0,
        executionTimeMs: response.executionTime,
        chartType: response.chart?.type,
        chartData: response.chart,

        // Strategic analysis metadata
        isStrategicAnalysis: response.metadata?.isStrategicAnalysis || false,
        queryCount: response.metadata?.queryCount,
        chartsGenerated: response.metadata?.chartsGenerated,
        totalQueriesWithData: response.metadata?.totalQueriesWithData,
        confidence: response.metadata?.confidence,
        recommendations: response.metadata?.recommendations,

        // Multiple charts support for strategic questions (no limit)
        charts: response.metadata?.charts || [],
        chartsCount: response.metadata?.charts?.length || 0,

        // Additional metadata for extensibility
        metadata: response.metadata
      }

      buildResponse(res, {
        data: formattedResponse,
        message: 'Message processed successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to process message'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Get chat history
   */
  public getChatHistory = async (req: Request, res: Response) => {
    try {
      const sessionId = Number(req.params.id)
      if (!sessionId || isNaN(sessionId)) {
        throw new Error('Invalid session ID')
      }

      const limit = req.query.limit ? Number(req.query.limit) : 50

      const messages = await this.chatbotService.getChatHistory(sessionId, limit)
      buildResponse(res, {
        data: messages,
        message: 'Chat history retrieved successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to retrieve chat history'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Execute SQL query directly
   */
  public executeQuery = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user
      if (!user) {
        throw new Error('User authentication required')
      }

      const sessionId = Number(req.params.id)
      if (!sessionId || isNaN(sessionId)) {
        throw new Error('Invalid session ID')
      }

      const { sqlQuery } = req.body
      if (!sqlQuery || typeof sqlQuery !== 'string') {
        throw new Error('SQL query is required')
      }

      const response = await this.chatbotService.executeQuery({
        sessionId,
        sqlQuery,
        userId: user.id
      })

      // Transform to FE-compatible format
      const formattedResponse = {
        role: response.role,
        content: response.answer || response.content,
        sqlQuery: response.sql,
        queryResultPreview: response.data ? response.data.slice(0, 10) : [],
        queryResultCount: response.data ? response.data.length : 0,
        executionTimeMs: response.executionTime,
        chartType: response.chart?.type,
        chartData: response.chart,

        // Strategic analysis metadata
        isStrategicAnalysis: response.metadata?.isStrategicAnalysis || false,
        queryCount: response.metadata?.queryCount,
        chartsGenerated: response.metadata?.chartsGenerated,
        totalQueriesWithData: response.metadata?.totalQueriesWithData,
        confidence: response.metadata?.confidence,
        recommendations: response.metadata?.recommendations,

        // Multiple charts support for strategic questions (no limit)
        charts: response.metadata?.charts || [],
        chartsCount: response.metadata?.charts?.length || 0,

        // Additional metadata for extensibility
        metadata: response.metadata
      }

      buildResponse(res, {
        data: formattedResponse,
        message: 'Query executed successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to execute query'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Get query suggestions with difficulty levels
   */
  public getSuggestions = async (req: Request, res: Response) => {
    try {
      const sessionId = Number(req.params.id)
      if (!sessionId || isNaN(sessionId)) {
        throw new Error('Invalid session ID')
      }

      const difficulty = req.query.difficulty as string | undefined

      const suggestions = await this.chatbotService.suggestQueries(sessionId, difficulty)
      buildResponse(res, {
        data: suggestions,
        message: 'Suggestions generated successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate suggestions'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Generate insights
   */
  public generateInsights = async (req: Request, res: Response) => {
    try {
      const sessionId = Number(req.params.id)
      if (!sessionId || isNaN(sessionId)) {
        throw new Error('Invalid session ID')
      }

      const insights = await this.insightService.generateAllInsights(sessionId)
      buildResponse(res, {
        data: insights,
        message: 'Insights generated successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate insights'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Get insights
   */
  public getInsights = async (req: Request, res: Response) => {
    try {
      const sessionId = Number(req.params.id)
      if (!sessionId || isNaN(sessionId)) {
        throw new Error('Invalid session ID')
      }

      const filters = {
        category: req.query.category as string | undefined,
        severity: req.query.severity as string | undefined,
        insightType: req.query.insightType as string | undefined
      }

      const insights = await this.insightService.getInsights(sessionId, filters)
      buildResponse(res, {
        data: insights,
        message: 'Insights retrieved successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to retrieve insights'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Generate report with AI
   */
  public generateReport = async (req: Request, res: Response) => {
    try {
      const sessionId = Number(req.params.id)
      if (!sessionId || isNaN(sessionId)) {
        throw new Error('Invalid session ID')
      }

      const { reportType = 'detailed', title, sections } = req.body

      let report
      if (reportType === 'custom' && title && sections) {
        // Custom report with specific sections
        report = await this.reportService.generateCustomReport(sessionId, title, sections)
      } else {
        // AI-powered report (summary, detailed, or executive)
        report = await this.reportService.generateReport(sessionId, reportType)
      }

      buildResponse(res, {
        data: report,
        message: 'Report generated successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate report'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Get reports
   */
  public getReports = async (req: Request, res: Response) => {
    try {
      const sessionId = Number(req.params.id)
      if (!sessionId || isNaN(sessionId)) {
        throw new Error('Invalid session ID')
      }

      const reports = await this.reportService.getSessionReports(sessionId)
      buildResponse(res, {
        data: reports,
        message: 'Reports retrieved successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to retrieve reports'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Get report by ID
   */
  public getReport = async (req: Request, res: Response) => {
    try {
      const reportId = Number(req.params.reportId)
      if (!reportId || isNaN(reportId)) {
        throw new Error('Invalid report ID')
      }

      const report = await this.reportService.getReport(reportId)
      if (!report) {
        throw new Error('Report not found')
      }

      buildResponse(res, {
        data: report,
        message: 'Report retrieved successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to retrieve report'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Export report
   */
  public exportReport = async (req: Request, res: Response) => {
    try {
      const reportId = Number(req.params.reportId)
      const format = req.params.format

      if (!reportId || isNaN(reportId)) {
        throw new Error('Invalid report ID')
      }

      if (format === 'json') {
        const json = await this.reportService.exportToJSON(reportId)
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Content-Disposition', `attachment; filename="report-${reportId}.json"`)
        res.send(json)
      } else {
        throw new Error('Unsupported export format')
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to export report'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }
}
