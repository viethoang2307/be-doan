import { ChallengeLeaderboardEntry } from '@/models/entity/challengeLeaderboard.entity'
import {
  getChallengeLeaderboardRepository,
  getChallengeSubmissionRepository,
  getChallengeParticipantRepository,
  getChallengeRepository
} from '@/repository/challengeRepo/challenge.repository'
import { ChallengeSubmission } from '@/models/entity/challengeSubmission.entity'
import { QueryFailedError, In } from 'typeorm'
import { getUserRepository } from '@/repository/userRepo/user.repository'

const FALLBACK_LEADERBOARD: ChallengeLeaderboardEntry[] = [
  {
    id: 0,
    challengeId: 'private-ml-sprint',
    createdBy: 1,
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
    createdBy: 2,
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
    createdBy: 3,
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
    createdBy: 4,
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
    createdBy: 5,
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
    createdBy: 6,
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
    createdBy: 7,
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
    createdBy: 8,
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
    createdBy: 9,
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
    createdBy: 10,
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
  private normalizeText(value?: string | null): string {
    if (!value) {
      return ''
    }
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
  }

  private levenshteinDistance(a: string, b: string): number {
    if (a === b) {
      return 0
    }
    if (!a) {
      return b.length
    }
    if (!b) {
      return a.length
    }

    const prev = new Array(b.length + 1).fill(0)
    const curr = new Array(b.length + 1).fill(0)

    for (let j = 0; j <= b.length; j++) {
      prev[j] = j
    }

    for (let i = 1; i <= a.length; i++) {
      curr[0] = i
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1
        curr[j] = Math.min(
          prev[j] + 1,
          curr[j - 1] + 1,
          prev[j - 1] + cost
        )
      }
      for (let j = 0; j <= b.length; j++) {
        prev[j] = curr[j]
      }
    }

    return prev[b.length]
  }

  private getFuzzyThreshold(length: number): number {
    if (length <= 2) return 0
    if (length <= 4) return 1
    if (length <= 7) return 2
    return 3
  }

  private isApproximateMatch(query: string, target: string): boolean {
    if (!query) return true
    if (!target) return false

    if (target.includes(query)) return true

    const queryNoSpace = query.replace(/\s+/g, '')
    const targetNoSpace = target.replace(/\s+/g, '')

    if (targetNoSpace.includes(queryNoSpace)) return true

    const threshold = this.getFuzzyThreshold(queryNoSpace.length)
    if (threshold === 0) return false
    if (Math.abs(queryNoSpace.length - targetNoSpace.length) > threshold) {
      return false
    }

    if (this.levenshteinDistance(queryNoSpace, targetNoSpace) <= threshold) {
      return true
    }

    const tokens = target.split(/\s+/).filter(Boolean)
    return tokens.some((token) => {
      if (token.includes(query)) return true
      if (Math.abs(queryNoSpace.length - token.length) > threshold) return false
      return this.levenshteinDistance(queryNoSpace, token) <= threshold
    })
  }

  private async isRegressionChallenge(challengeId: string): Promise<boolean> {
    const challengeRepo = getChallengeRepository()
    const challenge = await challengeRepo.findOne({
      where: { id: challengeId },
      select: ['id', 'problemType']
    })
    const problemType = challenge?.problemType ?? ''
    return problemType.toLowerCase().includes('regression')
  }

  private parseScore(value?: string | null): number | null {
    if (!value) {
      return null
    }
    const parsed = Number.parseFloat(value)
    return Number.isFinite(parsed) ? parsed : null
  }

  private sortLeaderboardForRegression(entries: ChallengeLeaderboardEntry[]): ChallengeLeaderboardEntry[] {
    const sorted = [...entries].sort((a, b) => {
      const aScore = this.parseScore(a.score)
      const bScore = this.parseScore(b.score)

      if (aScore === null && bScore === null) return 0
      if (aScore === null) return 1
      if (bScore === null) return -1
      return aScore - bScore
    })

    return sorted.map((entry, index) => ({
      ...entry,
      rank: index + 1
    }))
  }

  public async getLeaderboardForChallenge(
    challengeId: string,
    search?: string
  ): Promise<ChallengeLeaderboardEntry[]> {
    const repository = getChallengeLeaderboardRepository()
    const normalizedSearch = this.normalizeText(search?.trim() ?? '')
    const isRegression = await this.isRegressionChallenge(challengeId)

    try {
      // Check if challenge has final scores
      const hasFinalScores = await repository.findOne({
        where: { challengeId, isFinal: true }
      })

      console.log(`[LEADERBOARD] Querying leaderboard for challenge ${challengeId}, hasFinalScores: ${!!hasFinalScores}`)

      // If final scores exist, only return final scores. Otherwise, return interim scores.
      // If isFinal column doesn't exist, query without the isFinal filter
      // Load user relations for search filtering
      let entries: ChallengeLeaderboardEntry[]
      try {
        entries = await repository.find({
          where: hasFinalScores 
            ? { challengeId, isFinal: true }
            : { challengeId, isFinal: false },
          relations: ['user'],
          order: { rank: 'ASC' }
        })
      } catch (error: any) {
        // If column doesn't exist, fall back to querying all entries
        if (error?.message?.includes('is_final') || error?.message?.includes('column')) {
          console.warn(`[LEADERBOARD] isFinal column may not exist, querying all entries for challenge ${challengeId}`)
          entries = await repository.find({
            where: { challengeId },
            relations: ['user'],
            order: { rank: 'ASC' }
          })
        } else {
          throw error
        }
      }

      const filteredEntries = normalizedSearch
        ? entries.filter((entry) => {
            const displayName = this.normalizeText(entry.user?.displayName ?? 'Unknown')
            return this.isApproximateMatch(normalizedSearch, displayName)
          })
        : entries

      if (filteredEntries.length) {
        return isRegression ? this.sortLeaderboardForRegression(filteredEntries) : filteredEntries
      }

      const fallback = this.getFallback(challengeId, normalizedSearch)
      return isRegression ? this.sortLeaderboardForRegression(fallback) : fallback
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

    // For fallback, we can't search by user name since we don't have user relations
    // Return all candidates if search is provided (or implement user lookup if needed)
    return candidates
  }

  /**
   * Update leaderboard from submissions
   * Groups submissions by user, finds best score, and ranks them
   */
  public async updateLeaderboardFromSubmissions(challengeId: string): Promise<void> {
    const submissionRepo = getChallengeSubmissionRepository()
    const leaderboardRepo = getChallengeLeaderboardRepository()

    // Get all successful submissions with scores
    const submissions = await submissionRepo.find({
      where: {
        challengeId,
        status: 'success'
      }
    })

    // Group by user (extract from submissionId: {challengeId}-sub-{userId}-{timestamp})
    const userScores: Map<number, { bestScore: number; submissionCount: number; lastSubmission: Date }> = new Map()

    for (const submission of submissions) {
      if (!submission.score) continue

      const userIdMatch = submission.submissionId.match(/-sub-(\d+)-/)
      if (!userIdMatch) continue

      const userId = parseInt(userIdMatch[1])
      const score = parseFloat(submission.score)

      if (isNaN(score)) continue

      const existing = userScores.get(userId)
      if (!existing || score > existing.bestScore) {
        userScores.set(userId, {
          bestScore: score,
          submissionCount: (existing?.submissionCount || 0) + 1,
          lastSubmission: submission.createdAt > (existing?.lastSubmission || new Date(0)) 
            ? submission.createdAt 
            : (existing?.lastSubmission || submission.createdAt)
        })
      } else {
        existing.submissionCount++
      }
    }

    // Convert to array and sort by score (descending)
    const sortedUsers = Array.from(userScores.entries())
      .map(([userId, data]) => ({ userId, ...data }))
      .sort((a, b) => b.bestScore - a.bestScore)

    // Delete existing interim leaderboard entries (keep final entries if they exist)
    await leaderboardRepo.delete({ challengeId, isFinal: false })

    // Fetch user information and participant data
    const userRepo = getUserRepository()
    const participantRepo = getChallengeParticipantRepository()
    
    // Get all unique user IDs
    const userIds = sortedUsers.map(u => u.userId)
    
    // Fetch users in batch
    const users = userIds.length > 0 ? await userRepo.find({
      where: { id: In(userIds) }
    }) : []
    const userMap = new Map(users.map(u => [u.id, u]))
    
    // Fetch participants in batch
    const participants = userIds.length > 0 ? await participantRepo.find({
      where: { userId: In(userIds), challengeId }
    }) : []
    const participantMap = new Map(participants.map(p => [p.userId, p]))

    // Create new leaderboard entries with real user data
    const entries = sortedUsers.map((user, index) => {
      const participant = participantMap.get(user.userId)
      
      return leaderboardRepo.create({
        challengeId,
        createdBy: user.userId,
        score: user.bestScore.toFixed(6),
        entries: user.submissionCount,
        rank: index + 1,
        lastSubmission: user.lastSubmission.toISOString(),
        joined: participant?.joinedAt ? participant.joinedAt.toISOString() : null
      })
    })

    if (entries.length > 0) {
      await leaderboardRepo.save(entries)
    }
  }
}
