import { 
  Challenge,
  ChallengeDataResources,
  ChallengeOverviewContent,
  ChallengeStatus
} from '@/models/entity/challenge.entity'
import { ChallengeOverview } from '@/models/entity/challengeOverview.entity'
import { 
  getChallengeRepository,
  getChallengeOverviewRepository,
  getChallengeDataRepository,
  getChallengeEvaluationCriterionRepository,
  getChallengeDataFileRepository,
  getChallengeParticipantRepository
} from '@/repository/challengeRepo/challenge.repository'
import { ChallengeDataFileType } from '@/models/entity/challengeDataFile.entity'
import { ParticipantStatus } from '@/models/entity/challengeParticipant.entity'
import { AppDataSource } from '@/repository/data-source'

export interface CreateChallengeDto {
  id: string
  name: string
  description: string
  problemType?: string
  bannerImage?: string
  logo?: string
  tags?: string[]
  startDate?: string
  endDate?: string
  maxSubmissions?: number | null
  status: ChallengeStatus
  createdBy?: number
  overviewContent?: ChallengeOverviewContent
  dataResources?: ChallengeDataResources
  rule?: string
}

export type ChallengeWithCount = Challenge & { participantsCount: number }

export class ChallengeService {
  public async getAllChallenges(
    page?: number, 
    limit?: number, 
    filter?: 'all' | 'created' | 'joined',
    userId?: number
  ): Promise<{ challenges: ChallengeWithCount[], total: number }> {
    const repository = getChallengeRepository()
    const participantRepository = getChallengeParticipantRepository()

    
    let countQuery = repository
      .createQueryBuilder('challenge')
      .select('COUNT(DISTINCT challenge.id)', 'count')
    
    let queryBuilder = repository
      .createQueryBuilder('challenge')

    
    if (filter && filter !== 'all' && userId) {
      if (filter === 'created') {
        countQuery = countQuery.where('challenge.created_by = :userId', { userId })
        queryBuilder = queryBuilder.where('challenge.created_by = :userId', { userId })
      } else if (filter === 'joined') {
        
        countQuery = countQuery
          .innerJoin('challenge_participant', 'participant', 'participant.challenge_id = challenge.id')
          .where('participant.user_id = :userId', { userId })
          .andWhere('participant.status = :status', { status: 'active' })
        
        queryBuilder = queryBuilder
          .innerJoin('challenge_participant', 'participant', 'participant.challenge_id = challenge.id')
          .where('participant.user_id = :userId', { userId })
          .andWhere('participant.status = :status', { status: 'active' })
      }
    }
    
    const countResult = await countQuery.getRawOne()
    const total = parseInt(countResult.count) || 0

    
    
    queryBuilder = queryBuilder
      .orderBy('challenge.updatedAt', 'DESC', 'NULLS LAST')
      .addOrderBy('challenge.createdAt', 'DESC', 'NULLS LAST')
      .addOrderBy('challenge.endDate', 'DESC', 'NULLS LAST')

    
    if (page && limit) {
      const skip = (page - 1) * limit
      queryBuilder = queryBuilder.skip(skip).take(limit)
    }

    
    const challenges = await queryBuilder.getMany()

    
    const challengesWithLeaderboard = await Promise.all(
      challenges.map(async (challenge) => {
        const fullChallenge = await repository
          .createQueryBuilder('challenge')
          .leftJoinAndSelect('challenge.leaderboard', 'leaderboard')
          .where('challenge.id = :id', { id: challenge.id })
          .orderBy('leaderboard.rank', 'ASC')
          .getOne()
        
        return fullChallenge || challenge
      })
    )

    
    const challengesWithCounts = await Promise.all(
      challengesWithLeaderboard.map(async (challenge) => {
        const participantsCount = await participantRepository.count({
          where: { challengeId: challenge.id, status: ParticipantStatus.ACTIVE }
        })
        return { ...challenge, participantsCount }
      })
    )

    return { challenges: challengesWithCounts, total }
  }

