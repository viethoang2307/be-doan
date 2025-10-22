import { ChallengeTeamMember } from '@/models/entity/challengeTeam.entity'
import { getChallengeTeamRepository } from '@/repository/repository'
import { QueryFailedError } from 'typeorm'

export interface ChallengeTeamProfile {
  id: string
  challengeId: string
  slug: string
  teamName: string
  lookingForTeammates: boolean
  maxSize: number
  members: ChallengeTeamMember[]
  invitationMessage?: string | null
}

const FALLBACK_TEAMS: ChallengeTeamProfile[] = [
  {
    id: 'team-private-ml-sprint-1',
    challengeId: 'private-ml-sprint',
    slug: 'nguyet-dinh-thi-thu',
    teamName: 'Nguyệt Đinh Thị Thu',
    lookingForTeammates: false,
    maxSize: 10,
    members: [
      {
        id: 'thi-thu',
        name: 'Nguyệt Đinh Thị Thu',
        email: 'thi.thu@dataviz.pro',
        role: 'leader',
        avatarUrl: 'https://i.pravatar.cc/120?img=11'
      },
      {
        id: 'minh-tran',
        name: 'Minh Trần',
        email: 'minh.tran@dataviz.pro',
        role: 'member',
        avatarUrl: 'https://i.pravatar.cc/120?img=32',
        status: 'pending'
      }
    ],
    invitationMessage: 'Đội của chúng tôi sẵn sàng hợp tác nếu bạn quan tâm tới AI cho sản xuất.'
  }
] as ChallengeTeamProfile[]

const toProfile = (entry: {
  id: number
  challengeId: string
  teamSlug: string
  teamName: string
  lookingForTeammates: boolean
  maxSize: number
  members: ChallengeTeamMember[]
  invitationMessage?: string | null
}): ChallengeTeamProfile => ({
  id: String(entry.id),
  challengeId: entry.challengeId,
  slug: entry.teamSlug,
  teamName: entry.teamName,
  lookingForTeammates: entry.lookingForTeammates,
  maxSize: entry.maxSize,
  members: entry.members ?? [],
  invitationMessage: entry.invitationMessage ?? null
})

export class ChallengeTeamService {
  public async getTeamProfile(challengeId: string): Promise<ChallengeTeamProfile | null> {
    const repository = getChallengeTeamRepository()
    try {
      const team = await repository.findOne({
        where: { challengeId },
        order: { createdAt: 'ASC' }
      })

      if (team) {
        return toProfile(team)
      }

      return this.getFallback(challengeId)
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const driverError = error.driverError as { code?: string }
        if (driverError?.code === '42P01' || driverError?.code === '42703') {
          return this.getFallback(challengeId)
        }
      }

      throw error
    }
  }

  private getFallback(challengeId: string): ChallengeTeamProfile | null {
    return FALLBACK_TEAMS.find((entry) => entry.challengeId === challengeId) ?? null
  }
}
