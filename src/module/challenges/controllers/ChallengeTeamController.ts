import { buildResponse } from '@/exceptions/api'
import { ChallengeTeamService } from '@/module/challenges/services/ChallengeTeamService'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'

export class ChallengeTeamController {
  private readonly teamService = new ChallengeTeamService()

  public getTeam = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const team = await this.teamService.getTeamProfile(id)

      if (!team) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: RESPONSE.CHALLENGE.TEAM_NOT_FOUND
        })
        return
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.CHALLENGE.TEAM_FETCHED,
        data: team
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch team information'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }
}
