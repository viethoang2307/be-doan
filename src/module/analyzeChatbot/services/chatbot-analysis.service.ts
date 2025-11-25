import { ChatMessageEntity } from '@/models/entity/chatMessage.entity'
import { chatMessageRepository } from '@/repository/analysisRepo/chatMessage.repository'
import { analysisSessionRepository } from '@/repository/analysisRepo/analysisSession.repository'
import { injectable, inject } from 'tsyringe'
import { AnalysisSessionService } from './analysis-session.service'
import { IChartData, IQueryResult } from '../interfaces/analysis.interface'
import { ChatbotAIService } from '../ai/chatbot-ai.service'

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
    private readonly sessionService: AnalysisSessionService,
    @inject(ChatbotAIService)
    private readonly aiService: ChatbotAIService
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

      // Convert natural language to SQL using AI
      const sqlQuery = await this.naturalLanguageToSQL(request.sessionId, request.message, tableName)

      // Execute query
      const queryResult = await this.executeQueryInternal(request.sessionId, sqlQuery)

      // Detect chart type and format data
      const chartData = await this.detectAndFormatChart(queryResult)

      // Generate response message
      const responseContent = this.generateResponseMessage(queryResult, chartData)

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
      const chartData = await this.detectAndFormatChart(queryResult)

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
   * Convert natural language to SQL using AI
   */
  private async naturalLanguageToSQL(sessionId: number, question: string, tableName: string): Promise<string> {
    // Get column information for context
    const columns = await this.sessionService.getColumnDetails(sessionId)

    // Build schema context
    const schemaContext = columns
      .map((col) => `${col.columnName} (${col.dataType})`)
      .join(', ')

    // Use AI service to generate SQL
    const prompt = `Given a table named "${tableName}" with columns: ${schemaContext}

User question: "${question}"

Generate a valid DuckDB SQL query to answer this question. Return ONLY the SQL query, no explanations.
Rules:
- Use double quotes for column names if they contain spaces or special characters
- Use LIMIT clause for large results (default 100)
- For aggregations, use appropriate GROUP BY
- For time series, use appropriate date functions
- Return only SELECT queries, no INSERT/UPDATE/DELETE`

    const sqlQuery = await this.aiService.generateSQL(prompt)

    // Clean up the response (remove markdown code blocks if present)
    let cleanedSQL = sqlQuery.trim()
    if (cleanedSQL.startsWith('```sql')) {
      cleanedSQL = cleanedSQL.replace(/```sql\n?/g, '').replace(/```\n?/g, '').trim()
    } else if (cleanedSQL.startsWith('```')) {
      cleanedSQL = cleanedSQL.replace(/```\n?/g, '').trim()
    }

    return cleanedSQL
  }

  /**
   * Execute query internally
   */
  private async executeQueryInternal(sessionId: number, sqlQuery: string): Promise<IQueryResult> {
    const startTime = Date.now()

    // Get DuckDB executor
    const executor = this.sessionService.getDuckDBExecutor()

    // Execute query
    const rows = await executor.all(sqlQuery)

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
   * Detect best chart type and format data
   */
  private async detectAndFormatChart(queryResult: IQueryResult): Promise<IChartData | null> {
    if (queryResult.rowCount === 0) {
      return null
    }

    const { columns, rows } = queryResult

    // If only 1 column, can't create meaningful chart
    if (columns.length < 2) {
      return null
    }

    // Detect data types
    const firstRow = rows[0]
    const columnTypes = columns.map((col) => {
      const value = firstRow[col]
      if (typeof value === 'number') return 'numeric'
      if (value instanceof Date) return 'date'
      return 'string'
    })

    // Find label column (first string column) and value columns (numeric columns)
    const labelColumnIndex = columnTypes.findIndex((type) => type === 'string')
    const valueColumnIndices = columnTypes
      .map((type, idx) => (type === 'numeric' ? idx : -1))
      .filter((idx) => idx !== -1)

    if (labelColumnIndex === -1 || valueColumnIndices.length === 0) {
      // No suitable columns for chart
      return null
    }

    const labelColumn = columns[labelColumnIndex]
    const valueColumn = columns[valueColumnIndices[0]]

    // Determine chart type based on data characteristics
    let chartType: 'bar' | 'line' | 'pie' | 'scatter' = 'bar'

    // If label column looks like dates, use line chart
    if (columnTypes[labelColumnIndex] === 'date' || this.looksLikeDate(labelColumn)) {
      chartType = 'line'
    }
    // If few rows (< 10) and one value column, pie chart works well
    else if (rows.length < 10 && valueColumnIndices.length === 1) {
      chartType = 'pie'
    }
    // If two numeric columns, scatter plot
    else if (valueColumnIndices.length >= 2 && labelColumnIndex === -1) {
      chartType = 'scatter'
    }

    // Format data based on chart type
    return this.formatChartData(chartType, rows, labelColumn, valueColumn)
  }

  /**
   * Format data for specific chart type (FE format)
   */
  private formatChartData(
    chartType: 'bar' | 'line' | 'pie' | 'scatter',
    rows: any[],
    labelColumn: string,
    valueColumn: string
  ): IChartData {
    // Generate title and description based on chart type
    let title = ''
    let description = ''

    switch (chartType) {
      case 'bar':
        title = `${valueColumn} by ${labelColumn}`
        description = `Bar chart showing ${valueColumn} distribution across ${labelColumn}`
        break
      case 'line':
        title = `${valueColumn} trend over ${labelColumn}`
        description = `Line chart showing ${valueColumn} changes over time`
        break
      case 'pie':
        title = `${valueColumn} distribution`
        description = `Pie chart showing proportion of ${valueColumn} by ${labelColumn}`
        break
      case 'scatter':
        title = `${labelColumn} vs ${valueColumn}`
        description = `Scatter plot showing relationship between ${labelColumn} and ${valueColumn}`
        break
    }

    // Return FE format
    return {
      type: chartType,
      title,
      description,
      xAxis: labelColumn,
      yAxis: valueColumn
    }
  }

  /**
   * Generate response message
   */
  private generateResponseMessage(queryResult: IQueryResult, chartData: IChartData | null): string {
    let message = `I found ${queryResult.rowCount} result(s).`

    if (queryResult.rowCount > 0) {
      message += ` Here's what I found:`

      if (chartData) {
        message += ` I've created a ${chartData.type} chart to visualize the data.`
      }
    } else {
      message = 'No results found for your query.'
    }

    return message
  }

  /**
   * Helper: Check if column name looks like a date
   */
  private looksLikeDate(columnName: string): boolean {
    const dateKeywords = ['date', 'time', 'day', 'month', 'year', 'created', 'updated']
    const lowerName = columnName.toLowerCase()
    return dateKeywords.some((keyword) => lowerName.includes(keyword))
  }



  /**
   * Suggest relevant queries based on data
   */
  async suggestQueries(sessionId: number): Promise<string[]> {
    const columns = await this.sessionService.getColumnDetails(sessionId)

    const suggestions: string[] = []

    // Find numeric columns for aggregations
    const numericColumns = columns.filter((col) =>
      ['INTEGER', 'DOUBLE', 'DECIMAL', 'BIGINT'].some((type) => col.dataType.includes(type))
    )

    // Find string columns for grouping
    const stringColumns = columns.filter((col) => col.dataType.includes('VARCHAR') || col.dataType.includes('TEXT'))

    // Find date columns
    const dateColumns = columns.filter((col) => col.dataType.includes('DATE') || col.dataType.includes('TIMESTAMP'))

    // Generate suggestions
    if (numericColumns.length > 0) {
      suggestions.push(`What is the average ${numericColumns[0].columnName}?`)
      suggestions.push(`Show me the total ${numericColumns[0].columnName}`)
    }

    if (stringColumns.length > 0 && numericColumns.length > 0) {
      suggestions.push(`Show me ${numericColumns[0].columnName} by ${stringColumns[0].columnName}`)
      suggestions.push(`What are the top 10 ${stringColumns[0].columnName}?`)
    }

    if (dateColumns.length > 0 && numericColumns.length > 0) {
      suggestions.push(`Show me ${numericColumns[0].columnName} over time`)
      suggestions.push(`What is the trend in ${numericColumns[0].columnName}?`)
    }

    suggestions.push('Show me a summary of the data')
    suggestions.push('What are the most common values?')

    return suggestions.slice(0, 5) // Return top 5 suggestions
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
