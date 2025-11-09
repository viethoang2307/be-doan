import { ChallengeLeaderboardEntry } from '@/models/entity/challengeLeaderboard.entity'
import { getChallengeLeaderboardRepository } from '@/repository/challengeRepo/challenge.repository'
import { QueryFailedError } from 'typeorm'

const FALLBACK_LEADERBOARD: ChallengeLeaderboardEntry[] = [
  {
    id: 0,
    challengeId: 'private-ml-sprint',
    displayName: 'Lanh Anh',
    avatarUrl: 'https://i.pravatar.cc/180?img=70',
    score: '0.00044',
    entries: 18,
    rank: 1,
    lastSubmission: 'Cap nhat cuoi: 2 gio truoc',
    joined: 'Tham gia: 2023-05-12',
    createdAt: new Date('2025-04-01T00:00:00Z'),
    updatedAt: new Date('2025-04-01T00:00:00Z')
  },
  {
    id: 0,
    challengeId: 'private-ml-sprint',
    displayName: 'Huyen Lab',
    avatarUrl: 'https://i.pravatar.cc/180?img=72',
    score: '0.00046',
    entries: 16,
    rank: 2,
    lastSubmission: 'Cap nhat cuoi: 5 gio truoc',
    joined: 'Tham gia: 2023-11-02',
    createdAt: new Date('2025-04-01T00:00:00Z'),
    updatedAt: new Date('2025-04-01T00:00:00Z')
  },
  {
    id: 0,
    challengeId: 'private-ml-sprint',
    displayName: 'Ngoc Le',
    avatarUrl: 'https://i.pravatar.cc/180?img=74',
    score: '0.00048',
    entries: 14,
    rank: 3,
    lastSubmission: 'Cap nhat cuoi: 1 ngay truoc',
    joined: 'Tham gia: 2024-01-20',
    createdAt: new Date('2025-04-01T00:00:00Z'),
    updatedAt: new Date('2025-04-01T00:00:00Z')
  },
  {
    id: 0,
    challengeId: 'private-ml-sprint',
    displayName: 'Ahmed Awad',
    avatarUrl: 'https://i.pravatar.cc/180?img=20',
    score: '0.00051',
    entries: 12,
    rank: 4,
    lastSubmission: 'Cap nhat cuoi: 1 ngay truoc',
    joined: 'Tham gia: 2022-08-04',
    createdAt: new Date('2025-04-01T00:00:00Z'),
    updatedAt: new Date('2025-04-01T00:00:00Z')
  },
  {
    id: 0,
    challengeId: 'private-ml-sprint',
    displayName: 'Nina Tran',
    avatarUrl: 'https://i.pravatar.cc/180?img=40',
    score: '0.00053',
    entries: 11,
    rank: 5,
    lastSubmission: 'Cap nhat cuoi: 2 ngay truoc',
    joined: 'Tham gia: 2023-03-18',
    createdAt: new Date('2025-04-01T00:00:00Z'),
    updatedAt: new Date('2025-04-01T00:00:00Z')
  },
  {
    id: 0,
    challengeId: 'private-ml-sprint',
    displayName: 'Rye Nguyen',
    avatarUrl: 'https://i.pravatar.cc/180?img=52',
    score: '0.00055',
    entries: 10,
    rank: 6,
    lastSubmission: 'Cap nhat cuoi: 3 ngay truoc',
    joined: 'Tham gia: 2022-12-08',
    createdAt: new Date('2025-04-01T00:00:00Z'),
    updatedAt: new Date('2025-04-01T00:00:00Z')
  },
  {
    id: 0,
    challengeId: 'private-ml-sprint',
    displayName: 'Ilya Mahrooghi',
    avatarUrl: 'https://i.pravatar.cc/180?img=60',
    score: '0.00057',
    entries: 9,
    rank: 7,
    lastSubmission: 'Cap nhat cuoi: 4 ngay truoc',
    joined: 'Tham gia: 2024-04-12',
    createdAt: new Date('2025-04-01T00:00:00Z'),
    updatedAt: new Date('2025-04-01T00:00:00Z')
  },
  {
    id: 0,
    challengeId: 'private-ml-sprint',
    displayName: 'Siatara Koutani',
    avatarUrl: 'https://i.pravatar.cc/180?img=23',
    score: '0.00061',
    entries: 9,
    rank: 8,
    lastSubmission: 'Cap nhat cuoi: 4 ngay truoc',
    joined: 'Tham gia: 2024-09-10',
    createdAt: new Date('2025-04-01T00:00:00Z'),
    updatedAt: new Date('2025-04-01T00:00:00Z')
  },
  {
    id: 0,
    challengeId: 'private-ml-sprint',
    displayName: 'Trang Pham',
    avatarUrl: 'https://i.pravatar.cc/180?img=77',
    score: '0.00064',
    entries: 8,
    rank: 9,
    lastSubmission: 'Cap nhat cuoi: 5 ngay truoc',
    joined: 'Tham gia: 2021-06-28',
    createdAt: new Date('2025-04-01T00:00:00Z'),
    updatedAt: new Date('2025-04-01T00:00:00Z')
  },
  {
    id: 0,
    challengeId: 'private-ml-sprint',
    displayName: 'Felix Howard',
    avatarUrl: 'https://i.pravatar.cc/180?img=28',
    score: '0.00067',
    entries: 7,
    rank: 10,
    lastSubmission: 'Cap nhat cuoi: 5 ngay truoc',
    joined: 'Tham gia: 2022-02-14',
    createdAt: new Date('2025-04-01T00:00:00Z'),
    updatedAt: new Date('2025-04-01T00:00:00Z')
  }
] as ChallengeLeaderboardEntry[]

export class ChallengeLeaderboardService {
  public async getLeaderboardForChallenge(
    challengeId: string,
    search?: string
  ): Promise<ChallengeLeaderboardEntry[]> {
    const repository = getChallengeLeaderboardRepository()
    const normalizedSearch = search?.trim().toLowerCase() ?? ''

    try {
      const entries = await repository.find({
        where: { challengeId },
        order: { rank: 'ASC' }
      })

      const filteredEntries = normalizedSearch
        ? entries.filter((entry) => entry.displayName.toLowerCase().includes(normalizedSearch))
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

  private getFallback(challengeId: string, search: string): ChallengeLeaderboardEntry[] {
    const candidates = FALLBACK_LEADERBOARD.filter((entry) => entry.challengeId === challengeId)
    if (!search) {
      return candidates
    }

    return candidates.filter((entry) => entry.displayName.toLowerCase().includes(search))
  }
}
