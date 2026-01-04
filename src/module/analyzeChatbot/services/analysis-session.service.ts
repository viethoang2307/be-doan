import { gcsConfig } from '@/config/gcs.config'
import { AnalysisSessionEntity } from '@/models/entity/analysisSession.entity'
import { SessionColumnEntity } from '@/models/entity/sessionColumn.entity'
import { analysisSessionRepository } from '@/repository/analysisRepo/analysisSession.repository'
import { sessionColumnRepository } from '@/repository/analysisRepo/sessionColumn.repository'
import { datasetRepository } from '@/repository/datasetRepo/dataset.repository'
import { userRepository } from '@/repository/userRepo/user.repository'
import * as fs from 'fs'
import * as os from 'os'
import * as path from 'path'
import { injectable } from 'tsyringe'
import { CleaningOptions, DataCleaner } from '../cleaning/data-cleaner'
import { DuckDBExecutor } from '../database/duckdb-executor'

export interface CreateSessionRequest {
  userId: number
  datasetId: number
  sessionName?: string
  autoClean?: boolean
  cleaningOptions?: CleaningOptions
}

export interface SessionOverview {
  session: AnalysisSessionEntity
  columns: SessionColumnEntity[]
  overview: {
    fileSize: string
    completeness: number
    dataQualityScore: number
  }
}

@injectable()
export class AnalysisSessionService {
  private duckdbExecutor: DuckDBExecutor
  private dataCleaner: DataCleaner
  private initPromise: Promise<void> | null = null

  constructor() {
    // Use shared DuckDB instance
    const { getSharedDuckDB, initializeSharedDuckDB } = require('@/module/analyzeChatbot/database/duckdb-shared')
    this.duckdbExecutor = getSharedDuckDB()
    this.dataCleaner = new DataCleaner(this.duckdbExecutor)

    // Initialize DuckDB in background
    this.initPromise = initializeSharedDuckDB().catch((err: any) => {
      console.error('[AnalysisSessionService] Failed to initialize DuckDB:', err)
      this.initPromise = null
    })
  }

  /**
   * Ensure DuckDB is initialized before operations
   */
  private async ensureInitialized(): Promise<void> {
    if (this.initPromise) {
      await this.initPromise
    }
  }

  async createSession(request: CreateSessionRequest): Promise<AnalysisSessionEntity> {
    // Ensure DuckDB is initialized
    await this.ensureInitialized()

    // Validate user
    const user = await userRepository.findOne({ where: { id: request.userId } })
    if (!user) {
      throw new Error('User not found')
    }

    // Validate dataset
    const dataset = await datasetRepository.findOne({
      where: { id: request.datasetId },
      relations: ['storageObjects']
    })
    if (!dataset) {
      throw new Error('Dataset not found')
    }

    // Find dataset file (not thumbnail)
    const datasetFile = dataset.storageObjects.find((so) => so.fileType === 'dataset')
    if (!datasetFile) {
      throw new Error('Dataset file not found')
    }

    // Check if file is CSV
    if (!datasetFile.mimeType.includes('csv') && !datasetFile.originalName.toLowerCase().endsWith('.csv')) {
      throw new Error('Only CSV files are supported for analysis')
    }

    // Generate unique DuckDB table name
    const timestamp = Date.now()
    const duckdbTableName = `session_${timestamp}`

    // Create session record
    const session = analysisSessionRepository.create({
      user,
      dataset,
      sessionName: request.sessionName || `Analysis of ${dataset.name}`,
      status: 'initializing',
      duckdbTableName,
      totalRows: 0,
      totalColumns: 0,
      fileSizeBytes: datasetFile.size || 0,
      isCleaned: false,
      lastActivityAt: new Date()
    })

    const savedSession = await analysisSessionRepository.save(session)

    // Load data in background (async)
    this.initializeSession(savedSession.id, datasetFile.uri, request.autoClean, request.cleaningOptions).catch(
      (error) => {
        console.error(`❌ Failed to initialize session ${savedSession.id}:`)
        console.error('Error message:', error.message)
        console.error('Error stack:', error.stack)
        // Update session status to error
        analysisSessionRepository.update(savedSession.id, { status: 'error' })
      }
    )

    return savedSession
  }

