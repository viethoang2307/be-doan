import { buildResponse } from '@/exceptions/api'
import { ChallengeDataService } from '@/module/challenges/services/ChallengeDataService'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'

export class ChallengeDataController {
  private readonly dataService = new ChallengeDataService()

  public getData = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const data = await this.dataService.getChallengeData(id)

      if (!data) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: RESPONSE.CHALLENGE.DATA_NOT_FOUND
        })
        return
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.CHALLENGE.DATA_FETCHED,
        data
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch challenge data'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }
}
