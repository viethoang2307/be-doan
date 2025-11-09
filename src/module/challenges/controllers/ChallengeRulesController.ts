import { buildResponse } from '@/exceptions/api'
import { ChallengeRulesService } from '@/module/challenges/services/ChallengeRulesService'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'

export class ChallengeRulesController {
  private readonly rulesService = new ChallengeRulesService()

  public getRules = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const rules = await this.rulesService.getRules(id)

      if (!rules) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: RESPONSE.CHALLENGE.RULES_NOT_FOUND
        })
        return
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.CHALLENGE.RULES_FETCHED,
        data: rules
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch challenge rules'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }
}