  public async getChallengeById(id: string): Promise<ChallengeWithCount | null> {
    const repository = getChallengeRepository()
    const participantRepository = getChallengeParticipantRepository()
    const overviewRepository = getChallengeOverviewRepository()
    const criterionRepository = getChallengeEvaluationCriterionRepository()
    const dataRepository = getChallengeDataRepository()

    
    const challenge = await repository.findOne({
      where: { id },
      relations: ['leaderboard', 'leaderboard.user'],
      order: {
        leaderboard: {
          rank: 'ASC'
        }
      }
    })

    if (!challenge) {
      return null
    }

    
    const overview = await overviewRepository.findOne({ where: { challengeId: id } })
    if (overview) {
      
      const criteria = await criterionRepository.find({
        where: { challengeId: id },
        order: { displayOrder: 'ASC' }
      })
      
      ;(challenge as any).overviewContent = {
        summary: overview.summary,
        overviewParagraphs: overview.overviewParagraphs,
        descriptionParagraphs: overview.descriptionParagraphs,
        awards: {
          first: overview.firstAward,
          second: overview.secondAward,
          third: overview.thirdAward
        },
        startDate: overview.startDate
      }
    }

    
    const data = await dataRepository.findOne({ where: { challengeId: id } })
    const dataFileRepository = getChallengeDataFileRepository()
    
    if (data) {
      
      const dataFiles = await dataFileRepository.find({ 
        where: { challengeId: id },
        order: { createdAt: 'ASC' }
      })
      
      
      const trainingFiles = dataFiles
        .filter(f => f.category === ChallengeDataFileType.TRAINING)
        .map(f => ({
          fileName: f.fileName,
          filePath: f.filePath,
          description: f.description || undefined
        }))
      
      const testFile = dataFiles.find(f => f.category === ChallengeDataFileType.TEST)
      const exampleSubmissionFile = dataFiles.find(f => f.category === ChallengeDataFileType.EXAMPLE_SUBMISSION)
      
      
      ;(challenge as any).dataResources = {
        datasetDescription: data.datasetDescription,
        dataFields: data.dataFields,
        trainingFiles: trainingFiles.length > 0 ? trainingFiles : undefined,
        testFiles: testFile ? {
          fileName: testFile.fileName,
          filePath: testFile.filePath,
          description: testFile.description || undefined
        } : undefined,
        exampleSubmissionFiles: exampleSubmissionFile ? {
          fileName: exampleSubmissionFile.fileName,
          filePath: exampleSubmissionFile.filePath,
          description: exampleSubmissionFile.description || undefined
        } : undefined
        
      }
    }

    
    const participantsCount = await participantRepository.count({
      where: { challengeId: challenge.id, status: ParticipantStatus.ACTIVE }
    })

    return { ...challenge, participantsCount }
  }

  
  public async checkUserParticipation(userId: number, challengeId: string): Promise<boolean> {
    const repository = getChallengeParticipantRepository()
    
    const participant = await repository.findOne({
      where: { userId, challengeId, status: ParticipantStatus.ACTIVE }
    })

    return !!participant
  }

  
  public async getAllChallengesWithParticipation(
    userId?: number, 
    page?: number, 
    limit?: number,
    filter?: 'all' | 'created' | 'joined'
  ): Promise<{ challenges: Array<ChallengeWithCount & { hasJoined?: boolean }>, total: number }> {
    const { challenges, total } = await this.getAllChallenges(page, limit, filter, userId)

    if (!userId) {
      return { 
        challenges: challenges.map(c => ({ ...c, hasJoined: false })), 
        total 
      }
    }

    const participantRepository = getChallengeParticipantRepository()
    const participations = await participantRepository.find({
      where: { userId, status: ParticipantStatus.ACTIVE }
    })

    const participationMap = new Map(participations.map(p => [p.challengeId, true]))

    return {
      challenges: challenges.map(challenge => ({
        ...challenge,
        hasJoined: participationMap.get(challenge.id) || false
      })),
      total
    }
  }

  public async createChallenge(dto: CreateChallengeDto): Promise<Challenge> {
    
    return await AppDataSource.transaction(async (manager) => {
      const challengeRepository = manager.getRepository(Challenge)
      
      
      const challenge = challengeRepository.create({
        id: dto.id,
        name: dto.name,
        description: dto.description,
        problemType: dto.problemType,
        bannerImage: dto.bannerImage,
        logo: dto.logo,
        tags: dto.tags ?? [],
        startDate: dto.startDate,
        endDate: dto.endDate,
        maxSubmissions: dto.maxSubmissions ?? null,
        status: dto.status,
        createdBy: dto.createdBy,
        rule: dto.rule
      })

      const savedChallenge = await challengeRepository.save(challenge)

      
      if (dto.overviewContent) {
        const overviewRepository = manager.getRepository(ChallengeOverview)
        const awards = dto.overviewContent.awards || { first: 0, second: 0, third: 0 }
        const overview = overviewRepository.create({
          challengeId: dto.id,
          summary: dto.overviewContent.summary || '',
          overviewParagraphs: dto.overviewContent.overviewParagraphs || '',
          descriptionParagraphs: dto.overviewContent.descriptionParagraphs || '',
          firstAward: awards.first,
          secondAward: awards.second,
          thirdAward: awards.third,
          startDate: dto.overviewContent.startDate || null,
          maxSubmissions: dto.maxSubmissions ?? null
        })
        await manager.save(overview)

        
        if (dto.overviewContent.evaluationCriteria && Array.isArray(dto.overviewContent.evaluationCriteria)) {
          const criterionRepository = getChallengeEvaluationCriterionRepository()
          for (let i = 0; i < dto.overviewContent.evaluationCriteria.length; i++) {
            const criterion = dto.overviewContent.evaluationCriteria[i]
            const entity = criterionRepository.create({
              challengeId: dto.id,
              title: criterion.title,
              description: criterion.description,
              weight: criterion.weight,
              maxScore: 100,
              displayOrder: i
            })
            await manager.save(entity)
          }
        }
      }

      
      if (dto.dataResources) {
        const dataRepository = getChallengeDataRepository()
        const data = dataRepository.create({
          challengeId: dto.id,
          datasetDescription: dto.dataResources.datasetDescription || '',
          dataFields: dto.dataResources.dataFields || []
        })
        await manager.save(data)
      }


      return savedChallenge
    })
  }

