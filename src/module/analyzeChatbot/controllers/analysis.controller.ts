import { buildResponse } from '@/exceptions/api'
import { except } from '@/exceptions/index'
import { Request, Response } from 'express'
import { inject, injectable } from 'tsyringe'
import { AnalysisSessionService } from '../services/analysis-session.service'
import { ChatbotAnalysisService } from '../services/chatbot-analysis.service'
import { ICreateSessionRequest } from '../interfaces/analysis.interface'

@injectable()
export class AnalysisController {
  constructor(
    @inject(AnalysisSessionService)
    private readonly analysisSessionService: AnalysisSessionService,
    @inject(ChatbotAnalysisService)
    private readonly chatbotService: ChatbotAnalysisService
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

      buildResponse(res, {
        data: response,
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

      buildResponse(res, {
        data: response,
        message: 'Query executed successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to execute query'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Get query suggestions
   */
  public getSuggestions = async (req: Request, res: Response) => {
    try {
      const sessionId = Number(req.params.id)
      if (!sessionId || isNaN(sessionId)) {
        throw new Error('Invalid session ID')
      }

      const suggestions = await this.chatbotService.suggestQueries(sessionId)
      buildResponse(res, {
        data: suggestions,
        message: 'Suggestions generated successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate suggestions'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }
}
