import { ChallengeParticipant, ParticipantStatus } from '@/models/entity/challengeParticipant.entity'
import { getChallengeParticipantRepository, getChallengeSubmissionRepository } from '@/repository/challengeRepo/challenge.repository'
import { ChallengeLeaderboardService } from './ChallengeLeaderboardService'
import path from 'path'
import fs from 'fs'

export interface JoinChallengeDto {
  userId: number
  challengeId: string
}

export interface ParticipantInfo {
  id: number
  userId: number
  challengeId: string
  status: ParticipantStatus
  joinedAt: Date
  withdrawnAt?: Date | null
}

export class ChallengeParticipantService {
  /**
   * Join a challenge
   */
  public async joinChallenge(dto: JoinChallengeDto): Promise<ChallengeParticipant> {
    const repository = getChallengeParticipantRepository()

    // Check if already joined
    const existing = await repository.findOne({
      where: { userId: dto.userId, challengeId: dto.challengeId }
    })

    if (existing) {
      // If withdrawn, reactivate
      if (existing.status === ParticipantStatus.WITHDRAWN) {
        existing.status = ParticipantStatus.ACTIVE
        existing.withdrawnAt = null
        existing.joinedAt = new Date()
        return repository.save(existing)
      }
      // Already active
      return existing
    }

    // Create new participation
    const participant = repository.create({
      userId: dto.userId,
      challengeId: dto.challengeId,
      status: ParticipantStatus.ACTIVE,
      joinedAt: new Date()
    })

    const saved = await repository.save(participant)

    return saved
  }

  /**
   * Leave/withdraw from a challenge
   * Also removes all user's submissions and leaderboard entries for this challenge
   */
  public async leaveChallenge(userId: number, challengeId: string): Promise<boolean> {
    const repository = getChallengeParticipantRepository()

    const participant = await repository.findOne({
      where: { userId, challengeId, status: ParticipantStatus.ACTIVE }
    })

    if (!participant) {
      return false
    }

    // Delete all submissions for this user in this challenge
    const submissionRepo = getChallengeSubmissionRepository()
    const allSubmissions = await submissionRepo.find({
      where: { challengeId }
    })

    // Filter submissions by userId (extract from submissionId pattern: challengeId-sub-userId-timestamp)
    const userSubmissions = allSubmissions.filter(sub => {
      const match = sub.submissionId.match(/-sub-(\d+)-/)
      return match && match[1] === String(userId)
    })

    if (userSubmissions.length > 0) {
      // Delete physical files from filesystem
      for (const submission of userSubmissions) {
        if (submission.filePaths) {
          try {
            const filePaths = JSON.parse(submission.filePaths) as string[]
            for (const filePath of filePaths) {
              // Extract filename from path (format: /api/v1/challenges/submissions/download/{challengeId}/{filename})
              let physicalPath: string
              if (filePath.startsWith('/api/v1/challenges/submissions/download/')) {
                const relativePath = filePath.replace('/api/v1/challenges/submissions/download/', '')
                physicalPath = path.join(process.cwd(), 'uploads/challenges', relativePath)
              } else {
                // Try to construct path from challengeId and filename
                const filename = path.basename(filePath)
                physicalPath = path.join(process.cwd(), 'uploads/challenges', challengeId, filename)
              }

              if (fs.existsSync(physicalPath)) {
                fs.unlinkSync(physicalPath)
              }
            }
          } catch (error) {
            console.error(`Error deleting submission file for ${submission.submissionId}:`, error)
            // Continue with other files even if one fails
          }
        }
      }

      // Delete submission records from database
      await submissionRepo.remove(userSubmissions)
    }

    // Update leaderboard to remove this user's entries
    // Since submissions are deleted, we need to recalculate the leaderboard
    const leaderboardService = new ChallengeLeaderboardService()
    await leaderboardService.updateLeaderboardFromSubmissions(challengeId)

    // Mark participant as withdrawn
    participant.status = ParticipantStatus.WITHDRAWN
    participant.withdrawnAt = new Date()
    await repository.save(participant)

    return true
  }

  /**
   * Check if a user has joined a challenge
   */
  public async hasJoined(userId: number, challengeId: string): Promise<boolean> {
    const repository = getChallengeParticipantRepository()

    const participant = await repository.findOne({
      where: { userId, challengeId, status: ParticipantStatus.ACTIVE }
    })

    return !!participant
  }

  /**
   * Get participant info
   */
  public async getParticipant(userId: number, challengeId: string): Promise<ParticipantInfo | null> {
    const repository = getChallengeParticipantRepository()

    const participant = await repository.findOne({
      where: { userId, challengeId }
    })

    if (!participant) {
      return null
    }

    return {
      id: participant.id,
      userId: participant.userId,
      challengeId: participant.challengeId,
      status: participant.status,
      joinedAt: participant.joinedAt,
      withdrawnAt: participant.withdrawnAt
    }
  }

  /**
   * Get all participants for a challenge
   */
  public async getChallengeParticipants(challengeId: string): Promise<ParticipantInfo[]> {
    const repository = getChallengeParticipantRepository()

    const participants = await repository.find({
      where: { challengeId, status: ParticipantStatus.ACTIVE },
      order: { joinedAt: 'DESC' }
    })

    return participants.map((p) => ({
      id: p.id,
      userId: p.userId,
      challengeId: p.challengeId,
      status: p.status,
      joinedAt: p.joinedAt,
      withdrawnAt: p.withdrawnAt
    }))
  }

  /**
   * Get all challenges a user has joined
   */
  public async getUserChallenges(userId: number): Promise<string[]> {
    const repository = getChallengeParticipantRepository()

    const participants = await repository.find({
      where: { userId, status: ParticipantStatus.ACTIVE },
      order: { joinedAt: 'DESC' }
    })

    return participants.map((p) => p.challengeId)
  }
}

