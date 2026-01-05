import { ChatMessageEntity } from '@/models/entity/chatMessage.entity'
import { chatMessageRepository } from '@/repository/analysisRepo/chatMessage.repository'
import { analysisSessionRepository } from '@/repository/analysisRepo/analysisSession.repository'
import { injectable, inject } from 'tsyringe'
import { AnalysisSessionService } from './analysis-session.service'
import { IChartData, IQueryResult } from '../interfaces/analysis.interface'
import { generateSQLWithRetry } from '../ai/nl2sql.service'
import { recommendChart, detectColumnTypes } from '../ai/chart-recommendation.service'
import {
  isStrategicQuestion,
  decomposeQuestion,
  generateStrategicAnalysis,
  formatStrategicResponse,
  ColumnInfo
} from '../ai/strategic-reasoning.service'
import { classifyIntent, IntentType } from '../ai/embedding-intent-classifier.service'
import { generateConversationalResponse } from '../ai/conversational-response.service'
import { validateSQL } from '../ai/sql-guard.service'

export interface SendMessageRequest {
  sessionId: number
  message: string
  userId: number
}

export interface ExecuteQueryRequest {
  sessionId: number
  sqlQuery: string
  userId: number
}

@injectable()
export class ChatbotAnalysisService {
  constructor(
    @inject(AnalysisSessionService)
    private readonly sessionService: AnalysisSessionService
  ) {}

  /**
   * Send message to chatbot and get response
   */
  async sendMessage(request: SendMessageRequest): Promise<ChatMessageEntity> {
    // Get session
    const session = await analysisSessionRepository.findOne({
      where: { id: request.sessionId }
    })

    if (!session) {
      throw new Error('Session not found')
    }

    if (session.status !== 'ready' && session.status !== 'analyzing') {
      throw new Error(`Session is not ready. Current status: ${session.status}`)
    }

    // Save user message
    const userMessage = chatMessageRepository.create({
      session,
      role: 'user',
      content: request.message
    })
    await chatMessageRepository.save(userMessage)

    // Update session status
    await analysisSessionRepository.update(request.sessionId, {
      status: 'analyzing',
      lastActivityAt: new Date()
    })

    try {
      // Get table name (use cleaned if available)
      const tableName = session.duckdbCleanedTable || session.duckdbTableName

      // Get column information
      const columns = await this.sessionService.getColumnDetails(request.sessionId)
      const columnDisplayNames = new Map<string, string>()
      for (const col of columns) {
        if (col.displayName) {
          columnDisplayNames.set(col.columnName, col.displayName)
        }
      }

      // Step 1: Classify intent using embedding classifier (fast, free)
      const intent = await classifyIntent({
        question: request.message,
        columns: columns.map(c => ({
          name: c.columnName,
          displayName: c.displayName,
          dataType: c.dataType
        })),
        datasetName: session.dataset?.name
      })

      console.log(`[chatbot] Intent: ${intent.intent} (confidence: ${(intent.confidence * 100).toFixed(0)}%)`)

      // If clarification needed
      if (intent.intent === 'clarification') {
        const clarificationMessage = chatMessageRepository.create({
          session,
          role: 'assistant',
          content: intent.suggestedResponse || 'Bạn có thể mô tả rõ hơn câu hỏi được không?',
          answer: intent.suggestedResponse || 'Bạn có thể mô tả rõ hơn câu hỏi được không?',
          data: [],
          executionTime: 0,
          metadata: { intent: intent.intent, confidence: intent.confidence }
        })

        await chatMessageRepository.save(clarificationMessage)
        await analysisSessionRepository.update(request.sessionId, { status: 'ready', lastActivityAt: new Date() })
        return clarificationMessage
      }

      // Step 2: Handle non-query intents
      if (intent.intent !== 'query' && intent.intent !== 'strategic' && intent.confidence > 0.70) {
        return await this.handleNonQueryIntent(intent, session, columns, request.sessionId, request.message)
      }

      // Step 3: Check if this is a strategic/business-level question
      if (isStrategicQuestion(request.message)) {
        return await this.handleStrategicQuestion(
          request,
          session,
          tableName,
          columns,
          columnDisplayNames
        )
      }

      // Step 4: Regular NL2SQL flow for simple queries
      const nlResult = await this.naturalLanguageToSQL(request.sessionId, request.message, tableName)

      // If clarification needed, return clarification message
      if (nlResult.needsClarification) {
        const clarificationMessage = chatMessageRepository.create({
          session,
          role: 'assistant',
          content: nlResult.clarificationMessage || 'Bạn có thể mô tả rõ hơn câu hỏi được không?',
          answer: nlResult.clarificationMessage || 'Bạn có thể mô tả rõ hơn câu hỏi được không?',
          data: [],
          executionTime: 0
        })

        await chatMessageRepository.save(clarificationMessage)

        // Update session status back to ready
        await analysisSessionRepository.update(request.sessionId, {
          status: 'ready',
          lastActivityAt: new Date()
        })

        return clarificationMessage
      }

      const sqlQuery = nlResult.sql

      // Execute query
      const queryResult = await this.executeQueryInternal(request.sessionId, sqlQuery)

      // Detect chart type and format data using AI (with display names)
      const chartData = await this.detectAndFormatChart(queryResult, request.message, columnDisplayNames)

      // Generate response message (with display names)
      const responseContent = this.generateResponseMessage(queryResult, chartData, columnDisplayNames)

      // Convert BigInt values to strings to avoid serialization issues
      const sanitizedRows = this.sanitizeBigIntValues(queryResult.rows)

      // Save assistant message (FE format)
      const assistantMessage = chatMessageRepository.create({
        session,
        role: 'assistant',
        content: responseContent, // Keep for compatibility
        answer: responseContent, // FE format
        data: sanitizedRows, // Full results (FE format)
        sql: sqlQuery, // FE format
        executionTime: queryResult.executionTimeMs, // FE format
        chart: chartData // FE format: { type, title, description, xAxis, yAxis }
      })

      await chatMessageRepository.save(assistantMessage)

      // Update session status back to ready
      await analysisSessionRepository.update(request.sessionId, {
        status: 'ready',
        lastActivityAt: new Date()
      })

      return assistantMessage
    } catch (error) {
      // Save error message
      const errorContent = `Sorry, I encountered an error: ${error instanceof Error ? error.message : 'Unknown error'}`
      const errorMessage = chatMessageRepository.create({
        session,
        role: 'assistant',
        content: errorContent,
        answer: errorContent, // FE format
        data: [], // FE format
        executionTime: 0 // FE format
      })
      await chatMessageRepository.save(errorMessage)

      // Update session status
      await analysisSessionRepository.update(request.sessionId, {
        status: 'ready',
        lastActivityAt: new Date()
      })

      throw error
    }
  }

