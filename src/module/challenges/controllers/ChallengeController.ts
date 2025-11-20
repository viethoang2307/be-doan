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
import { getChallengeRepository, getChallengeParticipantRepository } from '@/repository/challengeRepo/challenge.repository'

interface ChallengeLeaderboardDto {
  name: string
  avatarUrl?: string | null
  rank: number
}

interface ChallengeDto {
  id: string
  name: string
  description: string
  problemType?: string | null
  bannerImage?: string | null
  logo?: string | null
  tags: string[]
  participantsCount: number
  startDate?: string | null
  endDate?: string | null
  maxSubmissions?: number | null
  status: ChallengeStatus
  isFeatured: boolean
  hasJoined?: boolean
  createdBy?: number | null
  createdAt?: string | null
  updatedAt?: string | null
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
  problemType: challenge.problemType ?? null,
  bannerImage: challenge.bannerImage ?? null,
  logo: challenge.logo ?? null,
  tags: challenge.tags ?? [],
  participantsCount: challenge.participantsCount,
  startDate: challenge.startDate ?? null,
  endDate: challenge.endDate ?? null,
  maxSubmissions: challenge.maxSubmissions ?? null,
  status: challenge.status,
  isFeatured: challenge.isFeatured ?? false,
  hasJoined: challenge.hasJoined,
  createdBy: challenge.createdBy ?? null,
  createdAt: challenge.createdAt ? challenge.createdAt.toISOString() : null,
  updatedAt: challenge.updatedAt ? challenge.updatedAt.toISOString() : null,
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
      
      // Get pagination parameters from query
      const page = parseInt(req.query.page as string) || 1
      const limit = parseInt(req.query.limit as string) || 12
      
      // Get filter parameter from query (all, created, joined)
      const filter = (req.query.filter as 'all' | 'created' | 'joined') || 'all'
      
