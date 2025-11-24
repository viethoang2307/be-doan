import { buildResponse } from '@/exceptions/api'
import { ChallengeLeaderboardService } from '@/module/challenges/services/ChallengeLeaderboardService'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'

interface ChallengeLeaderboardEntryDto {
  rank: number
  displayName: string
  avatarUrl?: string | null
  score?: string | null
  entries?: number | null
  lastSubmission?: string | null
  joined?: string | null
}

const toLeaderboardEntryDto = (entry: {
  rank: number
  user?: { displayName?: string | null; avatar?: string | null } | null
  score?: string | null
  entries?: number | null
  lastSubmission?: string | null
  joined?: string | null
}): ChallengeLeaderboardEntryDto => ({
  rank: entry.rank,
  displayName: entry.user?.displayName ?? 'Unknown',
  avatarUrl: entry.user?.avatar ?? null,
  score: entry.score ?? null,
  entries: entry.entries ?? null,
  lastSubmission: entry.lastSubmission ?? null,
  joined: entry.joined ?? null
})

export class ChallengeLeaderboardController {
  private readonly leaderboardService = new ChallengeLeaderboardService()

  public getLeaderboard = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const searchParam = typeof req.query.search === 'string' ? req.query.search.trim() : ''
      const search = searchParam.length ? searchParam : undefined
      const entries = await this.leaderboardService.getLeaderboardForChallenge(id, search)

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.CHALLENGE.LEADERBOARD_FETCHED ?? RESPONSE.CHALLENGE.DETAIL_FETCHED,
        data: entries.map(toLeaderboardEntryDto)
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch leaderboard'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }
}
