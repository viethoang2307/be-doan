import { buildResponse } from '@/exceptions/api'
import { ChallengeDiscussionService } from '@/module/challenges/services/ChallengeDiscussionService'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'

export class ChallengeDiscussionController {
  private readonly discussionService = new ChallengeDiscussionService()

  public getDiscussionTopics = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const result = await this.discussionService.getDiscussionTopics(id)

      if (!result) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: RESPONSE.CHALLENGE.DISCUSSION_NOT_FOUND
        })
        return
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.CHALLENGE.DISCUSSION_FETCHED,
        data: result
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch challenge discussions'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }

  public getDiscussionTopic = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id, discussionId } = req.params
      const topic = await this.discussionService.getDiscussionTopicById(id, discussionId)

      if (!topic) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: RESPONSE.CHALLENGE.DISCUSSION_NOT_FOUND
        })
        return
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.CHALLENGE.DISCUSSION_FETCHED,
        data: topic
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch discussion topic'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }
}
