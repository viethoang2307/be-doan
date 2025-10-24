import { ChallengeLeaderboardTeam } from '@/models/entity/challengeLeaderboardTeam.entity'
import { getChallengeLeaderboardTeamRepository } from '@/repository/repository'
import { QueryFailedError } from 'typeorm'

const FALLBACK_LEADERBOARD: ChallengeLeaderboardTeam[] = [
  {
    id: 0,
    challengeId: 'private-ml-sprint',
    teamName: 'Linear Wizards',
    teamAvatarUrl: 'https://i.pravatar.cc/180?img=20',
    members: [
      { name: 'Ahmed Awad', avatarUrl: 'https://i.pravatar.cc/120?img=20' },
      { name: 'Nina Tran', avatarUrl: 'https://i.pravatar.cc/120?img=40' }
    ],
    rank: 1,
    score: '0.00044',
    entries: 2,
    lastSubmission: 'Nộp lần cuối: 2 tháng trước',
    joined: 'Tham gia: 3 năm trước',
    createdAt: new Date('2025-04-01T00:00:00Z'),
    updatedAt: new Date('2025-04-01T00:00:00Z')
  },
  {
    id: 0,
    challengeId: 'private-ml-sprint',
    teamName: 'Rye The Guy',
    teamAvatarUrl: 'https://i.pravatar.cc/180?img=52',
    members: [{ name: 'Rye Nguyen', avatarUrl: 'https://i.pravatar.cc/120?img=52' }],
    rank: 2,
    score: '0.00046',
    entries: 3,
    lastSubmission: 'Nộp lần cuối: 2 tháng trước',
    joined: 'Tham gia: 3 năm trước',
    createdAt: new Date('2025-04-01T00:00:00Z'),
    updatedAt: new Date('2025-04-01T00:00:00Z')
  },
  {
    id: 0,
    challengeId: 'private-ml-sprint',
    teamName: 'Ilya Mahrooghi',
    teamAvatarUrl: 'https://i.pravatar.cc/180?img=60',
    members: [{ name: 'Ilya Mahrooghi', avatarUrl: 'https://i.pravatar.cc/120?img=60' }],
    rank: 3,
    score: '0.00048',
    entries: 10,
    lastSubmission: 'Nộp lần cuối: 2 tháng trước',
    joined: 'Tham gia: 2 năm trước',
    createdAt: new Date('2025-04-01T00:00:00Z'),
    updatedAt: new Date('2025-04-01T00:00:00Z')
  },
  {
    id: 0,
    challengeId: 'private-ml-sprint',
    teamName: 'SiataraKoutani',
    teamAvatarUrl: 'https://i.pravatar.cc/180?img=23',
    members: [{ name: 'Siatara Koutani', avatarUrl: 'https://i.pravatar.cc/120?img=23' }],
    rank: 4,
    score: '0.00051',
    entries: 10,
    lastSubmission: 'Nộp lần cuối: 2 tháng trước',
    joined: 'Tham gia: 2 năm trước',
    createdAt: new Date('2025-04-01T00:00:00Z'),
    updatedAt: new Date('2025-04-01T00:00:00Z')
  },
  {
    id: 0,
    challengeId: 'private-ml-sprint',
    teamName: 'Gradient Boosters',
    teamAvatarUrl: 'https://i.pravatar.cc/180?img=68',
    members: [
      { name: 'Linh Phan', avatarUrl: 'https://i.pravatar.cc/120?img=68' },
      { name: 'Minh Tu', avatarUrl: 'https://i.pravatar.cc/120?img=57' }
    ],
    rank: 5,
    score: '0.00055',
    entries: 6,
    lastSubmission: 'Nộp lần cuối: 1 tháng trước',
    joined: 'Tham gia: 2 năm trước',
    createdAt: new Date('2025-04-01T00:00:00Z'),
    updatedAt: new Date('2025-04-01T00:00:00Z')
  },
  {
    id: 0,
    challengeId: 'private-ml-sprint',
    teamName: 'Random Foresters',
    teamAvatarUrl: 'https://i.pravatar.cc/180?img=35',
    members: [{ name: 'George Sim', avatarUrl: 'https://i.pravatar.cc/120?img=35' }],
    rank: 6,
    score: '0.00057',
    entries: 4,
    lastSubmission: 'Nộp lần cuối: 1 tháng trước',
    joined: 'Tham gia: 1 năm trước',
    createdAt: new Date('2025-04-01T00:00:00Z'),
    updatedAt: new Date('2025-04-01T00:00:00Z')
  },
  {
    id: 0,
    challengeId: 'private-ml-sprint',
    teamName: 'Bayesians United',
    teamAvatarUrl: 'https://i.pravatar.cc/180?img=77',
    members: [
      { name: 'Trang Pham', avatarUrl: 'https://i.pravatar.cc/120?img=77' },
      { name: 'Felix Howard', avatarUrl: 'https://i.pravatar.cc/120?img=28' },
      { name: 'Ngọc Lê', avatarUrl: 'https://i.pravatar.cc/120?img=18' }
    ],
    rank: 7,
    score: '0.00061',
    entries: 9,
    lastSubmission: 'Nộp lần cuối: 25 ngày trước',
    joined: 'Tham gia: 1 năm trước',
    createdAt: new Date('2025-04-01T00:00:00Z'),
    updatedAt: new Date('2025-04-01T00:00:00Z')
  },
  {
    id: 0,
    challengeId: 'private-ml-sprint',
    teamName: 'Stacked Ensemble',
    teamAvatarUrl: 'https://i.pravatar.cc/180?img=14',
    members: [{ name: 'Phúc Hoàng', avatarUrl: 'https://i.pravatar.cc/120?img=14' }],
    rank: 8,
    score: '0.00064',
    entries: 7,
    lastSubmission: 'Nộp lần cuối: 3 tuần trước',
    joined: 'Tham gia: 8 tháng trước',
    createdAt: new Date('2025-04-01T00:00:00Z'),
    updatedAt: new Date('2025-04-01T00:00:00Z')
  }
] as ChallengeLeaderboardTeam[]

export class ChallengeLeaderboardTeamService {
  public async getLeaderboardForChallenge(
    challengeId: string,
    search?: string
  ): Promise<ChallengeLeaderboardTeam[]> {
    const repository = getChallengeLeaderboardTeamRepository()
    const normalizedSearch = search?.trim().toLowerCase() ?? ''

    try {
      const entries = await repository.find({
        where: { challengeId },
        order: { rank: 'ASC' }
      })

      const filteredEntries = normalizedSearch
        ? entries.filter((entry) => this.matchesSearch(entry, normalizedSearch))
        : entries

      if (filteredEntries.length) {
        return filteredEntries
      }

      return this.getFallback(challengeId, normalizedSearch)
    } catch (error) {
      if (error instanceof QueryFailedError && (error.driverError as { code?: string })?.code === '42P01') {
        return this.getFallback(challengeId, normalizedSearch)
      }
      throw error
    }
  }

  private matchesSearch(entry: ChallengeLeaderboardTeam, search: string): boolean {
    if (!search) {
      return true
    }

    if (entry.teamName.toLowerCase().includes(search)) {
      return true
    }

    return (entry.members ?? []).some((member) => member.name?.toLowerCase().includes(search))
  }

  private getFallback(challengeId: string, search: string): ChallengeLeaderboardTeam[] {
    const candidates = FALLBACK_LEADERBOARD.filter((entry) => entry.challengeId === challengeId)
    if (!search) {
      return candidates
    }

    return candidates.filter((entry) => this.matchesSearch(entry, search))
  }
}
