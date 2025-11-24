import { exec } from 'child_process'
import { promisify } from 'util'
import path from 'path'
import fs from 'fs'
import { Challenge } from '@/models/entity/challenge.entity'
import { getChallengeRepository, getChallengeDataRepository, getChallengeEvaluationCriterionRepository, getChallengeOverviewRepository, getChallengeDataFileRepository } from '@/repository/challengeRepo/challenge.repository'
import { ChallengeDataFileType } from '@/models/entity/challengeDataFile.entity'

const execAsync = promisify(exec)

export interface ScoringResult {
  task: string
  metric: string
  params: Record<string, any>
  overall_score: number
  per_class?: Record<string, number>
  notes?: string[]
}

export interface MetricScore {
  metric: string
  weight: number // 0-1 (percentage / 100)
  score: number
  result: ScoringResult
}

export interface MultiMetricScoringResult {
  overall_score: number
  metric_scores: MetricScore[]
  task: string
  notes?: string[]
}

export interface ScoringConfig {
  problemType: string
  metric: string
  metricParams?: Record<string, any>
  idColumn?: string
  targetColumn?: string
  labelColumns?: string[]
}

export class ChallengeScoringService {
  /**
   * Get scoring configuration from challenge
   */
  private async getScoringConfig(challengeId: string): Promise<ScoringConfig | null> {
    const challengeRepo = getChallengeRepository()
    const overviewRepo = getChallengeOverviewRepository()
    const criterionRepo = getChallengeEvaluationCriterionRepository()
    
    const challenge = await challengeRepo.findOne({ where: { id: challengeId } })
    
    if (!challenge) {
      return null
    }
    
    // Load overview and evaluation criteria from separate tables
    const overview = await overviewRepo.findOne({ where: { challengeId } })
    let evaluationCriteria: Array<{ title: string; weight?: string; description: string }> = []
    
    if (overview) {
      const criteria = await criterionRepo.find({
        where: { challengeId },
        order: { displayOrder: 'ASC' }
      })
      evaluationCriteria = criteria.map(c => ({
        title: c.title,
        description: c.description,
        weight: c.weight ?? undefined
      }))
    }
    let metric = 'accuracy' // default
    let metricParams: Record<string, any> = {}
    
    if (evaluationCriteria.length > 0) {
      // Try to extract metric from first criterion
      const firstCriterion = evaluationCriteria[0]
      const desc = firstCriterion.description?.toLowerCase() || ''
      
      // Common metric patterns
      if (desc.includes('f1') || desc.includes('f-score')) {
        metric = 'f1'
        if (desc.includes('macro')) metricParams.average = 'macro'
        else if (desc.includes('micro')) metricParams.average = 'micro'
        else if (desc.includes('weighted')) metricParams.average = 'weighted'
        else metricParams.average = 'macro'
      } else if (desc.includes('accuracy')) {
        metric = 'accuracy'
      } else if (desc.includes('precision')) {
        metric = 'precision'
        metricParams.average = 'macro'
      } else if (desc.includes('recall')) {
        metric = 'recall'
        metricParams.average = 'macro'
      } else if (desc.includes('auc') || desc.includes('roc')) {
        metric = 'auc'
      } else if (desc.includes('rmse') || desc.includes('root mean')) {
        metric = 'rmse'
      } else if (desc.includes('mae') || desc.includes('mean absolute')) {
        metric = 'mae'
      } else if (desc.includes('mse') || desc.includes('mean squared')) {
        metric = 'mse'
      } else if (desc.includes('map') && desc.includes('iou')) {
        metric = 'map'
        metricParams.iou_thrs = 0.5
      } else if (desc.includes('coco')) {
        metric = 'coco'
      } else if (desc.includes('dice')) {
        metric = 'dice'
      } else if (desc.includes('iou')) {
        metric = 'iou'
      }
    }
    
    // Determine task type from problem type
    const problemType = challenge.problemType || ''
    let task = 'classify'
    
    if (problemType.includes('regression')) {
      task = 'regress'
    } else if (problemType.includes('detection') || problemType.includes('object_detection')) {
      task = 'detect'
    } else if (problemType.includes('segmentation')) {
      task = 'segment'
    } else {
      task = 'classify'
    }
    
    // Get data repository and data file repository to find expected output file
    const dataRepo = getChallengeDataRepository()
    const dataFileRepo = getChallengeDataFileRepository()
    const challengeData = await dataRepo.findOne({ where: { challengeId } })
    
    // Find expected output file from challenge_data_file table
    const expectedOutputFile = await dataFileRepo.findOne({
      where: { 
        challengeId,
        category: ChallengeDataFileType.EXPECTED_OUTPUT
      }
    })
    
    // Try to detect ID and target columns from expected output file
    let idColumn = 'id' // default
    let targetColumn: string | undefined = undefined
    
    // If we have expected output file, try to read it to detect columns
    if (expectedOutputFile?.filePath) {
      try {
        const expectedOutputPath = expectedOutputFile.filePath
        let gtPath: string
        
        if (expectedOutputPath.startsWith('/api/v1/')) {
          const relativePath = expectedOutputPath.replace('/api/v1/challenges/files/download/', '')
          gtPath = path.join(process.cwd(), 'uploads/challenges', relativePath)
        } else if (expectedOutputPath.includes('/')) {
          gtPath = path.join(process.cwd(), 'uploads/challenges', expectedOutputPath)
        } else {
          gtPath = path.join(process.cwd(), 'uploads/challenges', challengeId, expectedOutputPath)
        }
        
        if (fs.existsSync(gtPath)) {
          // Read first line to detect columns (simple approach)
          const firstLine = fs.readFileSync(gtPath, 'utf-8').split('\n')[0]
          const columns = firstLine.split(',').map(c => c.trim().replace(/"/g, ''))
          
          // Find ID column (common names)
          const idCandidates = ['id', 'Id', 'ID', 'passengerId', 'PassengerId', 'image_id', 'ImageId']
          for (const candidate of idCandidates) {
            if (columns.includes(candidate)) {
              idColumn = candidate
              break
            }
          }
          
          // Find target column (usually the last column or one that's not the ID)
          const nonIdColumns = columns.filter(c => c.toLowerCase() !== idColumn.toLowerCase())
          if (nonIdColumns.length > 0) {
            // Common target column names
            const targetCandidates = ['target', 'Target', 'survived', 'Survived', 'label', 'Label', 'SalePrice', 'salePrice']
            for (const candidate of targetCandidates) {
              if (columns.includes(candidate)) {
                targetColumn = candidate
                break
              }
            }
            // If no match, use the last non-ID column
            if (!targetColumn && nonIdColumns.length > 0) {
              targetColumn = nonIdColumns[nonIdColumns.length - 1]
            }
          }
        }
      } catch (error) {
        // If detection fails, use defaults
        console.warn('Could not auto-detect columns from expected output file:', error)
      }
    }
    
    return {
      problemType: task,
      metric,
      metricParams,
      idColumn,
      targetColumn
    }
  }
  
  /**
   * Validate CSV file before processing
   */
  private validateCsvFile(filePath: string): void {
    // Check if file exists
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`)
    }
    
    // Check file size (max 100MB)
    const stats = fs.statSync(filePath)
    const maxSize = 100 * 1024 * 1024 // 100MB
    if (stats.size > maxSize) {
      throw new Error(`File too large: ${(stats.size / 1024 / 1024).toFixed(2)}MB. Maximum size is 100MB`)
    }
    
    if (stats.size === 0) {
      throw new Error('File is empty')
    }
    
    // Read file content for validation (read up to first 10MB for structure validation)
    const maxBytesToRead = 10 * 1024 * 1024 // 10MB
    const buffer = Buffer.allocUnsafe(Math.min(stats.size, maxBytesToRead))
    const fd = fs.openSync(filePath, 'r')
    const bytesRead = fs.readSync(fd, buffer, 0, Math.min(stats.size, maxBytesToRead), 0)
    fs.closeSync(fd)
    
    const fileContent = buffer.slice(0, bytesRead).toString('utf-8')
    
    // Check for suspicious patterns (basic security check)
    const suspiciousPatterns = [
      /<script/i,
      /javascript:/i,
      /onerror=/i,
      /onload=/i,
      /eval\(/i,
      /exec\(/i,
      /system\(/i,
      /\.exe/i,
      /\.bat/i,
      /\.cmd/i,
      /\.ps1/i,
      /\.sh/i
    ]
    
    for (const pattern of suspiciousPatterns) {
      if (pattern.test(fileContent)) {
        throw new Error('File contains suspicious content and cannot be processed')
      }
    }
    
    // Validate CSV structure
    const lines = fileContent.split('\n').filter(line => line.trim().length > 0)
    if (lines.length === 0) {
      throw new Error('CSV file is empty or invalid')
    }
    
    // Check header row exists
    const headerLine = lines[0]
    if (!headerLine || headerLine.trim().length === 0) {
      throw new Error('CSV file missing header row')
    }
    
    // Validate header format (should contain commas)
    if (!headerLine.includes(',') && !headerLine.includes(';')) {
      throw new Error('Invalid CSV format: header row must contain comma or semicolon separators')
    }
    
    // Check for reasonable number of columns (between 1 and 1000)
    const headerColumns = headerLine.split(',').length
    if (headerColumns < 1 || headerColumns > 1000) {
      throw new Error(`Invalid CSV format: header has ${headerColumns} columns (expected 1-1000)`)
    }
    
    // Check that we have at least some data rows (optional, but good to validate)
    if (lines.length < 2) {
      throw new Error('CSV file must contain at least one data row')
    }
    
    // Validate that data rows have consistent column count (check first 10 rows)
    const expectedColumns = headerColumns
    for (let i = 1; i < Math.min(11, lines.length); i++) {
      const rowColumns = lines[i].split(',').length
      // Allow some variance for quoted fields, but flag major mismatches
      if (Math.abs(rowColumns - expectedColumns) > 5) {
        throw new Error(`CSV format error: row ${i + 1} has ${rowColumns} columns but header has ${expectedColumns}`)
      }
    }
  }
  
  /**
   * Parse metric name from criterion title
   */
  private parseMetricFromTitle(title: string): { metric: string; params: Record<string, any> } {
    const titleLower = title.toLowerCase().trim()
    const params: Record<string, any> = {}
    let metric = 'accuracy' // default
    
    // Classification metrics
    if (titleLower.includes('balanced accuracy') || titleLower.includes('balanced_accuracy')) {
      metric = 'balanced_accuracy'
    } else if (titleLower.includes("cohen's kappa") || titleLower.includes('cohens_kappa') || titleLower.includes('cohen kappa')) {
      metric = 'cohens_kappa'
    } else if (titleLower.includes('matthews correlation') || titleLower.includes('mcc')) {
      metric = 'mcc'
    } else if (titleLower.includes('f2') || titleLower.includes('f2_score') || titleLower.includes('f2 score')) {
      metric = 'f2_score'
      params.average = 'macro'
    } else if (titleLower.includes('f1') || titleLower.includes('f1_score') || titleLower.includes('f1 score')) {
      metric = 'f1_score'
      params.average = 'macro'
    } else if (titleLower.includes('precision')) {
      metric = 'precision'
      params.average = 'macro'
    } else if (titleLower.includes('recall')) {
      metric = 'recall'
      params.average = 'macro'
    } else if (titleLower.includes('accuracy')) {
      metric = 'accuracy'
    } else if (titleLower.includes('auc') || titleLower.includes('roc')) {
      metric = 'roc_auc'
    } else if (titleLower.includes('log loss') || titleLower.includes('logloss') || titleLower.includes('log_loss')) {
      metric = 'log_loss'
    }
    // Regression metrics
    else if (titleLower.includes('r²') || titleLower.includes('r_squared') || titleLower.includes('r-squared') || titleLower.includes('r squared')) {
      metric = 'r_squared'
    } else if (titleLower.includes('rmspe') || (titleLower.includes('root mean square percentage'))) {
      metric = 'rmspe'
    } else if (titleLower.includes('mase') || titleLower.includes('mean absolute scaled')) {
      metric = 'mase'
      params.seasonal_period = 1
    } else if (titleLower.includes('quantile loss') || titleLower.includes('quantile_loss') || titleLower.includes('pinball')) {
      metric = 'quantile_loss'
      params.quantile = 0.5
    } else if (titleLower.includes('rmse') || titleLower.includes('root mean squared error')) {
      metric = 'rmse'
    } else if (titleLower.includes('rmsle') || titleLower.includes('root mean squared log')) {
      metric = 'rmsle'
    } else if (titleLower.includes('mae') || titleLower.includes('mean absolute error')) {
      metric = 'mae'
    } else if (titleLower.includes('mse') || titleLower.includes('mean squared error')) {
      metric = 'mse'
    } else if (titleLower.includes('smape') || titleLower.includes('symmetric mape')) {
      metric = 'smape'
    } else if (titleLower.includes('mape') || titleLower.includes('mean absolute percentage')) {
      metric = 'mape'
    }
    // Detection metrics
    else if (titleLower.includes('coco map') || titleLower.includes('coco_map') || (titleLower.includes('coco') && titleLower.includes('map'))) {
      metric = 'coco_map'
    } else if (titleLower.includes('map@0.5') || titleLower.includes('map_at_0_5') || (titleLower.includes('map') && titleLower.includes('0.5'))) {
      metric = 'map_at_0_5'
      params.iou_thrs = 0.5
    } else if (titleLower.includes('map@iou') || titleLower.includes('map_at_iou') || (titleLower.includes('map') && titleLower.includes('iou'))) {
      metric = 'map_at_iou'
      params.iou_thrs = 0.5
    } else if (titleLower.includes('map') && titleLower.includes('detection')) {
      metric = 'map'
      params.iou_thrs = 0.5
    }
    // Segmentation metrics
    else if (titleLower.includes('pixel accuracy') || titleLower.includes('pixel_accuracy')) {
      metric = 'pixel_accuracy'
    } else if (titleLower.includes('mean dice') || titleLower.includes('mean_dice')) {
      metric = 'mean_dice'
    } else if (titleLower.includes('mean iou') || titleLower.includes('mean_iou') || titleLower.includes('miou')) {
      metric = 'mean_iou'
    } else if (titleLower.includes('dice coefficient') || titleLower.includes('dice_coefficient') || titleLower.includes('dice')) {
      metric = 'dice_coefficient'
    } else if (titleLower.includes('iou') || titleLower.includes('jaccard')) {
      metric = 'iou'
    }
    // Multilabel metrics
    else if (titleLower.includes('exact match') || titleLower.includes('exact_match_accuracy')) {
      metric = 'exact_match_accuracy'
    } else if (titleLower.includes('hamming loss') || titleLower.includes('hamming_loss')) {
      metric = 'hamming_loss'
    } else if (titleLower.includes('mean auc') || titleLower.includes('mean_auc')) {
      metric = 'mean_auc'
    } else if (titleLower.includes('mean average precision') || titleLower.includes('mean_average_precision') || titleLower.includes('map') && titleLower.includes('multilabel')) {
      metric = 'mean_average_precision'
    }
    // Ranking metrics
    else if (titleLower.includes('map@k') || titleLower.includes('map_at_k')) {
      metric = 'map_at_k'
      params.k = 10
    } else if (titleLower.includes('ndcg@k') || titleLower.includes('ndcg_at_k')) {
      metric = 'ndcg_at_k'
      params.k = 10
    } else if (titleLower.includes('ndcg')) {
      metric = 'ndcg'
      params.k = 10
    } else if (titleLower.includes('precision@k') || titleLower.includes('precision_at_k')) {
      metric = 'precision_at_k'
      params.k = 10
    } else if (titleLower.includes('recall@k') || titleLower.includes('recall_at_k')) {
      metric = 'recall_at_k'
      params.k = 10
    } else if (titleLower.includes('mrr') || titleLower.includes('mean reciprocal rank')) {
      metric = 'mrr'
    }
    // NLP metrics
    else if (titleLower.includes('bleu-4') || titleLower.includes('bleu_4')) {
      metric = 'bleu_4'
    } else if (titleLower.includes('bleu')) {
      metric = 'bleu'
    } else if (titleLower.includes('rouge-l-sum') || titleLower.includes('rouge_l_sum')) {
      metric = 'rouge_l_sum'
    } else if (titleLower.includes('rouge-l') || titleLower.includes('rouge_l')) {
      metric = 'rouge_l'
    } else if (titleLower.includes('rouge-2') || titleLower.includes('rouge_2')) {
      metric = 'rouge_2'
    } else if (titleLower.includes('rouge-1') || titleLower.includes('rouge_1')) {
      metric = 'rouge_1'
    }
    
    return { metric, params }
  }
  
  /**
   * Parse weight percentage from string (e.g., "10%" -> 0.1)
   */
  private parseWeight(weightStr: string | null | undefined): number {
    if (!weightStr) return 0
    const match = weightStr.match(/(\d+(?:\.\d+)?)/)
    if (match) {
      return parseFloat(match[1]) / 100
    }
    return 0
  }
  
  /**
   * Score a single metric
   */
  private async scoreSingleMetric(
    challengeId: string,
    submissionFilePath: string,
    gtPath: string,
    metric: string,
    metricParams: Record<string, any>,
    task: string,
    idColumn?: string,
    targetColumn?: string
  ): Promise<ScoringResult> {
    // Build Python command
    const scoringScriptPath = path.join(process.cwd(), 'scoring')
    
    // Prefer virtual environment Python if it exists
    const venvPython = process.platform === 'win32' 
      ? path.join(scoringScriptPath, 'venv', 'Scripts', 'python.exe')
      : path.join(scoringScriptPath, 'venv', 'bin', 'python3')
    
    let pythonCmd: string
    if (process.env.PYTHON_CMD) {
      pythonCmd = process.env.PYTHON_CMD
    } else if (fs.existsSync(venvPython)) {
      pythonCmd = venvPython
    } else {
      pythonCmd = process.platform === 'win32' ? 'python' : 'python3'
    }
    
    let cmd = `${pythonCmd} -m kglscore.cli ${task}`
    cmd += ` --metric ${metric}`
    cmd += ` --pred "${submissionFilePath}"`
    cmd += ` --gt "${gtPath}"`
    
    if (idColumn && idColumn !== 'id') {
      cmd += ` --id-col ${idColumn}`
    }
    
    if (targetColumn) {
      cmd += ` --target ${targetColumn}`
    }
    
    if (metricParams?.average) {
      cmd += ` --average ${metricParams.average}`
    }
    
    if (metricParams?.iou_thrs) {
      cmd += ` --iou-thrs ${metricParams.iou_thrs}`
    }
    
    if (metricParams?.k) {
      cmd += ` --k ${metricParams.k}`
    }
    
    if (metricParams?.quantile) {
      cmd += ` --quantile ${metricParams.quantile}`
    }
    
    if (metricParams?.seasonal_period) {
      cmd += ` --seasonal-period ${metricParams.seasonal_period}`
    }
    
    // Execute scoring
    const env = {
      ...process.env,
      PYTHONPATH: scoringScriptPath
    }
    
    const { stdout, stderr } = await execAsync(cmd, {
      cwd: scoringScriptPath,
      env
    })
    
    if (stderr && !stderr.includes('Score:')) {
      console.error(`Scoring stderr for ${metric}:`, stderr)
    }
    
    // Parse output
    const output = stdout.trim()
    
    try {
      const result = JSON.parse(output)
      return result as ScoringResult
    } catch {
      // If not JSON, try to extract score from various formats
      // Format 1: "Score: X.XXXXXX" or "Score: -X.XXXXXX"
      let scoreMatch = output.match(/Score:\s*([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)/)
      if (scoreMatch && scoreMatch[1]) {
        const score = parseFloat(scoreMatch[1])
        if (!isNaN(score)) {
          return {
            task,
            metric,
            params: metricParams || {},
            overall_score: score
          }
        }
      }
      
      // Format 2: Just a number (standalone)
      const numberMatch = output.match(/^([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)$/)
      if (numberMatch && numberMatch[1]) {
        const score = parseFloat(numberMatch[1])
        if (!isNaN(score)) {
          return {
            task,
            metric,
            params: metricParams || {},
            overall_score: score
          }
        }
      }
      
      // Format 3: "overall_score: X" or similar JSON-like format
      scoreMatch = output.match(/overall_score["\s:]*([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)/i)
      if (scoreMatch && scoreMatch[1]) {
        const score = parseFloat(scoreMatch[1])
        if (!isNaN(score)) {
          return {
            task,
            metric,
            params: metricParams || {},
            overall_score: score
          }
        }
      }
      
      // Format 4: Try to find any number in the output (last resort)
      const anyNumberMatch = output.match(/([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)/)
      if (anyNumberMatch && anyNumberMatch[1]) {
        const score = parseFloat(anyNumberMatch[1])
        if (!isNaN(score)) {
          console.warn(`Using fallback number parsing for ${metric}: ${score}`)
          return {
            task,
            metric,
            params: metricParams || {},
            overall_score: score
          }
        }
      }
      
      throw new Error(`Could not parse scoring output for ${metric}: ${output}`)
    }
  }
  
  /**
   * Score a submission file against ground truth with multiple metrics
   * @param useFullDataset If true, use full expected output file (ignore scoringRowIndices). Default false.
   */
  public async scoreSubmission(
    challengeId: string,
    submissionFilePath: string,
    useFullDataset: boolean = false
  ): Promise<MultiMetricScoringResult | ScoringResult> {
    // Validate submission file before processing
    this.validateCsvFile(submissionFilePath)
    
    // Get challenge and evaluation criteria
    const challengeRepo = getChallengeRepository()
    const challenge = await challengeRepo.findOne({ where: { id: challengeId } })
    
    if (!challenge) {
      throw new Error(`Challenge ${challengeId} not found`)
    }
    
    // Get evaluation criteria from database
    const criterionRepo = getChallengeEvaluationCriterionRepository()
    const criteria = await criterionRepo.find({
      where: { challengeId },
      order: { displayOrder: 'ASC' }
    })
    
    // Get expected output file path
    const dataRepo = getChallengeDataRepository()
    const dataFileRepo = getChallengeDataFileRepository()
    const challengeData = await dataRepo.findOne({ where: { challengeId } })
    
    // Find expected output file from challenge_data_file table
    const expectedOutputFile = await dataFileRepo.findOne({
      where: { 
        challengeId,
        category: ChallengeDataFileType.EXPECTED_OUTPUT
      }
    })
    
    if (!expectedOutputFile?.filePath) {
      throw new Error(`No expected output file found for challenge ${challengeId}`)
    }
    
    // Convert relative path to absolute
    const expectedOutputPath = expectedOutputFile.filePath
    let gtPath: string
    
    if (expectedOutputPath.startsWith('/api/v1/')) {
      const relativePath = expectedOutputPath.replace('/api/v1/challenges/files/download/', '')
      gtPath = path.join(process.cwd(), 'uploads/challenges', relativePath)
    } else if (expectedOutputPath.includes('/')) {
      gtPath = path.join(process.cwd(), 'uploads/challenges', expectedOutputPath)
    } else {
      gtPath = path.join(process.cwd(), 'uploads/challenges', challengeId, expectedOutputPath)
    }
    
    if (!fs.existsSync(gtPath)) {
      throw new Error(`Expected output file not found: ${gtPath}`)
    }
    
    // Validate ground truth file
    this.validateCsvFile(gtPath)
    
    // Filter files to only selected rows (30% for scoring) if row indices are set
    // Skip filtering if useFullDataset is true (for final scoring)
    let filteredGtPath = gtPath
    let filteredSubmissionPath = submissionFilePath
    const scoringRowIndices = challengeData?.scoringRowIndices
    
    if (!useFullDataset && scoringRowIndices && scoringRowIndices.length > 0) {
      console.log(`[SCORING] Using 30% filtered dataset (${scoringRowIndices.length} rows) for challenge ${challengeId}`)
      // Extract IDs from selected rows in ground truth file
      const selectedIds = await this.extractIdsFromRows(gtPath, scoringRowIndices)
      
      // Create filtered versions of both files
      filteredGtPath = await this.createFilteredCsvFile(gtPath, scoringRowIndices, 'gt', selectedIds)
      filteredSubmissionPath = await this.createFilteredCsvFile(submissionFilePath, scoringRowIndices, 'pred', selectedIds)
    } else {
      if (useFullDataset) {
        console.log(`[SCORING] Using 100% full dataset for final scoring of challenge ${challengeId}`)
      } else {
        console.log(`[SCORING] No scoringRowIndices found, using full dataset for challenge ${challengeId}`)
      }
    }
    
    // Detect columns
    const config = await this.getScoringConfig(challengeId)
    if (!config) {
      throw new Error(`Could not get scoring config for challenge ${challengeId}`)
    }
    
    // Determine task type from metric or problem type
    const problemType = challenge.problemType || ''
    let task = 'classify'
    
    // Check if metric indicates a specific task type
    const firstMetric = criteria.length > 0 ? this.parseMetricFromTitle(criteria[0].title).metric : ''
    
    if (firstMetric && ['exact_match_accuracy', 'hamming_loss', 'mean_auc', 'mean_average_precision'].includes(firstMetric)) {
      task = 'multilabel'
    } else if (firstMetric && ['map_at_k', 'ndcg', 'ndcg_at_k', 'precision_at_k', 'recall_at_k', 'mrr'].includes(firstMetric)) {
      task = 'rank'
    } else if (firstMetric && ['bleu', 'bleu_4', 'rouge_1', 'rouge_2', 'rouge_l', 'rouge_l_sum'].includes(firstMetric)) {
      task = 'nlp'
    } else if (problemType.includes('regression') || problemType.includes('time_series')) {
      task = 'regress'
    } else if (problemType.includes('detection') || problemType.includes('object_detection')) {
      task = 'detect'
    } else if (problemType.includes('segmentation')) {
      task = 'segment'
    } else if (problemType.includes('multilabel')) {
      task = 'multilabel'
    } else if (problemType.includes('ranking')) {
      task = 'rank'
    } else if (problemType.includes('nlp')) {
      task = 'nlp'
    } else {
      task = 'classify'
    }
    
    try {
      // If no evaluation criteria, use single metric scoring (backward compatibility)
      if (criteria.length === 0) {
        const result = await this.scoreSingleMetric(
          challengeId,
          filteredSubmissionPath,
          filteredGtPath,
          config.metric,
          config.metricParams || {},
          task,
          config.idColumn,
          config.targetColumn
        )
        return result
      }
      
      // Score each metric
      const metricScores: MetricScore[] = []
      const errors: string[] = []
      
      for (const criterion of criteria) {
        try {
          const { metric, params } = this.parseMetricFromTitle(criterion.title)
          const weight = this.parseWeight(criterion.weight)
          
          if (weight <= 0) {
            console.warn(`Skipping metric ${metric} with zero or invalid weight: ${criterion.weight}`)
            continue
          }
          
          const result = await this.scoreSingleMetric(
            challengeId,
            filteredSubmissionPath,
            filteredGtPath,
            metric,
            params,
            task,
            config.idColumn,
            config.targetColumn
          )
          
          // Validate and clamp score to reasonable range
          let score = result.overall_score
          
          // Check for invalid values
          if (!isFinite(score) || isNaN(score)) {
            throw new Error(`Metric ${metric} returned invalid score: ${score}`)
          }
          
          // Clamp scores to reasonable ranges based on metric type
          const metricMaxBounds: Record<string, number> = {
            mse: 1e8,        // 100 million
            rmse: 1e4,       // 10,000
            mae: 1e6,        // 1 million
            rmsle: 10.0,     // RMSLE typically < 1
            mape: 10000.0,   // 10,000%
            smape: 200.0,    // 200%
            r_squared: 100.0, // R² can be negative but shouldn't exceed 100
            rmspe: 10000.0,  // 10,000%
            mase: 1000.0,    // MASE > 1000 is extremely poor
            quantile_loss: 1e6, // Similar to MAE
            // Classification metrics should be 0-1 (except log_loss)
            accuracy: 1.0,
            precision: 1.0,
            recall: 1.0,
            f1: 1.0,
            f1_score: 1.0,
            f2: 1.0,
            f2_score: 1.0,
            auc: 1.0,
            roc_auc: 1.0,
            balanced_accuracy: 1.0,
            cohens_kappa: 1.0,
            mcc: 1.0,
            logloss: 100.0,  // Log loss can be larger
            log_loss: 100.0,
          }
          
          const maxReasonableScore = metricMaxBounds[metric] || 1e6 // Default: 1 million
          const minReasonableScore = metric === 'r_squared' ? -100.0 : 0.0
          
          if (score > maxReasonableScore) {
            console.warn(`Metric ${metric} returned extremely large score: ${score}. Clamping to ${maxReasonableScore}`)
            score = maxReasonableScore
          } else if (score < minReasonableScore) {
            console.warn(`Metric ${metric} returned extremely negative score: ${score}. Clamping to ${minReasonableScore}`)
            score = minReasonableScore
          }
          
          metricScores.push({
            metric,
            weight,
            score: score,
            result
          })
        } catch (error: any) {
          const errorMsg = `Failed to score metric "${criterion.title}": ${error.message}`
          console.error(errorMsg)
          errors.push(errorMsg)
        }
      }
      
      if (metricScores.length === 0) {
        throw new Error(`No metrics were successfully scored. Errors: ${errors.join('; ')}`)
      }
      
      // Calculate weighted average
      let totalWeight = 0
      let weightedSum = 0
      
      for (const metricScore of metricScores) {
        totalWeight += metricScore.weight
        weightedSum += metricScore.score * metricScore.weight
      }
      
      // Normalize weights if they don't sum to 1
      const overallScore = totalWeight > 0 ? weightedSum / totalWeight : weightedSum / metricScores.length
      
      return {
        overall_score: overallScore,
        metric_scores: metricScores,
        task,
        notes: errors.length > 0 ? errors : undefined
      }
    } finally {
      // Clean up temporary filtered files if they were created
      if (scoringRowIndices && scoringRowIndices.length > 0) {
        try {
          if (filteredGtPath !== gtPath && fs.existsSync(filteredGtPath)) {
            fs.unlinkSync(filteredGtPath)
          }
          if (filteredSubmissionPath !== submissionFilePath && fs.existsSync(filteredSubmissionPath)) {
            fs.unlinkSync(filteredSubmissionPath)
          }
        } catch (cleanupError) {
          console.error('Error cleaning up temporary files:', cleanupError)
          // Don't throw - cleanup errors shouldn't fail the scoring
        }
      }
    }
  }

  /**
   * Extract IDs from specific rows in a CSV file
   */
  private async extractIdsFromRows(csvFilePath: string, rowIndices: number[]): Promise<Set<string>> {
    try {
      const fileContent = fs.readFileSync(csvFilePath, 'utf-8')
      const lines = fileContent.split('\n').filter(line => line.trim().length > 0)
      
      if (lines.length < 2) {
        return new Set()
      }
      
      // Get header and find ID column index
      const header = lines[0]
      const headerColumns = header.split(',').map(col => col.trim())
      const idColumnIndex = headerColumns.findIndex(col => 
        col.toLowerCase() === 'id' || 
        col.toLowerCase() === 'passengerid' || 
        col.toLowerCase() === 'imageid' ||
        col.toLowerCase() === 'image_id'
      )
      
      if (idColumnIndex < 0) {
        // If no ID column found, return empty set (will fallback to row index matching)
        return new Set()
      }
      
      const selectedIds = new Set<string>()
      for (const index of rowIndices) {
        if (index + 1 < lines.length) {
          const line = lines[index + 1]
          const columns = line.split(',')
          if (idColumnIndex < columns.length) {
            const id = columns[idColumnIndex].trim()
            selectedIds.add(id)
          }
        }
      }
      
      return selectedIds
    } catch (error) {
      console.error('Error extracting IDs from rows:', error)
      return new Set()
    }
  }

  /**
   * Create a filtered CSV file containing only rows with matching IDs
   * For ground truth: filter by row indices
   * For predictions: filter by matching IDs from selected rows
   */
  private async createFilteredCsvFile(
    originalFilePath: string,
    rowIndices: number[],
    prefix: string,
    selectedIds?: Set<string>
  ): Promise<string> {
    try {
      // Read original file
      const fileContent = fs.readFileSync(originalFilePath, 'utf-8')
      const lines = fileContent.split('\n').filter(line => line.trim().length > 0)
      
      if (lines.length < 2) {
        throw new Error('CSV file must have at least a header and one data row')
      }
      
      // Get header and find ID column index
      const header = lines[0]
      const headerColumns = header.split(',').map(col => col.trim())
      const idColumnIndex = headerColumns.findIndex(col => 
        col.toLowerCase() === 'id' || 
        col.toLowerCase() === 'passengerid' || 
        col.toLowerCase() === 'imageid' ||
        col.toLowerCase() === 'image_id'
      )
      
      const filteredRows = [header]
      
      if (prefix === 'gt') {
        // For ground truth: filter by row indices
        for (const index of rowIndices) {
          // index + 1 because lines[0] is header
          if (index + 1 < lines.length) {
            filteredRows.push(lines[index + 1])
          }
        }
      } else {
        // For predictions: filter by matching IDs
        if (selectedIds && selectedIds.size > 0) {
          for (let i = 1; i < lines.length; i++) {
            const line = lines[i]
            const columns = line.split(',')
            if (idColumnIndex >= 0 && idColumnIndex < columns.length) {
              const rowId = columns[idColumnIndex].trim()
              if (selectedIds.has(rowId)) {
                filteredRows.push(line)
              }
            }
          }
        } else {
          // Fallback: filter by row indices if IDs not available
          for (const index of rowIndices) {
            if (index + 1 < lines.length) {
              filteredRows.push(lines[index + 1])
            }
          }
        }
      }
      
      // Create temporary filtered file
      const tempDir = path.join(process.cwd(), 'uploads', 'temp')
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true })
      }
      
      const tempFileName = `${prefix}-${Date.now()}-${Math.random().toString(36).substring(7)}.csv`
      const tempFilePath = path.join(tempDir, tempFileName)
      
      fs.writeFileSync(tempFilePath, filteredRows.join('\n'), 'utf-8')
      
      return tempFilePath
    } catch (error) {
      console.error('Error creating filtered CSV file:', error)
      throw error
    }
  }
}