      const { challenges, total } = await this.challengeService.getAllChallengesWithParticipation(userId, page, limit, filter)
      const data = challenges.map(toChallengeDto)

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.CHALLENGE.LIST_FETCHED,
        data: {
          items: data,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
          }
        }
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
      let { id } = req.params
      const userId = (req as any).user?.id ? Number((req as any).user.id) : undefined
      
      // Handle item- prefix: try to find challenge by stripping the prefix
      let challenge = await this.challengeService.getChallengeById(id)
      
      if (!challenge && id.startsWith('item-')) {
        // Try finding by the numeric part or by matching challenges
        const numericId = id.replace('item-', '')
        const { challenges } = await this.challengeService.getAllChallengesWithParticipation(userId)
        challenge = challenges.find((c) => {
          const challengeNumericPart = c.id.replace(/\D/g, '')
          return challengeNumericPart === numericId || c.id === numericId
        }) ?? null
      }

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
        hasJoined = await this.challengeService.checkUserParticipation(userId, challenge.id)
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
      
      // Extract user ID from request - prioritize req.user.id from auth middleware
      const userIdFromAuth = (req as any).user?.id
      const userIdFromBody = body.createdBy
      const userId = userIdFromAuth !== undefined && userIdFromAuth !== null
        ? Number(userIdFromAuth)
        : (userIdFromBody !== undefined && userIdFromBody !== null ? Number(userIdFromBody) : undefined)

      // Validate required fields
      if (!body.id || !body.name || !body.description) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'Missing required fields: id, name, description'
        })
        return
      }

      // Validate user ID is present
      if (!userId || isNaN(userId)) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.UNAUTHORIZED,
          message: 'User ID is required to create a challenge. Please ensure you are authenticated.'
        })
        return
      }

      // Validate date range: end date must be later than start date
      if (body.startDate && body.endDate) {
        const startDate = new Date(body.startDate)
        const endDate = new Date(body.endDate)
        
        // Check if dates are valid
        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
          buildResponse(res, {
            success: false,
            statusCode: HTTP_STATUS.BAD_REQUEST,
            message: 'Invalid date format for startDate or endDate'
          })
          return
        }
        
        // Check if end date is after start date
        if (endDate <= startDate) {
          buildResponse(res, {
            success: false,
            statusCode: HTTP_STATUS.BAD_REQUEST,
            message: 'End date must be later than start date'
          })
          return
        }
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
              problemType: body.problemType,
              bannerImage: body.bannerImage,
              logo: body.logo,
              tags: body.tags || [],
              startDate: body.startDate,
              endDate: body.endDate,
              maxSubmissions: body.maxSubmissions ?? null,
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

  public updateChallenge = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const body = req.body as Partial<CreateChallengeDto>
      
      // Extract user ID from request
      const userIdFromAuth = (req as any).user?.id
      const userId = userIdFromAuth !== undefined && userIdFromAuth !== null
        ? Number(userIdFromAuth)
        : undefined

      // Check if user is authenticated
      if (!userId || isNaN(userId)) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.UNAUTHORIZED,
          message: 'User ID is required to update a challenge. Please ensure you are authenticated.'
        })
        return
      }

      // Check if challenge exists and user is the creator
      const challengeRepository = getChallengeRepository()
      const existingChallenge = await challengeRepository.findOne({ where: { id } })
      
      if (!existingChallenge) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: 'Challenge not found'
        })
        return
      }

      // Verify user is the creator
      if (existingChallenge.createdBy !== userId) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.FORBIDDEN,
          message: 'You do not have permission to update this challenge'
        })
        return
      }

      // Validate date range: end date must be later than start date
      if (body.startDate && body.endDate) {
        const startDate = new Date(body.startDate)
        const endDate = new Date(body.endDate)
        
        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
          buildResponse(res, {
            success: false,
            statusCode: HTTP_STATUS.BAD_REQUEST,
            message: 'Invalid date format for startDate or endDate'
          })
          return
        }
        
        if (endDate <= startDate) {
          buildResponse(res, {
            success: false,
            statusCode: HTTP_STATUS.BAD_REQUEST,
            message: 'End date must be later than start date'
          })
          return
        }
      }

      // Determine status based on dates
      let status = body.status || existingChallenge.status
      if (body.startDate && body.endDate) {
        const startDate = new Date(body.startDate)
        const endDate = new Date(body.endDate)
        const now = new Date()
        if (now >= startDate && now <= endDate) {
          status = ChallengeStatus.ONGOING
        } else if (now > endDate) {
          status = ChallengeStatus.ENDED
        } else {
          status = ChallengeStatus.UPCOMING
        }
      }

      const updateDto: CreateChallengeDto = {
        id: id, // Keep the same ID
        name: body.name ?? existingChallenge.name,
        description: body.description ?? existingChallenge.description,
        problemType: body.problemType ?? existingChallenge.problemType,
        bannerImage: body.bannerImage ?? existingChallenge.bannerImage,
        logo: body.logo ?? existingChallenge.logo,
        tags: body.tags ?? existingChallenge.tags ?? [],
        startDate: body.startDate ?? existingChallenge.startDate,
        endDate: body.endDate ?? existingChallenge.endDate,
        maxSubmissions: body.maxSubmissions !== undefined ? body.maxSubmissions : existingChallenge.maxSubmissions ?? null,
        status,
        isFeatured: body.isFeatured ?? existingChallenge.isFeatured ?? false,
        createdBy: existingChallenge.createdBy, // Keep original creator
        overviewContent: body.overviewContent ?? (existingChallenge.overviewContent ?? undefined),
        dataResources: body.dataResources ?? (existingChallenge.dataResources ?? undefined),
        rulesContent: body.rulesContent ?? (existingChallenge.rulesContent ?? undefined)
      }

      const challenge = await this.challengeService.updateChallenge(id, updateDto)

      // Get participants count
      const participantRepository = getChallengeParticipantRepository()
      const participantsCount = await participantRepository.count({ where: { challengeId: id } })

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: 'Challenge updated successfully',
        data: toChallengeDto({ ...challenge, participantsCount })
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update challenge'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }

  public deleteChallenge = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const userId = (req as any).user?.id ? Number((req as any).user.id) : undefined

      // Get the challenge first to check ownership
      const challenge = await this.challengeService.getChallengeById(id)
      
      if (!challenge) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: RESPONSE.CHALLENGE.NOT_FOUND
        })
        return
      }

      // Check if user is the creator
      if (!userId || challenge.createdBy !== userId) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.FORBIDDEN,
          message: 'You do not have permission to delete this challenge'
        })
        return
      }

      // Delete the challenge
      await this.challengeService.deleteChallenge(id)

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: 'Challenge deleted successfully',
        data: null
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete challenge'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }
}