  /**
   * Handle non-query intents (metadata, help, greeting, off_topic)
   */
  private async handleNonQueryIntent(
    intent: { intent: IntentType; suggestedResponse?: string },
    session: any,
    columns: any[],
    sessionId: number,
    userQuestion: string
  ): Promise<ChatMessageEntity> {
    // Get session overview for context
    const overview = await this.sessionService.getSessionOverview(sessionId)

    // Use LLM to generate natural response
    const responseContent = await generateConversationalResponse({
      question: userQuestion,
      intent: intent.intent,
      columns: columns.map(c => ({
        name: c.columnName,
        displayName: c.displayName,
        dataType: c.dataType,
        nullPercentage: c.nullPercentage,
        uniqueCount: c.uniqueCount
      })),
      datasetName: session.dataset?.name,
      totalRows: overview.session.totalRows
    })

    // Save assistant message
    const assistantMessage = chatMessageRepository.create({
      session,
      role: 'assistant',
      content: responseContent,
      answer: responseContent,
      data: [],
      executionTime: 0,
      metadata: { intent: intent.intent, isNonQuery: true }
    })

    await chatMessageRepository.save(assistantMessage)
    await analysisSessionRepository.update(session.id, { status: 'ready', lastActivityAt: new Date() })

    return assistantMessage
  }

