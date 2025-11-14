import { buildResponse } from '@/exceptions/api'
import { ChallengeSubmissionService } from '@/module/challenges/services/ChallengeSubmissionService'
import { ChallengeScoringService } from '@/module/challenges/services/ChallengeScoringService'
import { ChallengeLeaderboardService } from '@/module/challenges/services/ChallengeLeaderboardService'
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
      const submissions = await this.submissionService.listSubmissions(id, sortOption)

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

      // Validate file content (basic CSV structure check)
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
          const headerLine = lines[0]
          if (!headerLine || (!headerLine.includes(',') && !headerLine.includes(';'))) {
            buildResponse(res, {
              statusCode: HTTP_STATUS.BAD_REQUEST,
              message: `File "${file.originalname}" không phải là file CSV hợp lệ (thiếu header hoặc định dạng sai)`,
              data: null
            })
            return
          }
          
          // Check for reasonable column count
          const headerColumns = headerLine.split(',').length
          if (headerColumns < 1 || headerColumns > 1000) {
            buildResponse(res, {
              statusCode: HTTP_STATUS.BAD_REQUEST,
              message: `File "${file.originalname}" có số cột không hợp lệ (${headerColumns} cột). Số cột phải từ 1 đến 1000`,
              data: null
            })
            return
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

      // Get user ID from request (should be set by auth middleware)
      const userId = (req as any).user?.id ?? 1 // Default to 1 for testing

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
        const scoringResult = await this.scoringService.scoreSubmission(
          challengeId,
          submissionFilePath
        )
        
        score = scoringResult.overall_score.toFixed(6)
        status = 'success'
        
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