  /**
   * Initialize session: load data and compute statistics
   */
  private async initializeSession(
    sessionId: number,
    gcsUri: string,
    autoClean?: boolean,
    cleaningOptions?: CleaningOptions
  ): Promise<void> {
    const session = await analysisSessionRepository.findOne({ where: { id: sessionId } })
    if (!session) {
      throw new Error('Session not found')
    }

    try {
      // Step 1: Load data from GCS into DuckDB
      await this.loadDataFromGCS(session, gcsUri)

      // Step 2: Apply cleaning if requested
      if (autoClean && cleaningOptions) {
        await this.applyDataCleaning(sessionId, cleaningOptions)
      }

      // Step 3: Compute column statistics
      await this.computeColumnStatistics(sessionId)

      // Step 4: Update session status
      await analysisSessionRepository.update(sessionId, {
        status: 'ready',
        dataLoadedAt: new Date(),
        lastActivityAt: new Date()
      })
    } catch (error) {
      console.error('Session initialization failed:', error)
      await analysisSessionRepository.update(sessionId, { status: 'error' })
      throw error
    }
  }

  /**
   * Load CSV data from GCS into DuckDB
   */
  private async loadDataFromGCS(session: AnalysisSessionEntity, gcsUri: string): Promise<void> {
    let tempFilePath: string | null = null

    try {
      // Download file from GCS to temp location
      tempFilePath = await this.downloadFromGCS(gcsUri)

      // Load CSV into DuckDB
      await this.duckdbExecutor.exec(`
        CREATE TABLE ${session.duckdbTableName} AS
        SELECT * FROM read_csv_auto('${tempFilePath.replace(/\\/g, '/')}', 
          header=true,
          ignore_errors=true,
          max_line_size=1048576
        );
      `)

      // Get row and column count
      const countResult = await this.duckdbExecutor.all(`
        SELECT COUNT(*) as row_count FROM ${session.duckdbTableName}
      `)
      const totalRows = Number(countResult[0].row_count)

      const columnsResult = await this.duckdbExecutor.all(`DESCRIBE ${session.duckdbTableName}`)
      const totalColumns = columnsResult.length

      // Update session
      await analysisSessionRepository.update(session.id, {
        totalRows,
        totalColumns
      })
    } finally {
      // Cleanup temp file
      if (tempFilePath && fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath)
      }
    }
  }

  /**
   * Download file from GCS to temp location
   */
  private async downloadFromGCS(gcsUri: string): Promise<string> {
    if (!gcsConfig.isInitialized()) {
      throw new Error('GCS is not initialized')
    }

    // Parse GCS URI: gs://bucket-name/path/to/file.csv
    const match = gcsUri.match(/^gs:\/\/([^\/]+)\/(.+)$/)
    if (!match) {
      throw new Error(`Invalid GCS URI: ${gcsUri}`)
    }

    const bucketName = match[1]
    const filePath = match[2]

    // Create temp file
    const tempDir = os.tmpdir()
    const tempFileName = `analysis_${Date.now()}_${path.basename(filePath)}`
    const tempFilePath = path.join(tempDir, tempFileName)

    // Download from GCS
    const bucket = gcsConfig.getStorage().bucket(bucketName)
    const file = bucket.file(filePath)

    await file.download({ destination: tempFilePath })

    return tempFilePath
  }

  /**
   * Apply data cleaning to session
   */
  async applyDataCleaning(sessionId: number, cleaningOptions: CleaningOptions): Promise<void> {
    const session = await analysisSessionRepository.findOne({ where: { id: sessionId } })
    if (!session) {
      throw new Error('Session not found')
    }

    // Get current table name
    const sourceTable = session.duckdbCleanedTable || session.duckdbTableName

    // Apply cleaning
    const result = await this.dataCleaner.cleanData(sourceTable, cleaningOptions)

    // Update session
    await analysisSessionRepository.update(sessionId, {
      duckdbCleanedTable: result.cleanedTableName,
      isCleaned: true,
      cleaningOptions: cleaningOptions as any,
      cleanedAt: new Date(),
      totalRows: result.cleanedRowCount
    })

    // Recompute column statistics after cleaning
    await this.computeColumnStatistics(sessionId)
  }

  /**
   * Compute statistics for all columns
   */
  private async computeColumnStatistics(sessionId: number): Promise<void> {
    const session = await analysisSessionRepository.findOne({ where: { id: sessionId } })
    if (!session) {
      throw new Error('Session not found')
    }

    // Get active table (cleaned or original)
    const tableName = session.duckdbCleanedTable || session.duckdbTableName

    // Get column information
    const columns = await this.duckdbExecutor.all(`DESCRIBE ${tableName}`)

    // Delete existing column stats
    await sessionColumnRepository.delete({ session: { id: sessionId } })

    // Compute stats for each column
    for (let i = 0; i < columns.length; i++) {
      const col = columns[i]
      const columnName = col.column_name
      const dataType = col.column_type

      const stats = await this.computeSingleColumnStats(tableName, columnName, dataType)

      // Generate human-friendly display name
      const displayName = this.generateDisplayName(columnName, dataType, stats.sampleValues)

      // Create column entity
      const columnEntity = sessionColumnRepository.create({
        session,
        columnName,
        displayName,
        columnIndex: i,
        dataType,
        ...stats
      })

      await sessionColumnRepository.save(columnEntity)
    }
  }

  /**
   * Generate human-friendly display name from column name
   */
  private generateDisplayName(columnName: string, dataType: string, sampleValues?: any[]): string {
    // Common column name mappings (Vietnamese)
    const commonMappings: Record<string, string> = {
      // IDs
      id: 'Mã',
      customer_id: 'Mã khách hàng',
      product_id: 'Mã sản phẩm',
      order_id: 'Mã đơn hàng',
      user_id: 'Mã người dùng',
      transaction_id: 'Mã giao dịch',
      invoice_id: 'Mã hóa đơn',
      employee_id: 'Mã nhân viên',
      category_id: 'Mã danh mục',
      store_id: 'Mã cửa hàng',
      branch_id: 'Mã chi nhánh',

      // Names
      name: 'Tên',
      customer_name: 'Tên khách hàng',
      product_name: 'Tên sản phẩm',
      full_name: 'Họ và tên',
      first_name: 'Tên',
      last_name: 'Họ',
      category_name: 'Tên danh mục',
      store_name: 'Tên cửa hàng',

      // Financial
      amount: 'Số tiền',
      total_amount: 'Tổng tiền',
      price: 'Giá',
      unit_price: 'Đơn giá',
      revenue: 'Doanh thu',
      profit: 'Lợi nhuận',
      cost: 'Chi phí',
      discount: 'Giảm giá',
      tax: 'Thuế',
      subtotal: 'Tạm tính',

      // Quantities
      quantity: 'Số lượng',
      qty: 'Số lượng',
      count: 'Số lượng',
      total: 'Tổng',
      stock: 'Tồn kho',

      // Dates
      date: 'Ngày',
      created_at: 'Ngày tạo',
      updated_at: 'Ngày cập nhật',
      order_date: 'Ngày đặt hàng',
      delivery_date: 'Ngày giao hàng',
      payment_date: 'Ngày thanh toán',
      birth_date: 'Ngày sinh',
      start_date: 'Ngày bắt đầu',
      end_date: 'Ngày kết thúc',

      // Contact
      email: 'Email',
      phone: 'Số điện thoại',
      address: 'Địa chỉ',
      city: 'Thành phố',
      country: 'Quốc gia',
      region: 'Khu vực',

      // Status
      status: 'Trạng thái',
      order_status: 'Trạng thái đơn hàng',
      payment_status: 'Trạng thái thanh toán',
      delivery_status: 'Trạng thái giao hàng',

      // Payment
      payment_method: 'Phương thức thanh toán',
      payment_type: 'Loại thanh toán',

      // Ratings
      rating: 'Đánh giá',
      avg_rating: 'Đánh giá trung bình',
      score: 'Điểm số',

      // Others
      description: 'Mô tả',
      note: 'Ghi chú',
      notes: 'Ghi chú',
      comment: 'Bình luận',
      type: 'Loại',
      category: 'Danh mục',
      brand: 'Thương hiệu',
      gender: 'Giới tính',
      age: 'Tuổi'
    }

    const lowerName = columnName.toLowerCase()

    // Check exact match first
    if (commonMappings[lowerName]) {
      return commonMappings[lowerName]
    }

    // Check if column name contains common patterns
    for (const [pattern, label] of Object.entries(commonMappings)) {
      if (lowerName.includes(pattern) && pattern.length > 3) {
        return label
      }
    }

    // Detect ID columns by sample values (e.g., CUS-1234, ORD-5678)
    if (sampleValues && sampleValues.length > 0) {
      const firstSample = String(sampleValues[0])

      // Check for ID patterns
      if (/^CUS[-_]?\d+$/i.test(firstSample)) return 'Mã khách hàng'
      if (/^ORD[-_]?\d+$/i.test(firstSample)) return 'Mã đơn hàng'
      if (/^PRD[-_]?\d+$/i.test(firstSample)) return 'Mã sản phẩm'
      if (/^INV[-_]?\d+$/i.test(firstSample)) return 'Mã hóa đơn'
      if (/^TXN[-_]?\d+$/i.test(firstSample)) return 'Mã giao dịch'
      if (/^EMP[-_]?\d+$/i.test(firstSample)) return 'Mã nhân viên'
      if (/^STR[-_]?\d+$/i.test(firstSample)) return 'Mã cửa hàng'
      if (/^[A-Z]{2,4}[-_]?\d+$/i.test(firstSample)) return `Mã ${columnName.replace(/_/g, ' ')}`
    }

    // Fallback: Convert snake_case/camelCase to readable format
    return this.formatColumnNameFallback(columnName)
  }

  /**
   * Fallback: Format column name to readable Vietnamese
   */
  private formatColumnNameFallback(columnName: string): string {
    // Convert snake_case to spaces
    let formatted = columnName.replace(/_/g, ' ')

    // Convert camelCase to spaces
    formatted = formatted.replace(/([a-z])([A-Z])/g, '$1 $2')

    // Capitalize first letter
    formatted = formatted.charAt(0).toUpperCase() + formatted.slice(1).toLowerCase()

    return formatted
  }

  /**
   * Compute statistics for a single column
   */
  private async computeSingleColumnStats(
    tableName: string,
    columnName: string,
    dataType: string
  ): Promise<Partial<SessionColumnEntity>> {
    const stats: Partial<SessionColumnEntity> = {}

    // Get total rows
    const totalResult = await this.duckdbExecutor.all(`SELECT COUNT(*) as total FROM ${tableName}`)
    const totalRows = Number(totalResult[0].total)

    // Null count
    const nullResult = await this.duckdbExecutor.all(`
      SELECT COUNT(*) as null_count 
      FROM ${tableName} 
      WHERE "${columnName}" IS NULL
    `)
    stats.nullCount = Number(nullResult[0].null_count)
    stats.nullPercentage = (stats.nullCount / totalRows) * 100

    // Unique count
    const uniqueResult = await this.duckdbExecutor.all(`
      SELECT COUNT(DISTINCT "${columnName}") as unique_count 
      FROM ${tableName}
    `)
    stats.uniqueCount = Number(uniqueResult[0].unique_count)

    // Type-specific stats
    if (dataType.includes('INTEGER') || dataType.includes('DOUBLE') || dataType.includes('DECIMAL')) {
      // Numeric stats
      const numericStats = await this.duckdbExecutor.all(`
        SELECT 
          MIN("${columnName}") as min_val,
          MAX("${columnName}") as max_val,
          AVG("${columnName}") as mean_val,
          MEDIAN("${columnName}") as median_val,
          STDDEV("${columnName}") as std_dev
        FROM ${tableName}
        WHERE "${columnName}" IS NOT NULL
      `)

      if (numericStats.length > 0) {
        stats.minValue = Number(numericStats[0].min_val)
        stats.maxValue = Number(numericStats[0].max_val)
        stats.meanValue = Number(numericStats[0].mean_val)
        stats.medianValue = Number(numericStats[0].median_val)
        stats.stdDev = Number(numericStats[0].std_dev)
      }
    } else if (dataType.includes('VARCHAR') || dataType.includes('TEXT')) {
      // String stats
      const stringStats = await this.duckdbExecutor.all(`
        SELECT 
          MIN(LENGTH("${columnName}")) as min_len,
          MAX(LENGTH("${columnName}")) as max_len,
          AVG(LENGTH("${columnName}")) as avg_len
        FROM ${tableName}
        WHERE "${columnName}" IS NOT NULL
      `)

      if (stringStats.length > 0) {
        stats.minLength = Number(stringStats[0].min_len)
        stats.maxLength = Number(stringStats[0].max_len)
        stats.avgLength = Number(stringStats[0].avg_len)
      }
    }

    // Sample values (5 random non-null values)
    const sampleResult = await this.duckdbExecutor.all(`
      SELECT "${columnName}" as value
      FROM ${tableName}
      WHERE "${columnName}" IS NOT NULL
      ORDER BY RANDOM()
      LIMIT 5
    `)
    // Convert all values to string to avoid BigInt serialization issues
    stats.sampleValues = sampleResult.map((r) => {
      const val = r.value
      return typeof val === 'bigint' ? val.toString() : val
    })

    return stats
  }

  /**
   * Get session with overview
   */
  async getSessionOverview(sessionId: number): Promise<SessionOverview> {
    const session = await analysisSessionRepository.findOne({
      where: { id: sessionId },
      relations: ['user', 'dataset']
    })

    if (!session) {
      throw new Error('Session not found')
    }

    const columns = await sessionColumnRepository.find({
      where: { session: { id: sessionId } },
      order: { columnIndex: 'ASC' }
    })

    // Calculate overview metrics
    const fileSize = this.formatFileSize(session.fileSizeBytes || 0)
    const completeness = this.calculateCompleteness(columns)
    const dataQualityScore = this.calculateDataQualityScore(columns)

    return {
      session,
      columns,
      overview: {
        fileSize,
        completeness,
        dataQualityScore
      }
    }
  }

  /**
   * Get session by ID
   */
  async getSession(sessionId: number): Promise<AnalysisSessionEntity | null> {
    return analysisSessionRepository.findOne({
      where: { id: sessionId },
      relations: ['user', 'dataset']
    })
  }

  /**
   * Get user's sessions
   */
  async getUserSessions(userId: number): Promise<AnalysisSessionEntity[]> {
    return analysisSessionRepository.find({
      where: { user: { id: userId } },
      relations: ['dataset'],
      order: { lastActivityAt: 'DESC' }
    })
  }

  /**
   * Get column details
   */
  async getColumnDetails(sessionId: number, columnName?: string): Promise<SessionColumnEntity[]> {
    const where: any = { session: { id: sessionId } }
    if (columnName) {
      where.columnName = columnName
    }

    return sessionColumnRepository.find({
      where,
      order: { columnIndex: 'ASC' }
    })
  }

  /**
   * Close session (soft delete)
   */
  async closeSession(sessionId: number): Promise<void> {
    const session = await analysisSessionRepository.findOne({ where: { id: sessionId } })
    if (!session) {
      throw new Error('Session not found')
    }

    await analysisSessionRepository.update(sessionId, {
      status: 'closed'
    })

    // Soft delete
    await analysisSessionRepository.softDelete(sessionId)

    // TODO: Cleanup DuckDB tables in background job
  }

  /**
   * Helper: Format file size
   */
  private formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
  }

  /**
   * Helper: Calculate data completeness (% of non-null values)
   */
  private calculateCompleteness(columns: SessionColumnEntity[]): number {
    if (columns.length === 0) return 100

    const totalCells = columns.reduce((sum, col) => sum + (col.nullCount || 0), 0)
    const totalPossibleCells = columns.length * (columns[0]?.nullCount || 0)

    if (totalPossibleCells === 0) return 100

    return Math.round(((totalPossibleCells - totalCells) / totalPossibleCells) * 100 * 100) / 100
  }

  /**
   * Helper: Calculate data quality score (0-100)
   */
  private calculateDataQualityScore(columns: SessionColumnEntity[]): number {
    if (columns.length === 0) return 100

    let score = 100

    // Deduct points for high null percentages
    const avgNullPercentage = columns.reduce((sum, col) => sum + (col.nullPercentage || 0), 0) / columns.length
    score -= avgNullPercentage * 0.5

    // Deduct points for low unique counts (potential duplicates)
    const lowUniqueColumns = columns.filter((col) => {
      const uniqueRatio = col.uniqueCount / (col.nullCount || 1)
      return uniqueRatio < 0.5
    })
    score -= (lowUniqueColumns.length / columns.length) * 10

    return Math.max(0, Math.round(score * 100) / 100)
  }

  /**
   * Get DuckDB executor (for query execution)
   */
  getDuckDBExecutor(): DuckDBExecutor {
    return this.duckdbExecutor
  }
}
