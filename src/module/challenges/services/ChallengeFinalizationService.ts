import { getChallengeRepository, getChallengeSubmissionRepository, getChallengeLeaderboardRepository, getChallengeDataRepository, getChallengeOverviewRepository, getChallengeParticipantRepository, getChallengeDataFileRepository } from '@/repository/challengeRepo/challenge.repository'
import { ChallengeDataFileType } from '@/models/entity/challengeDataFile.entity'
import { ChallengeScoringService } from './ChallengeScoringService'
import { ChallengeLeaderboardService } from './ChallengeLeaderboardService'
import { getUserRepository } from '@/repository/userRepo/user.repository'
import { ChallengeStatus } from '@/models/entity/challenge.entity'
import { In } from 'typeorm'
import path from 'path'
import fs from 'fs'

export class ChallengeFinalizationService {
  private readonly scoringService = new ChallengeScoringService()
  private readonly leaderboardService = new ChallengeLeaderboardService()

  
  public async processEndedChallenges(): Promise<void> {
    const challengeRepo = getChallengeRepository()
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

    
    
    
    
    
    const todayStr = today.toISOString().split('T')[0]
    const endedChallenges = await challengeRepo
      .createQueryBuilder('challenge')
      .where('challenge.endDate <= :today', { today: todayStr })
      .andWhere('challenge.finalizedAt IS NULL')
      .andWhere('(challenge.status = :ended OR challenge.status = :ongoing)', {
        ended: ChallengeStatus.ENDED,
        ongoing: ChallengeStatus.ONGOING
      })
      .getMany()

    console.log(`Found ${endedChallenges.length} challenges to finalize`)

    for (const challenge of endedChallenges) {
      try {
        console.log(`Starting finalization for challenge: ${challenge.id}`)
        await this.finalizeChallenge(challenge.id)
        console.log(`Successfully finalized challenge: ${challenge.id}`)
      } catch (error) {
        console.error(`Error finalizing challenge ${challenge.id}:`, error)
        
      }
    }
  }

  
  public async finalizeChallenge(challengeId: string): Promise<void> {
    const challengeRepo = getChallengeRepository()
    const submissionRepo = getChallengeSubmissionRepository()
    const dataRepo = getChallengeDataRepository()
    const overviewRepo = getChallengeOverviewRepository()
    const userRepo = getUserRepository()

    
    const challenge = await challengeRepo.findOne({ where: { id: challengeId } })
    if (!challenge) {
      throw new Error(`Challenge ${challengeId} not found`)
    }

    
    if (challenge.finalizedAt) {
      console.log(`Challenge ${challengeId} already finalized at ${challenge.finalizedAt}`)
      return
    }

    
    const challengeData = await dataRepo.findOne({ where: { challengeId } })
    
    const dataFileRepo = getChallengeDataFileRepository()
    const expectedOutputFile = await dataFileRepo.findOne({
      where: { 
        challengeId,
        category: ChallengeDataFileType.EXPECTED_OUTPUT
      }
    })
    
    if (!expectedOutputFile?.filePath) {
      throw new Error(`No expected output file found for challenge ${challengeId}`)
    }

    
    const submissions = await submissionRepo.find({
      where: {
        challengeId,
        status: 'success'
      }
    })

    if (submissions.length === 0) {
      console.log(`No submissions found for challenge ${challengeId}, marking as finalized`)
      challenge.finalizedAt = new Date()
      challenge.status = ChallengeStatus.ENDED
      await challengeRepo.save(challenge)
      return
    }

    
    const finalScores: Map<number, { score: number; submissionId: string }> = new Map()

    console.log(`Found ${submissions.length} submissions to recalculate for challenge ${challengeId}`)

    for (const submission of submissions) {
      try {
        
        const filePaths = submission.filePaths ? JSON.parse(submission.filePaths) : []
        if (filePaths.length === 0) {
          console.warn(`Submission ${submission.submissionId} has no file paths`)
          continue
        }

        
        const fileUrl = filePaths[0]
        let submissionFilePath: string

        if (fileUrl.startsWith('/api/v1/challenges/submissions/download/')) {
          const relativePath = fileUrl.replace('/api/v1/challenges/submissions/download/', '')
          submissionFilePath = path.join(process.cwd(), 'uploads/challenges', relativePath)
        } else {
          
          const filename = path.basename(fileUrl)
          submissionFilePath = path.join(process.cwd(), 'uploads/challenges', challengeId, filename)
        }

        if (!fs.existsSync(submissionFilePath)) {
          console.warn(`Submission file not found: ${submissionFilePath}`)
          continue
        }

        
        const oldScore = submission.score ? parseFloat(submission.score) : null
        console.log(`[FINALIZATION] Recalculating score for submission ${submission.submissionId}, old score: ${oldScore}`)
        
        const scoringResult = await this.scoringService.scoreSubmission(
          challengeId,
          submissionFilePath,
          true 
        )

        const finalScore = scoringResult.overall_score
        console.log(`[FINALIZATION] New final score: ${finalScore} (old: ${oldScore}, diff: ${oldScore !== null ? (finalScore - oldScore).toFixed(6) : 'N/A'})`)
        
        const userIdMatch = submission.submissionId.match(/-sub-(\d+)-/)
        if (userIdMatch) {
          const userId = parseInt(userIdMatch[1])
          const existing = finalScores.get(userId)
          
          if (!existing || finalScore > existing.score) {
            finalScores.set(userId, { score: finalScore, submissionId: submission.submissionId })
            console.log(`[FINALIZATION] Updated best score for user ${userId}: ${finalScore}`)
          } else {
            console.log(`[FINALIZATION] Keeping existing best score for user ${userId}: ${existing.score}`)
          }
        }

        
        submission.score = finalScore.toFixed(6)
        await submissionRepo.save(submission)
        console.log(`[FINALIZATION] Saved final score ${finalScore.toFixed(6)} to submission ${submission.submissionId}`)
      } catch (error) {
        console.error(`Error scoring submission ${submission.submissionId}:`, error)
        
      }
    }

    
    console.log(`[FINALIZATION] Creating final leaderboard with ${finalScores.size} users for challenge ${challengeId}`)
    console.log(`[FINALIZATION] Final scores summary:`)
    Array.from(finalScores.entries())
      .sort((a, b) => b[1].score - a[1].score)
      .slice(0, 5)
      .forEach(([userId, data], idx) => {
        console.log(`  Rank ${idx + 1}: User ${userId} - Score: ${data.score.toFixed(6)}`)
      })
    await this.createFinalLeaderboard(challengeId, finalScores)
    console.log(`[FINALIZATION] Final leaderboard created for challenge ${challengeId}`)

    
    const overview = await overviewRepo.findOne({ where: { challengeId } })
    if (overview) {
      const leaderboardRepo = getChallengeLeaderboardRepository()
      const topEntries = await leaderboardRepo.find({
        where: { challengeId, isFinal: true },
        order: { rank: 'ASC' },
        take: 3
      })

      
      
      const sortedScores = Array.from(finalScores.entries())
        .sort((a, b) => b[1].score - a[1].score)
        .slice(0, 3)

      if (sortedScores.length > 0 && overview.firstAward > 0) {
        await this.awardPoints(sortedScores[0][0], overview.firstAward, challengeId, 1)
      }

      if (sortedScores.length > 1 && overview.secondAward > 0) {
        await this.awardPoints(sortedScores[1][0], overview.secondAward, challengeId, 2)
      }

      if (sortedScores.length > 2 && overview.thirdAward > 0) {
        await this.awardPoints(sortedScores[2][0], overview.thirdAward, challengeId, 3)
      }
    }

    
    challenge.finalizedAt = new Date()
    challenge.status = ChallengeStatus.ENDED
    await challengeRepo.save(challenge)
  }


  
  private async createFinalLeaderboard(
    challengeId: string,
    finalScores: Map<number, { score: number; submissionId: string }>
  ): Promise<void> {
    const leaderboardRepo = getChallengeLeaderboardRepository()
    const userRepo = getUserRepository()
    const participantRepo = getChallengeParticipantRepository()

    
    
    console.log(`[FINALIZATION] Fetching existing interim leaderboard entries to preserve entries count...`)
    const existingInterimEntries = await leaderboardRepo.find({
      where: { challengeId, isFinal: false }
    })
    console.log(`[FINALIZATION] Found ${existingInterimEntries.length} interim entries to preserve entries count from`)
    
    
    const interimEntriesMap = new Map<number, { entries: number; lastSubmission: string | null }>()
    for (const entry of existingInterimEntries) {
      if (entry.createdBy) {
        interimEntriesMap.set(entry.createdBy, {
          entries: entry.entries,
          lastSubmission: entry.lastSubmission || null
        })
      }
    }
    
    
    
    await leaderboardRepo.delete({ challengeId })

    
    const sortedScores = Array.from(finalScores.entries())
      .sort((a, b) => b[1].score - a[1].score)

    if (sortedScores.length === 0) {
      console.log(`No final scores to create leaderboard for challenge ${challengeId}`)
      return
    }

    
    const userIds = sortedScores.map(([userId]) => userId)

    
    const users = userIds.length > 0 ? await userRepo.find({
      where: { id: In(userIds) }
    }) : []
    const userMap = new Map(users.map(u => [u.id, u]))

    const participants = userIds.length > 0 ? await participantRepo.find({
      where: { userId: In(userIds), challengeId }
    }) : []
    const participantMap = new Map(participants.map(p => [p.userId, p]))

    
    const submissionRepo = getChallengeSubmissionRepository()
    const allSubmissions = await submissionRepo.find({
      where: { challengeId, status: 'success' }
    })

    const userSubmissionCounts = new Map<number, number>()
    for (const submission of allSubmissions) {
      const userIdMatch = submission.submissionId.match(/-sub-(\d+)-/)
      if (userIdMatch) {
        const userId = parseInt(userIdMatch[1])
        userSubmissionCounts.set(userId, (userSubmissionCounts.get(userId) || 0) + 1)
      }
    }

    
    const userLastSubmissions = new Map<number, Date>()
    for (const submission of allSubmissions) {
      const userIdMatch = submission.submissionId.match(/-sub-(\d+)-/)
      if (userIdMatch) {
        const userId = parseInt(userIdMatch[1])
        const existing = userLastSubmissions.get(userId)
        if (!existing || submission.createdAt > existing) {
          userLastSubmissions.set(userId, submission.createdAt)
        }
      }
    }

    
    const finalEntries = sortedScores.map(([userId, data], index) => {
      const participant = participantMap.get(userId)
      
      
      
      const interimEntry = interimEntriesMap.get(userId)
      const entriesCount = interimEntry?.entries ?? (userSubmissionCounts.get(userId) || 0)
      
      
      const lastSubmissionDate = interimEntry?.lastSubmission 
        ? new Date(interimEntry.lastSubmission) 
        : userLastSubmissions.get(userId)

      const entry = leaderboardRepo.create({
        challengeId,
        createdBy: userId,
        score: data.score.toFixed(6),
        entries: entriesCount, 
        rank: index + 1,
        lastSubmission: lastSubmissionDate ? lastSubmissionDate.toISOString() : null,
        joined: participant?.joinedAt ? participant.joinedAt.toISOString() : null,
        isFinal: true
      })
      
      if (!entry.isFinal) {
        console.error(`ERROR: isFinal is not true for entry at index ${index}, userId=${userId}`)
        entry.isFinal = true 
      }
      return entry
    })

    if (finalEntries.length > 0) {
      try {
        
        console.log(`About to save ${finalEntries.length} final entries for challenge ${challengeId}`)
        finalEntries.forEach((entry, idx) => {
          console.log(`Entry ${idx}: rank=${entry.rank}, userId=${sortedScores[idx][0]}, isFinal=${entry.isFinal}`)
        })
        
        const savedEntries = await leaderboardRepo.save(finalEntries)
        console.log(`Successfully saved ${savedEntries.length} final leaderboard entries for challenge ${challengeId}`)
        
        
        const verifyEntries = await leaderboardRepo.find({
          where: { challengeId, isFinal: true }
        })
        console.log(`[FINALIZATION] Verified: Found ${verifyEntries.length} entries with isFinal=true for challenge ${challengeId}`)
        
        if (verifyEntries.length > 0) {
          console.log(`[FINALIZATION] Sample final entry: rank=${verifyEntries[0].rank}, score=${verifyEntries[0].score}, isFinal=${verifyEntries[0].isFinal}`)
          
          
          const interimEntries = await leaderboardRepo.find({
            where: { challengeId, isFinal: false }
          })
          if (interimEntries.length > 0) {
            console.log(`[FINALIZATION] Comparison: Found ${interimEntries.length} interim entries vs ${verifyEntries.length} final entries`)
            
            const topFinal = verifyEntries.slice(0, 3)
            const topInterim = interimEntries.slice(0, 3)
            console.log(`[FINALIZATION] Top 3 Score Comparison:`)
            for (let i = 0; i < Math.min(topFinal.length, topInterim.length); i++) {
              const finalScore = parseFloat(topFinal[i].score || '0')
              const interimScore = parseFloat(topInterim[i].score || '0')
              const diff = finalScore - interimScore
              console.log(`  Rank ${i + 1}: Final=${finalScore.toFixed(6)}, Interim=${interimScore.toFixed(6)}, Diff=${diff.toFixed(6)}`)
            }
          }
        } else {
          console.error(`[FINALIZATION] WARNING: No entries found with isFinal=true after save! This may indicate the column doesn't exist or there's a save issue.`)
          
          const allEntries = await leaderboardRepo.find({ where: { challengeId } })
          console.log(`[FINALIZATION] Total entries for challenge: ${allEntries.length}`)
          if (allEntries.length > 0) {
            console.log(`[FINALIZATION] Sample entry structure:`, JSON.stringify(allEntries[0], null, 2))
          }
        }
      } catch (error) {
        console.error(`Error saving final leaderboard entries for challenge ${challengeId}:`, error)
        throw error
      }
    } else {
      console.warn(`No final entries to save for challenge ${challengeId}`)
    }
  }

  
  private async awardPoints(userId: number, points: number, challengeId: string, rank: number): Promise<void> {
    const userRepo = getUserRepository()
    const user = await userRepo.findOne({ where: { id: userId } })
    
    if (user) {
      user.points = (user.points || 0) + points
      await userRepo.save(user)
      console.log(`Awarded ${points} points to user ${userId} for rank ${rank} in challenge ${challengeId}`)
    } else {
      console.warn(`User ${userId} not found, cannot award points`)
    }
  }
}

