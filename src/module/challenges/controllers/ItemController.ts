import { buildResponse } from '@/exceptions/api'
import { ChallengeService } from '@/module/challenges/services/ChallengeService'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'

interface ItemDto {
  id: number
  title: string
  startDate?: string | null
  endDate?: string | null
  createdBy?: string | null
  createdById?: number | null
  logo?: string | null
  participantsCount: number
  createdAt: string
  updatedAt: string
}

export class ItemController {
  private readonly challengeService = new ChallengeService()

  public listItems = async (req: Request, res: Response): Promise<void> => {
    try {
      // Get pagination parameters from query
      const page = parseInt(req.query.page as string) || 1
      const limit = parseInt(req.query.limit as string) || 12

      const { challenges, total } = await this.challengeService.getAllChallengesWithParticipation(undefined, page, limit)
      
      const items: ItemDto[] = challenges.map((challenge) => ({
        id: parseInt(challenge.id.replace(/\D/g, '')) || Math.floor(Math.random() * 1000000),
        title: challenge.name,
        startDate: challenge.startDate ?? null,
        endDate: challenge.endDate ?? null,
        createdBy: challenge.organizer ?? null,
        createdById: challenge.createdBy ?? null,
        logo: challenge.logo ?? null,
        participantsCount: challenge.participantsCount,
        createdAt: challenge.createdAt?.toString() ?? new Date().toISOString(),
        updatedAt: challenge.updatedAt?.toString() ?? new Date().toISOString()
      }))

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: 'Items fetched successfully',
        data: {
          items,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
          }
        }
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch items'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }

  public getItemById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      
      // Extract numeric ID from 'item-123' format
      const numericId = id.replace('item-', '')
      
      // Try to find challenge by the numeric part of the ID (without pagination to search all)
      const { challenges } = await this.challengeService.getAllChallengesWithParticipation(undefined)
      const challenge = challenges.find((c) => {
        const challengeNumericPart = c.id.replace(/\D/g, '')
        return challengeNumericPart === numericId || c.id === numericId || c.id === id
      })

      if (!challenge) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: 'Item not found'
        })
        return
      }

      const item: ItemDto = {
        id: parseInt(challenge.id.replace(/\D/g, '')) || Math.floor(Math.random() * 1000000),
        title: challenge.name,
        startDate: challenge.startDate ?? null,
        endDate: challenge.endDate ?? null,
        createdBy: challenge.organizer ?? null,
        createdById: challenge.createdBy ?? null,
        logo: challenge.logo ?? null,
        participantsCount: challenge.participantsCount,
        createdAt: challenge.createdAt?.toString() ?? new Date().toISOString(),
        updatedAt: challenge.updatedAt?.toString() ?? new Date().toISOString()
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: 'Item fetched successfully',
        data: item
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch item'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }
}

