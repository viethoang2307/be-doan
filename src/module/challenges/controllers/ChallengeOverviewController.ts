import { buildResponse } from '@/exceptions/api'
import { ChallengeOverviewService } from '@/module/challenges/services/ChallengeOverviewService'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'

export class ChallengeOverviewController {
  private readonly overviewService = new ChallengeOverviewService()

  public getOverview = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const overview = await this.overviewService.getChallengeOverview(id)

      if (!overview) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: RESPONSE.CHALLENGE.OVERVIEW_NOT_FOUND
        })
        return
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.CHALLENGE.OVERVIEW_FETCHED,
        data: overview
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch challenge overview'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }
}
