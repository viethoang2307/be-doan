import { buildResponse } from '@/exceptions/api'
import { ChallengeSubmissionService } from '@/module/challenges/services/ChallengeSubmissionService'
import { ChallengeScoringService } from '@/module/challenges/services/ChallengeScoringService'
import { ChallengeLeaderboardService } from '@/module/challenges/services/ChallengeLeaderboardService'
import { getChallengeDataRepository, getChallengeRepository, getChallengeSubmissionRepository, getChallengeDataFileRepository } from '@/repository/challengeRepo/challenge.repository'
import { ChallengeDataFileType } from '@/models/entity/challengeDataFile.entity'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'
import path from 'path'
import fs from 'fs'

export class ChallengeSubmissionController {
  private readonly submissionService = new ChallengeSubmissionService()
  private readonly scoringService = new ChallengeScoringService()
  private readonly leaderboardService = new ChallengeLeaderboardService()

  public listSubmissions = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const { sortBy } = req.query
      const sortOption = (sortBy as 'recent' | 'oldest' | 'score_high' | 'score_low') || 'recent'
      const user = (req as any).user
      const userId = user?.id ? Number(user.id) : undefined
      
      // Only filter by user if authenticated - if not authenticated, return empty array
      const submissions = await this.submissionService.listSubmissions(id, sortOption, userId)

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.CHALLENGE.SUBMISSION_FETCHED,
        data: submissions
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch submissions'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }

  public createSubmission = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id: challengeId } = req.params
      const { title, description } = req.body
      const files = req.files as Express.Multer.File[]
      const userId = (req as any).user?.id ? Number((req as any).user.id) : undefined

      if (!userId) {
        buildResponse(res, {
          statusCode: HTTP_STATUS.UNAUTHORIZED,
          message: 'Vui lòng đăng nhập để nộp bài',
          data: null
        })
        return
      }

      // Check max submissions limit per day
      const challengeRepo = getChallengeRepository()
      const challenge = await challengeRepo.findOne({ where: { id: challengeId } })
      
      if (challenge?.maxSubmissions) {
        const submissionRepo = getChallengeSubmissionRepository()
        
        // Get start of today (midnight) in UTC
        const now = new Date()
        const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0))
        const endOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999))
        
        // Count user's submissions for today only
        const allSubmissions = await submissionRepo.find({ 
          where: { challengeId },
          order: { createdAt: 'DESC' }
        })
        
        const userSubmissionsToday = allSubmissions.filter(sub => {
          const submissionUserId = sub.submissionId.match(/-sub-(\d+)-/)?.[1]
          if (!submissionUserId || submissionUserId !== String(userId)) {
            return false
          }
          // Check if submission was created today
          const submissionDate = new Date(sub.createdAt)
          return submissionDate >= startOfToday && submissionDate <= endOfToday
        })

        if (userSubmissionsToday.length >= challenge.maxSubmissions) {
          buildResponse(res, {
            statusCode: HTTP_STATUS.BAD_REQUEST,
            message: `Bạn đã đạt giới hạn số lần nộp bài trong ngày (${challenge.maxSubmissions} lần/ngày). Không thể nộp thêm hôm nay.`,
            data: null
          })
          return
        }
      }

      if (!files || files.length === 0) {
        buildResponse(res, {
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'Không có file được tải lên',
          data: null
        })
        return
      }

      // Validate all files are CSV
      const invalidFiles = files.filter(file => {
        const ext = file.originalname.toLowerCase().split('.').pop()
        return ext !== 'csv'
      })

      if (invalidFiles.length > 0) {
        buildResponse(res, {
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'Chỉ chấp nhận file CSV. Vui lòng tải lên file có phần mở rộng .csv',
          data: null
        })
        return
      }

      // Validate file sizes (max 100MB per file)
      const maxFileSize = 100 * 1024 * 1024 // 100MB
      const oversizedFiles = files.filter(file => file.size > maxFileSize)
      
      if (oversizedFiles.length > 0) {
        buildResponse(res, {
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: `File quá lớn. Kích thước tối đa là 100MB. File "${oversizedFiles[0].originalname}" có kích thước ${(oversizedFiles[0].size / 1024 / 1024).toFixed(2)}MB`,
          data: null
        })
        return
      }

      // Get expected columns from challenge data (example submission or expected output file)
      const dataRepo = getChallengeDataRepository()
      const challengeData = await dataRepo.findOne({ where: { challengeId } })
      const dataFileRepo = getChallengeDataFileRepository()
      
      let expectedColumns: string[] | null = null
      let expectedFilePath: string | null = null
      
      // Try to get expected columns from example submission file first, then expected output file
      const exampleSubmissionFile = await dataFileRepo.findOne({
        where: { 
          challengeId,
          category: ChallengeDataFileType.EXAMPLE_SUBMISSION
        }
      })
      
      const expectedOutputFile = await dataFileRepo.findOne({
        where: { 
          challengeId,
          category: ChallengeDataFileType.EXPECTED_OUTPUT
        }
      })
      
      if (exampleSubmissionFile?.filePath) {
        expectedFilePath = exampleSubmissionFile.filePath
      } else if (expectedOutputFile?.filePath) {
        expectedFilePath = expectedOutputFile.filePath
      }
      
      // Read expected columns if reference file exists
      if (expectedFilePath) {
        try {
          // Convert relative path to absolute
          let referencePath: string
          if (expectedFilePath.startsWith('/api/v1/')) {
            const relativePath = expectedFilePath.replace('/api/v1/challenges/files/download/', '')
            referencePath = path.join(process.cwd(), 'uploads/challenges', relativePath)
          } else if (expectedFilePath.includes('/')) {
            referencePath = path.join(process.cwd(), 'uploads/challenges', expectedFilePath)
          } else {
            referencePath = path.join(process.cwd(), 'uploads/challenges', challengeId, expectedFilePath)
          }
          
          if (fs.existsSync(referencePath)) {
            const referenceContent = fs.readFileSync(referencePath, 'utf-8')
            const referenceLines = referenceContent.split('\n').filter(line => line.trim().length > 0)
            if (referenceLines.length > 0) {
              const referenceHeader = referenceLines[0].trim()
              // Parse CSV header (handle both comma and semicolon delimiters)
              const delimiter = referenceHeader.includes(',') ? ',' : ';'
              expectedColumns = referenceHeader.split(delimiter).map(col => col.trim().toLowerCase())
            }
          }
        } catch (error) {
          console.warn('Could not read expected columns from reference file:', error)
          // Continue without column validation if reference file can't be read
        }
      }

      // Validate file content (CSV structure and column matching)
      for (const file of files) {
        try {
          // Read file from disk (multer diskStorage stores files on disk, not in buffer)
          const filePath = file.path
          if (!fs.existsSync(filePath)) {
            buildResponse(res, {
              statusCode: HTTP_STATUS.BAD_REQUEST,
              message: `Không thể tìm thấy file "${file.originalname}" sau khi upload`,
              data: null
            })
            return
          }
          
          // Read file content for validation
          const fileContent = fs.readFileSync(filePath, 'utf-8')
          
          // Check for suspicious patterns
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
              buildResponse(res, {
                statusCode: HTTP_STATUS.BAD_REQUEST,
                message: `File "${file.originalname}" chứa nội dung không hợp lệ và không thể xử lý`,
                data: null
              })
              return
            }
          }
          
          // Basic CSV structure validation
          const lines = fileContent.split('\n').filter(line => line.trim().length > 0)
          if (lines.length === 0) {
            buildResponse(res, {
              statusCode: HTTP_STATUS.BAD_REQUEST,
              message: `File "${file.originalname}" không phải là file CSV hợp lệ (file trống)`,
              data: null
            })
            return
          }
          
          // Check header exists and has proper format
          const headerLine = lines[0].trim()
          if (!headerLine || (!headerLine.includes(',') && !headerLine.includes(';'))) {
            buildResponse(res, {
              statusCode: HTTP_STATUS.BAD_REQUEST,
              message: `File "${file.originalname}" không phải là file CSV hợp lệ (thiếu header hoặc định dạng sai)`,
              data: null
            })
            return
          }
          
          // Parse CSV header
          const delimiter = headerLine.includes(',') ? ',' : ';'
          const submissionColumns = headerLine.split(delimiter).map(col => col.trim().toLowerCase())
          
          // Check for reasonable column count
          if (submissionColumns.length < 1 || submissionColumns.length > 1000) {
            buildResponse(res, {
              statusCode: HTTP_STATUS.BAD_REQUEST,
              message: `File "${file.originalname}" có số cột không hợp lệ (${submissionColumns.length} cột). Số cột phải từ 1 đến 1000`,
              data: null
            })
            return
          }
          
          // Validate column matching if expected columns are available
          if (expectedColumns && expectedColumns.length > 0) {
            // Check if column count matches
            if (submissionColumns.length !== expectedColumns.length) {
              buildResponse(res, {
                statusCode: HTTP_STATUS.BAD_REQUEST,
                message: `File "${file.originalname}" có số cột không khớp. File của bạn có ${submissionColumns.length} cột nhưng yêu cầu ${expectedColumns.length} cột. Các cột yêu cầu: ${expectedColumns.join(', ')}`,
                data: null
              })
              return
            }
            
            // Check if column names match (case-insensitive, order-sensitive)
            const missingColumns: string[] = []
            const extraColumns: string[] = []
            
            for (let i = 0; i < expectedColumns.length; i++) {
              if (submissionColumns[i] !== expectedColumns[i]) {
                missingColumns.push(expectedColumns[i])
                if (submissionColumns[i]) {
                  extraColumns.push(submissionColumns[i])
                }
              }
            }
            
            if (missingColumns.length > 0 || extraColumns.length > 0) {
              const errorMsg = `File "${file.originalname}" có các cột không khớp với yêu cầu. ` +
                (missingColumns.length > 0 ? `Thiếu hoặc sai vị trí cột: ${missingColumns.join(', ')}. ` : '') +
                (extraColumns.length > 0 ? `Cột không đúng: ${extraColumns.join(', ')}. ` : '') +
                `Các cột yêu cầu (theo thứ tự): ${expectedColumns.join(', ')}`
              
              buildResponse(res, {
                statusCode: HTTP_STATUS.BAD_REQUEST,
                message: errorMsg,
                data: null
              })
              return
            }
          }
        } catch (error: any) {
          buildResponse(res, {
            statusCode: HTTP_STATUS.BAD_REQUEST,
            message: `Không thể đọc file "${file.originalname}". Vui lòng kiểm tra định dạng file. ${error.message}`,
            data: null
          })
          return
        }
      }

      if (!title) {
        buildResponse(res, {
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'Tiêu đề bài nộp là bắt buộc',
          data: null
        })
        return
      }

      // Store file paths as JSON array
      const filePaths = files.map(file => 
        `/api/v1/challenges/submissions/download/${challengeId}/${file.filename}`
      )

      // Get the first file path for scoring (assuming single submission file)
      // Files are stored in uploads/challenges/{challengeId}/
      const firstFile = files[0]
      const submissionFilePath = path.join(process.cwd(), 'uploads/challenges', challengeId, firstFile.filename)

      // Create submission first
      const submission = await this.submissionService.createSubmission(
        challengeId,
        userId,
        title,
        description || null,
        JSON.stringify(filePaths)
      )

      // Score the submission asynchronously
      let score: string | null = null
      let status: 'success' | 'error' = 'success'
      
      try {
        // Score using 30% dataset (default, useFullDataset = false)
        console.log(`[SUBMISSION] Scoring submission for challenge ${challengeId} using 30% dataset`)
        const scoringResult = await this.scoringService.scoreSubmission(
          challengeId,
          submissionFilePath
          // useFullDataset defaults to false, so it will use 30% filtering
        )
        
        score = scoringResult.overall_score.toFixed(6)
        status = 'success'
        console.log(`[SUBMISSION] Submission scored: ${score} (using 30% dataset)`)
        
        // Update submission with score
        await this.submissionService.updateSubmissionScore(
          submission.id,
          score,
          status
        )
        
        // Update leaderboard
        await this.leaderboardService.updateLeaderboardFromSubmissions(challengeId)
      } catch (scoringError) {
        console.error('Scoring error:', scoringError)
        status = 'error'
        
        // Update submission with error status
        await this.submissionService.updateSubmissionScore(
          submission.id,
          null,
          status
        )
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.CREATED,
        message: 'Nộp bài thành công',
        data: {
          id: submission.submissionId,
          title: submission.title,
          status: status,
          score: score,
          description: submission.description,
          submittedAt: submission.submittedAt,
          filePaths
        }
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create submission'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }
}
