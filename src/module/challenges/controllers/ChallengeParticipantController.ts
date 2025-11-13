import { buildResponse } from '@/exceptions/api'
import { ChallengeParticipantService } from '@/module/challenges/services/ChallengeParticipantService'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'

export class ChallengeParticipantController {
  private readonly participantService = new ChallengeParticipantService()

  /**
   * Join a challenge
   * POST /api/v1/challenges/:id/join
   */
  public joinChallenge = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id: challengeId } = req.params
      const userId = (req as any).user?.id

      if (!userId) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.UNAUTHORIZED,
          message: 'User not authenticated'
        })
        return
      }

      const participant = await this.participantService.joinChallenge({
        userId: Number(userId),
        challengeId
      })

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: 'Successfully joined challenge',
        data: {
          id: participant.id,
          challengeId: participant.challengeId,
          status: participant.status,
          joinedAt: participant.joinedAt
        }
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to join challenge'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }

  /**
   * Leave a challenge
   * POST /api/v1/challenges/:id/leave
   */
  public leaveChallenge = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id: challengeId } = req.params
      const userId = (req as any).user?.id

      if (!userId) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.UNAUTHORIZED,
          message: 'User not authenticated'
        })
        return
      }

      const success = await this.participantService.leaveChallenge(Number(userId), challengeId)

      if (!success) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: 'Participation not found or already withdrawn'
        })
        return
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: 'Successfully left challenge',
        data: { success: true }
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to leave challenge'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }

  /**
   * Check if user has joined a challenge
   * GET /api/v1/challenges/:id/participation
   */
  public getParticipationStatus = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id: challengeId } = req.params
      const userId = (req as any).user?.id

      if (!userId) {
        buildResponse(res, {
          statusCode: HTTP_STATUS.OK,
          data: { hasJoined: false }
        })
        return
      }

      const hasJoined = await this.participantService.hasJoined(Number(userId), challengeId)
      const participant = hasJoined ? await this.participantService.getParticipant(Number(userId), challengeId) : null

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        data: {
          hasJoined,
          participant
        }
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to get participation status'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }

  /**
   * Get all participants for a challenge
   * GET /api/v1/challenges/:id/participants
   */
  public getChallengeParticipants = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id: challengeId } = req.params

      const participants = await this.participantService.getChallengeParticipants(challengeId)

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: 'Participants fetched successfully',
        data: participants
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch participants'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }

  /**
   * Get all challenges a user has joined
   * GET /api/v1/users/me/challenges
   */
  public getUserChallenges = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user?.id

      if (!userId) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.UNAUTHORIZED,
          message: 'User not authenticated'
        })
        return
      }

      const challengeIds = await this.participantService.getUserChallenges(Number(userId))

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: 'User challenges fetched successfully',
        data: { challengeIds }
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch user challenges'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }
}

