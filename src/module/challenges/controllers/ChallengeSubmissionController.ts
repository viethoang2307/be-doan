import { buildResponse } from '@/exceptions/api'
import { ChallengeSubmissionService } from '@/module/challenges/services/ChallengeSubmissionService'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'

export class ChallengeSubmissionController {
  private readonly submissionService = new ChallengeSubmissionService()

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
      const file = req.file

      if (!file) {
        buildResponse(res, {
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'Không có file được tải lên',
          data: null
        })
        return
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

      // Store the file path for later use
      const filePath = `/api/v1/challenges/submissions/download/${challengeId}/${file.filename}`

      const submission = await this.submissionService.createSubmission(
        challengeId,
        userId,
        title,
        description || null,
        filePath
      )

      buildResponse(res, {
        statusCode: HTTP_STATUS.CREATED,
        message: 'Nộp bài thành công',
        data: {
          id: submission.submissionId,
          title: submission.title,
          status: submission.status,
          score: submission.score,
          description: submission.description,
          submittedAt: submission.submittedAt,
          filePath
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