  public async updateChallenge(id: string, dto: CreateChallengeDto): Promise<Challenge> {
    
    return await AppDataSource.transaction(async (manager) => {
      const challengeRepository = manager.getRepository(Challenge)
      
      
      const existingChallenge = await challengeRepository.findOne({ where: { id } })
      if (!existingChallenge) {
        throw new Error('Challenge not found')
      }

      
      await challengeRepository.update(id, {
        name: dto.name,
        description: dto.description,
        problemType: dto.problemType,
        bannerImage: dto.bannerImage,
        logo: dto.logo,
        tags: dto.tags ?? [],
        startDate: dto.startDate,
        endDate: dto.endDate,
        maxSubmissions: dto.maxSubmissions ?? null,
        status: dto.status,
        rule: dto.rule
      })

      const updatedChallenge = await challengeRepository.findOne({ where: { id } })
      if (!updatedChallenge) {
        throw new Error('Failed to update challenge')
      }

      
      if (dto.overviewContent) {
        const overviewRepository = manager.getRepository(ChallengeOverview)
        const existingOverview = await overviewRepository.findOne({ where: { challengeId: id } })
        
        const awards = dto.overviewContent.awards || { first: 0, second: 0, third: 0 }
        if (existingOverview) {
          await overviewRepository.update(existingOverview.challengeId, {
            summary: dto.overviewContent.summary || '',
            overviewParagraphs: dto.overviewContent.overviewParagraphs || '',
            descriptionParagraphs: dto.overviewContent.descriptionParagraphs || '',
            firstAward: awards.first,
            secondAward: awards.second,
            thirdAward: awards.third,
            startDate: dto.overviewContent.startDate || null,
            maxSubmissions: dto.maxSubmissions ?? null
          })
        } else {
          const overview = overviewRepository.create({
            challengeId: id,
            summary: dto.overviewContent.summary || '',
            overviewParagraphs: dto.overviewContent.overviewParagraphs || '',
            descriptionParagraphs: dto.overviewContent.descriptionParagraphs || '',
            firstAward: awards.first,
            secondAward: awards.second,
            thirdAward: awards.third,
            startDate: dto.overviewContent.startDate || null,
            maxSubmissions: dto.maxSubmissions ?? null
          })
          await manager.save(overview)
        }

        
        if (dto.overviewContent.evaluationCriteria && Array.isArray(dto.overviewContent.evaluationCriteria)) {
          const criterionRepository = getChallengeEvaluationCriterionRepository()
          
          await criterionRepository.delete({ challengeId: id })
          
          for (let i = 0; i < dto.overviewContent.evaluationCriteria.length; i++) {
            const criterion = dto.overviewContent.evaluationCriteria[i]
            const entity = criterionRepository.create({
              challengeId: id,
              title: criterion.title,
              description: criterion.description,
              weight: criterion.weight,
              maxScore: 100,
              displayOrder: i
            })
            await manager.save(entity)
          }
        }
      }

      
      if (dto.dataResources) {
        const dataRepository = getChallengeDataRepository()
        const existingData = await dataRepository.findOne({ where: { challengeId: id } })
        
        if (existingData) {
          await dataRepository.update(existingData.challengeId, {
            datasetDescription: dto.dataResources.datasetDescription || '',
            dataFields: dto.dataResources.dataFields || []
            
            
          })
        } else {
          const data = dataRepository.create({
            challengeId: id,
            datasetDescription: dto.dataResources.datasetDescription || '',
            dataFields: dto.dataResources.dataFields || []
          })
          await manager.save(data)
        }
      }


      return updatedChallenge
    })
  }

  public async deleteChallenge(id: string): Promise<void> {
    
    await AppDataSource.transaction(async (manager) => {
      const challengeRepository = manager.getRepository(Challenge)
      
      
      const result = await challengeRepository.delete({ id })
      
      if (result.affected === 0) {
        throw new Error('Challenge not found')
      }
    })
  }
}