  /**
   * Execute SQL query directly
   */
  async executeQuery(request: ExecuteQueryRequest): Promise<ChatMessageEntity> {
    const session = await analysisSessionRepository.findOne({
      where: { id: request.sessionId }
    })

    if (!session) {
      throw new Error('Session not found')
    }

    try {
      // Execute query
      const queryResult = await this.executeQueryInternal(request.sessionId, request.sqlQuery)

      // Detect chart type and format data
      const chartData = await this.detectAndFormatChart(queryResult, request.sqlQuery)

      // Generate response
      const responseContent = `Query executed successfully. Returned ${queryResult.rowCount} rows.`

      // Convert BigInt values to strings
      const sanitizedRows = this.sanitizeBigIntValues(queryResult.rows)

      // Save message (FE format)
      const message = chatMessageRepository.create({
        session,
        role: 'assistant',
        content: responseContent,
        answer: responseContent, // FE format
        data: sanitizedRows, // FE format
        sql: request.sqlQuery, // FE format
        executionTime: queryResult.executionTimeMs, // FE format
        chart: chartData // FE format
      })

      await chatMessageRepository.save(message)

      // Update session
      await analysisSessionRepository.update(request.sessionId, {
        lastActivityAt: new Date()
      })

      return message
    } catch (error) {
      throw new Error(`Query execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Get chat history
   */
  async getChatHistory(sessionId: number, limit: number = 50): Promise<ChatMessageEntity[]> {
    return chatMessageRepository.find({
      where: { session: { id: sessionId } },
      order: { createdAt: 'ASC' },
      take: limit
    })
  }

  /**
   * Handle strategic/business-level questions that require reasoning
   * 
   * Pipeline:
   * 1. Decompose question into multiple SQL queries
   * 2. Execute all queries to gather insights
   * 3. Use LLM reasoning to analyze results and generate strategy
   */
  private async handleStrategicQuestion(
    request: SendMessageRequest,
    session: any,
    tableName: string,
    columns: any[],
    columnDisplayNames: Map<string, string>
  ): Promise<ChatMessageEntity> {
    const startTime = Date.now()

    try {
      // Step 1: Decompose question into sub-queries
      const columnInfo: ColumnInfo[] = columns.map(c => ({
        name: c.columnName,
        type: c.dataType,
        displayName: c.displayName
      }))

      console.log(`[Strategic] Decomposing question: "${request.message}"`)
      const decomposed = await decomposeQuestion(request.message, tableName, columnInfo)

      if (!decomposed.isStrategicQuestion || decomposed.subQueries.length === 0) {
        // Fallback to regular NL2SQL if decomposition fails
        console.log('[Strategic] Not a strategic question, falling back to regular flow')
        const nlResult = await this.naturalLanguageToSQL(request.sessionId, request.message, tableName)
        if (nlResult.needsClarification) {
          return this.createClarificationMessage(session, nlResult.clarificationMessage)
        }
        const queryResult = await this.executeQueryInternal(request.sessionId, nlResult.sql)
        const chartData = await this.detectAndFormatChart(queryResult, request.message, columnDisplayNames)
        const responseContent = this.generateResponseMessage(queryResult, chartData, columnDisplayNames)
        return this.createAssistantMessage(session, responseContent, queryResult, nlResult.sql, chartData)
      }

      console.log(`[Strategic] Decomposed into ${decomposed.subQueries.length} sub-queries`)

      // Step 2: Execute all sub-queries
      const queryResults: Array<{
        purpose: string
        data: any[]
        columns: string[]
      }> = []

      const allSQLs: string[] = []
      let allData: any[] = []

      for (const subQuery of decomposed.subQueries) {
        try {
          console.log(`[Strategic] Executing: ${subQuery.purpose}`)
          const result = await this.executeQueryInternal(request.sessionId, subQuery.sql)
          queryResults.push({
            purpose: subQuery.purpose,
            data: result.rows,
            columns: result.columns
          })
          allSQLs.push(`-- ${subQuery.purpose}\n${subQuery.sql}`)
          
          // Collect first query's data for chart
          if (allData.length === 0 && result.rows.length > 0) {
            allData = result.rows
          }
        } catch (error) {
          console.error(`[Strategic] Query failed: ${subQuery.purpose}`, error)
          // Continue with other queries
          queryResults.push({
            purpose: subQuery.purpose,
            data: [],
            columns: []
          })
        }
      }

      // Step 3: Generate strategic analysis using reasoning layer
      console.log('[Strategic] Generating strategic analysis...')
      const analysis = await generateStrategicAnalysis({
        originalQuestion: request.message,
        queryResults
      })

      // Format the response
      const responseContent = formatStrategicResponse(analysis)

      const executionTimeMs = Date.now() - startTime

      // Create charts for ALL meaningful results (no limit)
      // Frontend can decide how many to display
      const charts: (IChartData & { data?: any[] })[] = []
      const meaningfulResults = queryResults.filter(qr => qr.data.length > 0)
      
      for (const qr of meaningfulResults) {
        try {
          const queryResult: IQueryResult = {
            columns: qr.columns,
            rows: qr.data,
            rowCount: qr.data.length,
            executionTimeMs
          }
          const chartData = await this.detectAndFormatChart(queryResult, qr.purpose, columnDisplayNames)
          if (chartData) {
            // Add query purpose as subtitle if not set
            if (!chartData.subtitle) {
              chartData.subtitle = qr.purpose
            }
            // Attach data directly to chart for FE rendering
            charts.push({
              ...chartData,
              data: this.sanitizeBigIntValues(qr.data)
            })
          }
        } catch (error) {
          console.error(`[Strategic] Failed to create chart for: ${qr.purpose}`, error)
        }
      }

      console.log(`[Strategic] Generated ${charts.length} charts from ${meaningfulResults.length} queries`)

      // Use first chart as primary, store all in metadata
      const primaryChart = charts.length > 0 ? charts[0] : null

      // Combine all data for response
      const combinedData = queryResults.flatMap((qr, idx) => 
        qr.data.map(row => ({ _query: `Query ${idx + 1}: ${qr.purpose}`, ...row }))
      )

      // Save assistant message
      const assistantMessage = new ChatMessageEntity()
      assistantMessage.session = session
      assistantMessage.role = 'assistant'
      assistantMessage.content = responseContent
      assistantMessage.answer = responseContent
      assistantMessage.data = this.sanitizeBigIntValues(combinedData.slice(0, 100))
      assistantMessage.sql = allSQLs.join('\n\n')
      assistantMessage.executionTime = executionTimeMs
      assistantMessage.chart = primaryChart
      assistantMessage.metadata = {
        isStrategicAnalysis: true,
        queryCount: decomposed.subQueries.length,
        chartsGenerated: charts.length,
        totalQueriesWithData: meaningfulResults.length,
        confidence: analysis.confidence,
        recommendations: analysis.recommendations,
        charts: charts // Store ALL charts for FE to render
      }

      await chatMessageRepository.save(assistantMessage)

      // Update session status
      await analysisSessionRepository.update(request.sessionId, {
        status: 'ready',
        lastActivityAt: new Date()
      })

      return assistantMessage
    } catch (error) {
      console.error('[Strategic] Error:', error)
      // Fallback to regular NL2SQL on error
      const nlResult = await this.naturalLanguageToSQL(request.sessionId, request.message, tableName)
      if (nlResult.needsClarification) {
        return this.createClarificationMessage(session, nlResult.clarificationMessage)
      }
      const queryResult = await this.executeQueryInternal(request.sessionId, nlResult.sql)
      const chartData = await this.detectAndFormatChart(queryResult, request.message, columnDisplayNames)
      const responseContent = this.generateResponseMessage(queryResult, chartData, columnDisplayNames)
      return this.createAssistantMessage(session, responseContent, queryResult, nlResult.sql, chartData)
    }
  }

  /**
   * Helper: Create clarification message
   */
  private async createClarificationMessage(session: any, message?: string): Promise<ChatMessageEntity> {
    const msgContent = message || 'Bạn có thể mô tả rõ hơn câu hỏi được không?'
    const clarificationMessage = new ChatMessageEntity()
    clarificationMessage.session = session
    clarificationMessage.role = 'assistant'
    clarificationMessage.content = msgContent
    clarificationMessage.answer = msgContent
    clarificationMessage.data = []
    clarificationMessage.executionTime = 0

    await chatMessageRepository.save(clarificationMessage)

    await analysisSessionRepository.update(session.id, {
      status: 'ready',
      lastActivityAt: new Date()
    })

    return clarificationMessage
  }

  /**
   * Helper: Create assistant message
   */
  private async createAssistantMessage(
    session: any,
    content: string,
    queryResult: IQueryResult,
    sql: string,
    chartData: IChartData | null
  ): Promise<ChatMessageEntity> {
    const assistantMessage = new ChatMessageEntity()
    assistantMessage.session = session
    assistantMessage.role = 'assistant'
    assistantMessage.content = content
    assistantMessage.answer = content
    assistantMessage.data = this.sanitizeBigIntValues(queryResult.rows)
    assistantMessage.sql = sql
    assistantMessage.executionTime = queryResult.executionTimeMs
    assistantMessage.chart = chartData

    await chatMessageRepository.save(assistantMessage)

    await analysisSessionRepository.update(session.id, {
      status: 'ready',
      lastActivityAt: new Date()
    })

    return assistantMessage
  }

  /**
   * Convert natural language to SQL using AI
   * Returns { sql, needsClarification, clarificationMessage }
   */
  private async naturalLanguageToSQL(sessionId: number, question: string, tableName: string): Promise<{
    sql: string
    needsClarification: boolean
    clarificationMessage?: string
    confidence?: number
  }> {
    // Get column information for context
    const columns = await this.sessionService.getColumnDetails(sessionId)
    const columnNames = columns.map(c => c.columnName.toLowerCase())

    // Check if question is unrelated to data
    const unrelatedCheck = this.checkUnrelatedQuestion(question, columnNames)
    if (unrelatedCheck.isUnrelated) {
      return {
        sql: '',
        needsClarification: true,
        clarificationMessage: unrelatedCheck.message,
        confidence: 0
      }
    }

    // Build schema for NL2SQL
    const schema = {
      tables: [{
        name: tableName,
        columns: columns.map(col => ({
          name: col.columnName,
          type: col.dataType,
          nullable: true
        })),
        rowCount: 0
      }],
      timestamp: Date.now()
    }

    // Get conversation history for context (last 10 messages)
    const chatHistory = await this.getChatHistory(sessionId, 10)
    const conversationHistory = chatHistory
      .filter(msg => msg.content) // Filter out empty messages
      .map(msg => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.role === 'user' ? msg.content : (msg.answer || msg.content)
      }))

    // Use NL2SQL service to generate SQL with conversation context
    const result = await generateSQLWithRetry({
      query: question,
      schema,
      conversationHistory
    })

    if (result.status === 'error') {
      throw new Error(result.error || 'Failed to generate SQL')
    }

    if (result.status === 'clarification') {
      return {
        sql: '',
        needsClarification: true,
        clarificationMessage: result.clarificationQuestion || 'Bạn có thể mô tả rõ hơn câu hỏi được không?',
        confidence: result.confidence
      }
    }

    // Check confidence - if too low, ask for clarification
    const confidence = result.confidence || 0.5
    const CONFIDENCE_THRESHOLD = 0.7

    if (confidence < CONFIDENCE_THRESHOLD) {
      const clarificationMessage = this.generateLowConfidenceMessage(question, columns.map(c => c.columnName), confidence)
      return {
        sql: '',
        needsClarification: true,
        clarificationMessage,
        confidence
      }
    }

    // Clean up the response (remove markdown code blocks if present)
    let cleanedSQL = (result.sql || '').trim()
    if (cleanedSQL.startsWith('```sql')) {
      cleanedSQL = cleanedSQL.replace(/```sql\n?/g, '').replace(/```\n?/g, '').trim()
    } else if (cleanedSQL.startsWith('```')) {
      cleanedSQL = cleanedSQL.replace(/```\n?/g, '').trim()
    }

    return {
      sql: cleanedSQL,
      needsClarification: false,
      confidence
    }
  }

  /**
   * Check if question is unrelated to the data
   */
  private checkUnrelatedQuestion(question: string, columnNames: string[]): { isUnrelated: boolean; message: string } {
    const lowerQuestion = question.toLowerCase().trim()

    // Patterns for clearly unrelated questions
    const unrelatedPatterns = [
      // Greetings
      /^(hi|hello|xin chào|chào|hey|yo)[\s!.]*$/i,
      // General chat
      /^(bạn là ai|you are|who are you|tên bạn là gì|what is your name)/i,
      /^(bạn có khỏe không|how are you|khỏe không)/i,
      /^(cảm ơn|thank|thanks)/i,
      /^(tạm biệt|bye|goodbye)/i,
      // Off-topic questions
      /thời tiết|weather/i,
      /tin tức|news/i,
      /^(kể chuyện|tell me a story|joke|truyện cười)/i,
      /^(viết code|write code|programming)/i,
      /^(dịch|translate)/i,
      // Very short/meaningless
      /^.{0,2}$/,
      /^[?!.]+$/,
    ]

    for (const pattern of unrelatedPatterns) {
      if (pattern.test(lowerQuestion)) {
        return {
          isUnrelated: true,
          message: this.generateUnrelatedMessage(columnNames)
        }
      }
    }

    // Check if question has any data-related keywords
    const dataKeywords = [
      'tổng', 'sum', 'total', 'count', 'đếm', 'số lượng',
      'trung bình', 'average', 'avg', 'mean',
      'cao nhất', 'max', 'maximum', 'lớn nhất',
      'thấp nhất', 'min', 'minimum', 'nhỏ nhất',
      'top', 'bottom', 'first', 'last',
      'theo', 'by', 'group', 'nhóm',
      'so sánh', 'compare', 'versus', 'vs',
      'trend', 'xu hướng', 'biến động',
      'filter', 'lọc', 'where', 'điều kiện',
      'show', 'hiển thị', 'xem', 'list', 'danh sách',
      'doanh thu', 'revenue', 'sales', 'bán',
      'khách hàng', 'customer', 'user',
      'sản phẩm', 'product', 'item',
      'đơn hàng', 'order', 'transaction',
      'ngày', 'tháng', 'năm', 'date', 'month', 'year', 'time',
      'bao nhiêu', 'how many', 'how much',
      ...columnNames // Include column names as keywords
    ]

    const hasDataKeyword = dataKeywords.some(keyword => 
      lowerQuestion.includes(keyword.toLowerCase())
    )

    if (!hasDataKeyword && lowerQuestion.length > 5) {
      // Question doesn't seem related to data analysis
      return {
        isUnrelated: true,
        message: this.generateUnrelatedMessage(columnNames)
      }
    }

    return { isUnrelated: false, message: '' }
  }

  /**
   * Generate message for unrelated questions
   */
  private generateUnrelatedMessage(columnNames: string[]): string {
    const intro = `Xin lỗi, tôi là trợ lý phân tích dữ liệu và chỉ có thể giúp bạn truy vấn và phân tích dữ liệu trong dataset này.`
    
    const availableData = columnNames.length > 0 
      ? `\n\n📊 Dữ liệu hiện có bao gồm các cột: ${columnNames.slice(0, 8).join(', ')}${columnNames.length > 8 ? '...' : ''}`
      : ''

    const suggestions = `\n\n💡 Bạn có thể hỏi tôi những câu như:
- "Tổng doanh thu là bao nhiêu?"
- "Top 10 sản phẩm bán chạy nhất"
- "Xu hướng theo tháng"
- "So sánh dữ liệu giữa các nhóm"
- "Cho xem 10 dòng đầu tiên"`

    return intro + availableData + suggestions
  }

  /**
   * Generate clarification message for low confidence queries
   */
  private generateLowConfidenceMessage(question: string, columnNames: string[], confidence: number): string {
    const intro = `Câu hỏi "${question}" hơi mơ hồ (độ tin cậy: ${Math.round(confidence * 100)}%).`
    
    const availableColumns = columnNames.length > 0
      ? `\n\n📊 Dữ liệu của bạn có các cột: ${columnNames.slice(0, 6).join(', ')}${columnNames.length > 6 ? '...' : ''}`
      : ''

    // Suggest based on available columns
    const suggestions: string[] = ['\n\n💡 Bạn có thể hỏi cụ thể hơn như:']
    
    if (columnNames.length > 0) {
      suggestions.push(`- "Tổng ${columnNames[0]} là bao nhiêu?"`)
      suggestions.push(`- "Cho xem 10 dòng đầu tiên"`)
      if (columnNames.length > 1) {
        suggestions.push(`- "${columnNames[0]} theo ${columnNames[1]}"`)
        suggestions.push(`- "Top 10 ${columnNames[1]} có ${columnNames[0]} cao nhất"`)
      }
    }

    return intro + availableColumns + suggestions.join('\n')
  }

  /**
   * Execute query internally
   */
  private async executeQueryInternal(sessionId: number, sqlQuery: string): Promise<IQueryResult> {
    const startTime = Date.now()

    // Get session to know allowed table
    const session = await analysisSessionRepository.findOne({ where: { id: sessionId } })
    const allowedTables = session
      ? [session.duckdbTableName, session.duckdbCleanedTable].filter(Boolean) as string[]
      : []

    // Validate SQL before execution
    const validation = validateSQL(sqlQuery, allowedTables)
    if (!validation.isValid) {
      throw new Error(`SQL validation failed: ${validation.error}`)
    }

    // Use sanitized SQL
    const safeSql = validation.sanitizedSQL || sqlQuery

    // Get DuckDB executor
    const executor = this.sessionService.getDuckDBExecutor()

    // Execute query using safeQuery (read-only protection)
    const rows = await executor.safeQuery(safeSql)

    const executionTimeMs = Date.now() - startTime

    // Get column names
    const columns = rows.length > 0 ? Object.keys(rows[0]) : []

    return {
      columns,
      rows,
      rowCount: rows.length,
      executionTimeMs
    }
  }

  /**
   * Detect best chart type and format data using AI
   * Uses displayName mapping for human-friendly axis labels
   */
  private async detectAndFormatChart(
    queryResult: IQueryResult,
    userQuery: string,
    columnDisplayNames?: Map<string, string>
  ): Promise<IChartData | null> {
    if (queryResult.rowCount === 0) {
      return null
    }

    const { columns, rows, rowCount } = queryResult

    // If only 1 column with 1 row, no chart needed
    if (columns.length < 2 && rowCount === 1) {
      return null
    }

    // Helper to get display name
    const getDisplayName = (col: string) => {
      if (columnDisplayNames?.has(col)) {
        return columnDisplayNames.get(col)!
      }
      return this.formatColumnName(col)
    }

    // Detect column types
    const columnTypes = detectColumnTypes(columns, rows)

    // Use AI to recommend chart
    const recommendation = await recommendChart({
      userQuery,
      columns,
      rows,
      rowCount,
      columnTypes
    })

    // Convert to IChartData format with display names for axes
    return {
      type: recommendation.type,
      title: recommendation.title,
      subtitle: recommendation.subtitle,
      description: recommendation.description,
      xAxis: recommendation.xAxis,
      yAxis: recommendation.yAxis,
      xAxisLabel: getDisplayName(recommendation.xAxis),
      yAxisLabel: getDisplayName(recommendation.yAxis),
      config: recommendation.config,
      insights: recommendation.insights,
      confidence: recommendation.confidence
    }
  }

  /**
   * Generate response message - natural and informative
   * Uses displayName mapping for human-friendly column names
   */
  private generateResponseMessage(
    queryResult: IQueryResult,
    chartData: IChartData | null,
    columnDisplayNames?: Map<string, string>
  ): string {
    const { rows, rowCount, columns } = queryResult

    // Helper to get display name
    const getDisplayName = (col: string) => {
      if (columnDisplayNames?.has(col)) {
        return columnDisplayNames.get(col)!
      }
      return this.formatColumnName(col)
    }

    // No results
    if (rowCount === 0) {
      return 'Không tìm thấy dữ liệu nào phù hợp với yêu cầu của bạn. Bạn có thể thử với điều kiện khác nhé! 🔍'
    }

    // Single value result (COUNT, SUM, AVG, etc.)
    if (rowCount === 1 && columns.length === 1) {
      const value = rows[0][columns[0]]
      const formattedValue = this.formatValue(value)
      const columnLabel = getDisplayName(columns[0])
      return `${columnLabel} là **${formattedValue}** 📊`
    }

    // Single row with multiple columns
    if (rowCount === 1 && columns.length > 1) {
      const details = columns.map(col => {
        const value = rows[0][col]
        return `• ${getDisplayName(col)}: **${this.formatValue(value)}**`
      })
      return `Đây là kết quả cho bạn:\n\n${details.join('\n')}`
    }

    // Multiple rows - provide summary with insights
    let message = rowCount <= 10
      ? `Mình tìm thấy **${rowCount} kết quả** cho bạn! 📋`
      : `Có **${rowCount.toLocaleString('vi-VN')} kết quả** phù hợp với yêu cầu của bạn 📊`

    // Add key insights (with display names)
    const insights = this.generateInsightsFromData(rows, columns, columnDisplayNames)
    if (insights.length > 0) {
      message += `\n\n📌 **Điểm nổi bật:**\n${insights.join('\n')}`
    }

    // Add chart info
    if (chartData) {
      const chartNames: Record<string, string> = {
        bar: 'biểu đồ cột',
        line: 'biểu đồ đường',
        pie: 'biểu đồ tròn',
        donut: 'biểu đồ donut',
        area: 'biểu đồ vùng',
        scatter: 'biểu đồ phân tán',
        table: 'bảng dữ liệu'
      }
      const chartName = chartNames[chartData.type] || 'biểu đồ'
      message += `\n\n📈 Mình đã tạo ${chartName} để bạn dễ hình dung hơn nhé!`
    }

    return message
  }

  /**
   * Format value for display
   */
  private formatValue(value: any): string {
    if (value === null || value === undefined) return 'N/A'
    if (typeof value === 'bigint') return Number(value).toLocaleString('vi-VN')
    if (typeof value === 'number') {
      if (Math.abs(value) >= 1000000000) {
        return (value / 1000000000).toFixed(1) + ' tỷ'
      }
      if (Math.abs(value) >= 1000000) {
        return (value / 1000000).toFixed(1) + ' triệu'
      }
      if (Math.abs(value) >= 1000) {
        return value.toLocaleString('vi-VN')
      }
      if (!Number.isInteger(value)) {
        return value.toFixed(2)
      }
      return value.toLocaleString('vi-VN')
    }
    if (value instanceof Date) {
      return value.toLocaleDateString('vi-VN')
    }
    return String(value)
  }

  /**
   * Format column name to be more readable
   */
  private formatColumnName(name: string): string {
    return name
      .replace(/_/g, ' ')
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim()
  }

  /**
   * Generate insights from query results
   * Uses displayName mapping for human-friendly column names
   */
  private generateInsightsFromData(
    rows: any[],
    columns: string[],
    columnDisplayNames?: Map<string, string>
  ): string[] {
    const insights: string[] = []
    if (rows.length === 0) return insights

    // Helper to get display name
    const getDisplayName = (col: string) => {
      if (columnDisplayNames?.has(col)) {
        return columnDisplayNames.get(col)!
      }
      return this.formatColumnName(col)
    }

    // Find numeric and label columns
    const numericCols = columns.filter(col => {
      const val = rows[0][col]
      return typeof val === 'number' || typeof val === 'bigint'
    })
    const labelCols = columns.filter(col => typeof rows[0][col] === 'string')

    if (numericCols.length === 0) return insights

    const numCol = numericCols[0]
    const labelCol = labelCols[0]
    const values = rows.map(r => Number(r[numCol])).filter(v => !isNaN(v))

    if (values.length === 0) return insights

    const max = Math.max(...values)
    const min = Math.min(...values)
    const sum = values.reduce((a, b) => a + b, 0)
    const avg = sum / values.length

    // Get display names for columns
    const numColDisplay = getDisplayName(numCol)
    const labelColDisplay = labelCol ? getDisplayName(labelCol) : ''

    // Find top item
    const maxRow = rows.find(r => Number(r[numCol]) === max)
    if (maxRow && labelCol) {
      const labelValue = maxRow[labelCol]
      // Format label value with context (e.g., "Mã khách hàng CUS-9909" instead of just "CUS-9909")
      const formattedLabel = this.formatLabelWithContext(labelValue, labelColDisplay)
      insights.push(`• Cao nhất: **${formattedLabel}** với ${numColDisplay} = **${this.formatValue(max)}**`)
    }

    // Find bottom item (if different from top)
    if (rows.length > 1) {
      const minRow = rows.find(r => Number(r[numCol]) === min)
      if (minRow && labelCol && minRow !== maxRow) {
        const labelValue = minRow[labelCol]
        const formattedLabel = this.formatLabelWithContext(labelValue, labelColDisplay)
        insights.push(`• Thấp nhất: **${formattedLabel}** với ${numColDisplay} = **${this.formatValue(min)}**`)
      }
    }

    // Add average and total for larger datasets
    if (rows.length > 3) {
      insights.push(`• Trung bình: **${this.formatValue(avg)}**`)
      if (rows.length <= 20) {
        insights.push(`• Tổng cộng: **${this.formatValue(sum)}**`)
      }
    }

    return insights.slice(0, 4) // Max 4 insights
  }

  /**
   * Format label value with context (e.g., "Mã khách hàng CUS-9909")
   */
  private formatLabelWithContext(value: any, columnDisplayName: string): string {
    const strValue = String(value)

    // Check if value looks like an ID code (e.g., CUS-1234, ORD-5678)
    const isIdCode = /^[A-Z]{2,4}[-_]?\d+$/i.test(strValue)

    if (isIdCode && columnDisplayName) {
      // Add context: "Mã khách hàng CUS-9909"
      return `${columnDisplayName} ${strValue}`
    }

    return strValue
  }

  /**
   * Suggest relevant queries based on data with difficulty levels
   * Returns AI-generated suggestions organized by difficulty
   */
  async suggestQueries(sessionId: number, difficulty?: string): Promise<any> {
    const session = await analysisSessionRepository.findOne({
      where: { id: sessionId }
    })

    if (!session) {
      throw new Error('Session not found')
    }

    const columns = await this.sessionService.getColumnDetails(sessionId)
    const tableName = session.duckdbCleanedTable || session.duckdbTableName

    // Import AI suggestions service
    const { generateQuerySuggestions, getDifficultyLabel, getCategoryLabel } = await import('../ai/query-suggestions.service')

    // Prepare input for AI
    const input = {
      columns: columns.map(col => ({
        name: col.columnName,
        type: col.dataType,
        displayName: col.displayName,
        sampleValues: col.sampleValues,
        nullPercentage: col.nullPercentage,
        uniqueCount: col.uniqueCount
      })),
      tableName,
      totalRows: session.totalRows || 0
    }

    // Generate AI suggestions
    const result = await generateQuerySuggestions(input)

    // If specific difficulty requested, filter
    if (difficulty && ['easy', 'medium', 'hard', 'expert'].includes(difficulty)) {
      const filtered = result.byDifficulty[difficulty as keyof typeof result.byDifficulty]
      return {
        difficulty,
        difficultyLabel: getDifficultyLabel(difficulty as any),
        suggestions: filtered.map(s => ({
          ...s,
          difficultyLabel: getDifficultyLabel(s.difficulty),
          categoryLabel: getCategoryLabel(s.category)
        })),
        total: filtered.length
      }
    }

    // Return all suggestions organized by difficulty
    return {
      all: result.suggestions.map(s => ({
        ...s,
        difficultyLabel: getDifficultyLabel(s.difficulty),
        categoryLabel: getCategoryLabel(s.category)
      })),
      byDifficulty: {
        easy: {
          label: getDifficultyLabel('easy'),
          suggestions: result.byDifficulty.easy.map(s => ({
            ...s,
            categoryLabel: getCategoryLabel(s.category)
          }))
        },
        medium: {
          label: getDifficultyLabel('medium'),
          suggestions: result.byDifficulty.medium.map(s => ({
            ...s,
            categoryLabel: getCategoryLabel(s.category)
          }))
        },
        hard: {
          label: getDifficultyLabel('hard'),
          suggestions: result.byDifficulty.hard.map(s => ({
            ...s,
            categoryLabel: getCategoryLabel(s.category)
          }))
        },
        expert: {
          label: getDifficultyLabel('expert'),
          suggestions: result.byDifficulty.expert.map(s => ({
            ...s,
            categoryLabel: getCategoryLabel(s.category)
          }))
        }
      },
      total: result.suggestions.length
    }
  }

  /**
   * Sanitize BigInt values in query results to avoid JSON serialization issues
   */
  private sanitizeBigIntValues(rows: any[]): any[] {
    return rows.map(row => {
      const sanitized: any = {}
      for (const [key, value] of Object.entries(row)) {
        sanitized[key] = typeof value === 'bigint' ? value.toString() : value
      }
      return sanitized
    })
  }
}
