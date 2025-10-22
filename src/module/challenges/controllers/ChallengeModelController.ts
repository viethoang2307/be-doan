import { buildResponse } from '@/exceptions/api'
import { ChallengeModelService } from '@/module/challenges/services/ChallengeModelService'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'

export class ChallengeModelController {
  private readonly modelService = new ChallengeModelService()

  public getModels = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const meta = await this.modelService.getChallengeModelMeta(id)

      if (!meta) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: RESPONSE.CHALLENGE.MODEL_NOT_FOUND
        })
        return
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.CHALLENGE.MODEL_FETCHED,
        data: meta
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch challenge models'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }
}
