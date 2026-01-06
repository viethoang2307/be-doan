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
  
  public async joinChallenge(dto: JoinChallengeDto): Promise<ChallengeParticipant> {
    const repository = getChallengeParticipantRepository()

    
    const existing = await repository.findOne({
      where: { userId: dto.userId, challengeId: dto.challengeId }
    })

    if (existing) {
      
      if (existing.status === ParticipantStatus.WITHDRAWN) {
        existing.status = ParticipantStatus.ACTIVE
        existing.withdrawnAt = null
        existing.joinedAt = new Date()
        return repository.save(existing)
      }
      
      return existing
    }

    
    const participant = repository.create({
      userId: dto.userId,
      challengeId: dto.challengeId,
      status: ParticipantStatus.ACTIVE,
      joinedAt: new Date()
    })

    const saved = await repository.save(participant)

    return saved
  }

  
  public async leaveChallenge(userId: number, challengeId: string): Promise<boolean> {
    const repository = getChallengeParticipantRepository()

    const participant = await repository.findOne({
      where: { userId, challengeId, status: ParticipantStatus.ACTIVE }
    })

    if (!participant) {
      return false
    }

    
    const submissionRepo = getChallengeSubmissionRepository()
    const allSubmissions = await submissionRepo.find({
      where: { challengeId }
    })

    
    const userSubmissions = allSubmissions.filter(sub => {
      const match = sub.submissionId.match(/-sub-(\d+)-/)
      return match && match[1] === String(userId)
    })

    if (userSubmissions.length > 0) {
      
      for (const submission of userSubmissions) {
        if (submission.filePaths) {
          try {
            const filePaths = JSON.parse(submission.filePaths) as string[]
            for (const filePath of filePaths) {
              
              let physicalPath: string
              if (filePath.startsWith('/api/v1/challenges/submissions/download/')) {
                const relativePath = filePath.replace('/api/v1/challenges/submissions/download/', '')
                physicalPath = path.join(process.cwd(), 'uploads/challenges', relativePath)
              } else {
                
                const filename = path.basename(filePath)
                physicalPath = path.join(process.cwd(), 'uploads/challenges', challengeId, filename)
              }

              if (fs.existsSync(physicalPath)) {
                fs.unlinkSync(physicalPath)
              }
            }
          } catch (error) {
            console.error(`Error deleting submission file for ${submission.submissionId}:`, error)
            
          }
        }
      }

      
      await submissionRepo.remove(userSubmissions)
    }

    
    
    const leaderboardService = new ChallengeLeaderboardService()
    await leaderboardService.updateLeaderboardFromSubmissions(challengeId)

    
    participant.status = ParticipantStatus.WITHDRAWN
    participant.withdrawnAt = new Date()
    await repository.save(participant)

    return true
  }

  
  public async hasJoined(userId: number, challengeId: string): Promise<boolean> {
    const repository = getChallengeParticipantRepository()

    const participant = await repository.findOne({
      where: { userId, challengeId, status: ParticipantStatus.ACTIVE }
    })

    return !!participant
  }

  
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

  
  public async getUserChallenges(userId: number): Promise<string[]> {
    const repository = getChallengeParticipantRepository()

    const participants = await repository.find({
      where: { userId, status: ParticipantStatus.ACTIVE },
      order: { joinedAt: 'DESC' }
    })

    return participants.map((p) => p.challengeId)
  }
}

