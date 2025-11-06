import { buildResponse } from '@/exceptions/api'
import {
  Challenge,
  ChallengeDataResources,
  ChallengeOverviewContent,
  ChallengeRulesContent,
  ChallengeStatus
} from '@/models/entity/challenge.entity'
import { ChallengeService, CreateChallengeDto, type ChallengeWithCount } from '@/module/challenges/services/ChallengeService'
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
  hasJoined?: boolean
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

const toChallengeDto = (challenge: ChallengeWithCount & { hasJoined?: boolean }): ChallengeDto => ({
  id: challenge.id,
  name: challenge.name,
  description: challenge.description,
  organizer: challenge.organizer,
  phase: challenge.phase ?? null,
  bannerImage: challenge.bannerImage ?? null,
  logo: challenge.logo ?? null,
  tags: challenge.tags ?? [],
  participantsCount: challenge.participantsCount,
  startDate: challenge.startDate ?? null,
  endDate: challenge.endDate ?? null,
  status: challenge.status,
  isFeatured: challenge.isFeatured ?? false,
  hasJoined: challenge.hasJoined,
  leaderboard: (challenge.leaderboard ?? []).map(toLeaderboardDto),
  overviewContent: challenge.overviewContent ?? null,
  dataResources: challenge.dataResources ?? null,
  rulesContent: challenge.rulesContent ?? null
})

export class ChallengeController {
  private readonly challengeService = new ChallengeService()

  public listChallenges = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user?.id ? Number((req as any).user.id) : undefined
      const challenges = await this.challengeService.getAllChallengesWithParticipation(userId)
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
      const userId = (req as any).user?.id ? Number((req as any).user.id) : undefined
      const challenge = await this.challengeService.getChallengeById(id)

      if (!challenge) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: RESPONSE.CHALLENGE.NOT_FOUND
        })
        return
      }

      // Check if user has joined
      let hasJoined = false
      if (userId) {
        hasJoined = await this.challengeService.checkUserParticipation(userId, id)
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.CHALLENGE.DETAIL_FETCHED,
        data: toChallengeDto({ ...challenge, hasJoined })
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

  public createChallenge = async (req: Request, res: Response): Promise<void> => {
    try {
      const body = req.body as Partial<CreateChallengeDto>
      
      // Extract user ID from request (for now, from body; later from auth middleware)
      const userId = (req as any).user?.id ?? body.createdBy

      // Validate required fields
      if (!body.id || !body.name || !body.description || !body.organizer) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'Missing required fields: id, name, description, organizer'
        })
        return
      }

      // Use provided ID or generate from name
      const slug = body.id || body.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')

      // Determine status based on dates
      let status = body.status || ChallengeStatus.UPCOMING
      if (body.startDate && body.endDate) {
        const startDate = new Date(body.startDate)
        const endDate = new Date(body.endDate)
        const now = new Date()
        if (now >= startDate && now <= endDate) {
          status = ChallengeStatus.ONGOING
        } else if (now > endDate) {
          status = ChallengeStatus.ENDED
        }
      }

      const createDto: CreateChallengeDto = {
        id: slug,
        name: body.name,
        description: body.description,
        organizer: body.organizer,
        phase: body.phase,
        bannerImage: body.bannerImage,
        logo: body.logo,
        tags: body.tags || [],
        startDate: body.startDate,
        endDate: body.endDate,
        status,
        isFeatured: body.isFeatured || false,
        createdBy: userId,
        overviewContent: body.overviewContent,
        dataResources: body.dataResources,
        rulesContent: body.rulesContent
      }

      const challenge = await this.challengeService.createChallenge(createDto)

      buildResponse(res, {
        statusCode: HTTP_STATUS.CREATED,
        message: RESPONSE.CHALLENGE.CREATED,
        data: toChallengeDto({ ...challenge, participantsCount: 0 })
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create challenge'
      
      // Handle duplicate key error
      if (message.includes('duplicate key') || message.includes('already exists')) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.CONFLICT,
          message: 'Challenge with this ID already exists'
        })
        return
      }

      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }
}
