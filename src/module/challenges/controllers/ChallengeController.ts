import { buildResponse } from '@/exceptions/api'
import {
  Challenge,
  ChallengeDataResources,
  ChallengeOverviewContent,
  ChallengeRulesContent,
  ChallengeStatus
} from '@/models/entity/challenge.entity'
import { ChallengeService } from '@/module/challenges/services/ChallengeService'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'

interface ChallengeLeaderboardDto {
  name: string
  avatarUrl?: string | null
  rank: number
}

interface ChallengeDto {
  id: string
  name: string
  description: string
  organizer: string
  phase?: string | null
  bannerImage?: string | null
  logo?: string | null
  tags: string[]
  participantsCount: number
  startDate?: string | null
  endDate?: string | null
  status: ChallengeStatus
  isFeatured: boolean
  leaderboard: ChallengeLeaderboardDto[]
  overviewContent?: ChallengeOverviewContent | null
  dataResources?: ChallengeDataResources | null
  rulesContent?: ChallengeRulesContent | null
}

const toLeaderboardDto = (entry: Challenge['leaderboard'][number]): ChallengeLeaderboardDto => ({
  name: entry.displayName,
  avatarUrl: entry.avatarUrl ?? null,
  rank: entry.rank
})

const toChallengeDto = (challenge: Challenge): ChallengeDto => ({
  id: challenge.id,
  name: challenge.name,
  description: challenge.description,
  organizer: challenge.organizer,
  phase: challenge.phase ?? null,
  bannerImage: challenge.bannerImage ?? null,
  logo: challenge.logo ?? null,
  tags: challenge.tags ?? [],
  participantsCount: challenge.participantsCount ?? 0,
  startDate: challenge.startDate ?? null,
  endDate: challenge.endDate ?? null,
  status: challenge.status,
  isFeatured: challenge.isFeatured ?? false,
  leaderboard: (challenge.leaderboard ?? []).map(toLeaderboardDto),
  overviewContent: challenge.overviewContent ?? null,
  dataResources: challenge.dataResources ?? null,
  rulesContent: challenge.rulesContent ?? null
})

export class ChallengeController {
  private readonly challengeService = new ChallengeService()

  public listChallenges = async (_req: Request, res: Response): Promise<void> => {
    try {
      const challenges = await this.challengeService.getAllChallenges()
      const data = challenges.map(toChallengeDto)

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.CHALLENGE.LIST_FETCHED,
        data
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch challenges'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }

  public getChallengeById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const challenge = await this.challengeService.getChallengeById(id)

      if (!challenge) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: RESPONSE.CHALLENGE.NOT_FOUND
        })
        return
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.CHALLENGE.DETAIL_FETCHED,
        data: toChallengeDto(challenge)
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch challenge'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }
}
