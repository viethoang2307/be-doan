import { buildResponse } from '@/exceptions/api'
import { ChallengeCodeService } from '@/module/challenges/services/ChallengeCodeService'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'

export class ChallengeCodeController {
  private readonly codeService = new ChallengeCodeService()

  public getCodeMeta = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const meta = await this.codeService.getChallengeCodeMeta(id)

      if (!meta) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: RESPONSE.CHALLENGE.CODE_NOT_FOUND
        })
        return
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.CHALLENGE.CODE_FETCHED,
        data: meta
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch challenge code meta'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }
}
