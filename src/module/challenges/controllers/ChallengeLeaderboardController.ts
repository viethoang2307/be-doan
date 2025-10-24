import { buildResponse } from '@/exceptions/api'
import { ChallengeLeaderboardTeamService } from '@/module/challenges/services/ChallengeLeaderboardTeamService'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'

interface ChallengeLeaderboardTeamMemberDto {
  name: string
  avatarUrl?: string
}

interface ChallengeLeaderboardTeamDto {
  rank: number
  team: string
  teamAvatarUrl?: string | null
  members: ChallengeLeaderboardTeamMemberDto[]
  score: string
  entries: number
  lastSubmission?: string | null
  joined?: string | null
}

const toLeaderboardTeamDto = (team: {
  rank: number
  teamName: string
  teamAvatarUrl?: string | null
  members: ChallengeLeaderboardTeamMemberDto[]
  score: string
  entries: number
  lastSubmission?: string | null
  joined?: string | null
}): ChallengeLeaderboardTeamDto => ({
  rank: team.rank,
  team: team.teamName,
  teamAvatarUrl: team.teamAvatarUrl ?? null,
  members: team.members ?? [],
  score: team.score,
  entries: team.entries ?? 0,
  lastSubmission: team.lastSubmission ?? null,
  joined: team.joined ?? null
})

export class ChallengeLeaderboardController {
  private readonly leaderboardService = new ChallengeLeaderboardTeamService()

  public getLeaderboard = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const searchParam = typeof req.query.search === 'string' ? req.query.search.trim() : ''
      const search = searchParam.length ? searchParam : undefined
      const entries = await this.leaderboardService.getLeaderboardForChallenge(id, search)

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.CHALLENGE.LEADERBOARD_FETCHED ?? RESPONSE.CHALLENGE.DETAIL_FETCHED,
        data: entries.map(toLeaderboardTeamDto)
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
