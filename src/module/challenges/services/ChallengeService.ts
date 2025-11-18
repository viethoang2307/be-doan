import { 
  Challenge,
  ChallengeDataResources,
  ChallengeOverviewContent,
  ChallengeRulesContent,
  ChallengeStatus
} from '@/models/entity/challenge.entity'
import { ChallengeOverview } from '@/models/entity/challengeOverview.entity'
import { 
  getChallengeRepository,
  getChallengeOverviewRepository,
  getChallengeDataRepository,
  getChallengeRulesRepository,
  getChallengeEvaluationCriterionRepository,
  getChallengeDataFileRepository,
  getChallengeParticipantRepository
} from '@/repository/challengeRepo/challenge.repository'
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
  isFeatured?: boolean
  createdBy?: number
  overviewContent?: ChallengeOverviewContent
  dataResources?: ChallengeDataResources
  rulesContent?: ChallengeRulesContent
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

    // Build base query for counting and filtering
    let countQuery = repository
      .createQueryBuilder('challenge')
      .select('COUNT(DISTINCT challenge.id)', 'count')
    
    let queryBuilder = repository
      .createQueryBuilder('challenge')

    // Apply filter if provided (skip 'all' filter)
    if (filter && filter !== 'all' && userId) {
      if (filter === 'created') {
        countQuery = countQuery.where('challenge.created_by = :userId', { userId })
        queryBuilder = queryBuilder.where('challenge.created_by = :userId', { userId })
      } else if (filter === 'joined') {
        // For joined filter, we need to join with participants table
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

    // Build main query with proper ordering
    // Sort by: featured first, then by latest updated/created (newest first)
    queryBuilder = queryBuilder
      .orderBy('challenge.isFeatured', 'DESC')
      .addOrderBy('challenge.updatedAt', 'DESC', 'NULLS LAST')
      .addOrderBy('challenge.createdAt', 'DESC', 'NULLS LAST')
      .addOrderBy('challenge.endDate', 'DESC', 'NULLS LAST')

    // Apply pagination if provided
    if (page && limit) {
      const skip = (page - 1) * limit
      queryBuilder = queryBuilder.skip(skip).take(limit)
    }

    // Get paginated challenges first
    const challenges = await queryBuilder.getMany()

    // Then load leaderboard for each challenge separately to avoid pagination issues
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

    // Calculate participant count for each challenge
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

    // Use findOne with relations to ensure all fields are loaded
    const challenge = await repository.findOne({
      where: { id },
      relations: ['leaderboard'],
      order: {
        leaderboard: {
          rank: 'ASC'
        }
      }
    })

    if (!challenge) {
      return null
    }

    // Calculate participant count
    const participantsCount = await participantRepository.count({
      where: { challengeId: challenge.id, status: ParticipantStatus.ACTIVE }
    })

    return { ...challenge, participantsCount }
  }

  /**
   * Check if a user has joined a specific challenge
   */
  public async checkUserParticipation(userId: number, challengeId: string): Promise<boolean> {
    const repository = getChallengeParticipantRepository()
    
    const participant = await repository.findOne({
      where: { userId, challengeId, status: ParticipantStatus.ACTIVE }
    })

    return !!participant
  }

  /**
   * Get all challenges with participation status for a user
   */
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
    // Use transaction to ensure all related records are created
    return await AppDataSource.transaction(async (manager) => {
      const challengeRepository = manager.getRepository(Challenge)
      
      // Create main challenge record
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
        isFeatured: dto.isFeatured ?? false,
        createdBy: dto.createdBy,
        overviewContent: dto.overviewContent,
        dataResources: dto.dataResources,
        rulesContent: dto.rulesContent
      })

      const savedChallenge = await challengeRepository.save(challenge)

      // Create overview record if overview content is provided
      if (dto.overviewContent) {
        const overviewRepository = manager.getRepository(ChallengeOverview)
        const overview = overviewRepository.create({
          challengeId: dto.id,
          summary: dto.overviewContent.summary || '',
          overviewParagraphs: dto.overviewContent.overviewParagraphs || '',
          descriptionParagraphs: dto.overviewContent.descriptionParagraphs || '',
          awards: dto.overviewContent.awards || { first: 0, second: 0, third: 0 },
          prizePool: dto.overviewContent.prizePool || null,
          startDate: dto.overviewContent.startDate || null,
          maxSubmissions: dto.maxSubmissions ?? null
        })
        await manager.save(overview)

        // Save evaluation criteria if provided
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

      // Create data record if data resources are provided
      if (dto.dataResources) {
        const dataRepository = getChallengeDataRepository()
        const data = dataRepository.create({
          challengeId: dto.id,
          datasetDescription: dto.dataResources.datasetDescription || '',
          dataFields: dto.dataResources.dataFields || [],
          dataExplorerFiles: dto.dataResources.dataExplorerFiles || [],
          summary: dto.dataResources.summary || [],
          metadata: dto.dataResources.metadata || [],
          banner: dto.dataResources.banner || null,
          actions: dto.dataResources.actions || null
        })
        await manager.save(data)
      }

      // Create rules record if rules content is provided
      if (dto.rulesContent) {
        const rulesRepository = getChallengeRulesRepository()
        const rules = rulesRepository.create({
          challengeId: dto.id,
          description: dto.rulesContent.description || ''
        })
        await manager.save(rules)
      }

      return savedChallenge
    })
  }

  public async updateChallenge(id: string, dto: CreateChallengeDto): Promise<Challenge> {
    // Use transaction to ensure all related records are updated
    return await AppDataSource.transaction(async (manager) => {
      const challengeRepository = manager.getRepository(Challenge)
      
      // Check if challenge exists
      const existingChallenge = await challengeRepository.findOne({ where: { id } })
      if (!existingChallenge) {
        throw new Error('Challenge not found')
      }

      // Update main challenge record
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
        isFeatured: dto.isFeatured ?? false,
        overviewContent: dto.overviewContent,
        dataResources: dto.dataResources,
        rulesContent: dto.rulesContent
      })

      const updatedChallenge = await challengeRepository.findOne({ where: { id } })
      if (!updatedChallenge) {
        throw new Error('Failed to update challenge')
      }

      // Update overview record if overview content is provided
      if (dto.overviewContent) {
        const overviewRepository = manager.getRepository(ChallengeOverview)
        const existingOverview = await overviewRepository.findOne({ where: { challengeId: id } })
        
        if (existingOverview) {
          await overviewRepository.update(existingOverview.challengeId, {
            summary: dto.overviewContent.summary || '',
            overviewParagraphs: dto.overviewContent.overviewParagraphs || '',
            descriptionParagraphs: dto.overviewContent.descriptionParagraphs || '',
            awards: dto.overviewContent.awards || { first: 0, second: 0, third: 0 },
            prizePool: dto.overviewContent.prizePool || null,
            startDate: dto.overviewContent.startDate || null,
            maxSubmissions: dto.maxSubmissions ?? null
          })
        } else {
          const overview = overviewRepository.create({
            challengeId: id,
            summary: dto.overviewContent.summary || '',
            overviewParagraphs: dto.overviewContent.overviewParagraphs || '',
            descriptionParagraphs: dto.overviewContent.descriptionParagraphs || '',
            awards: dto.overviewContent.awards || { first: 0, second: 0, third: 0 },
            prizePool: dto.overviewContent.prizePool || null,
            startDate: dto.overviewContent.startDate || null,
            maxSubmissions: dto.maxSubmissions ?? null
          })
          await manager.save(overview)
        }

        // Update evaluation criteria - delete old ones and create new ones
        if (dto.overviewContent.evaluationCriteria && Array.isArray(dto.overviewContent.evaluationCriteria)) {
          const criterionRepository = getChallengeEvaluationCriterionRepository()
          // Delete existing criteria
          await criterionRepository.delete({ challengeId: id })
          // Create new criteria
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

      // Update data record if data resources are provided
      if (dto.dataResources) {
        const dataRepository = getChallengeDataRepository()
        const existingData = await dataRepository.findOne({ where: { challengeId: id } })
        
        if (existingData) {
          await dataRepository.update(existingData.challengeId, {
            datasetDescription: dto.dataResources.datasetDescription || '',
            dataFields: dto.dataResources.dataFields || [],
            dataExplorerFiles: dto.dataResources.dataExplorerFiles || [],
            summary: dto.dataResources.summary || [],
            metadata: dto.dataResources.metadata || [],
            banner: dto.dataResources.banner || null,
            actions: dto.dataResources.actions || null
            // Note: trainingFiles, testFiles, exampleSubmissionFiles, expectedOutputFiles
            // are managed separately through file uploads, not through the DTO
          })
        } else {
          const data = dataRepository.create({
            challengeId: id,
            datasetDescription: dto.dataResources.datasetDescription || '',
            dataFields: dto.dataResources.dataFields || [],
            dataExplorerFiles: dto.dataResources.dataExplorerFiles || [],
            summary: dto.dataResources.summary || [],
            metadata: dto.dataResources.metadata || [],
            banner: dto.dataResources.banner || null,
            actions: dto.dataResources.actions || null,
            trainingFiles: [],
            testFiles: null,
            exampleSubmissionFiles: null,
            expectedOutputFiles: null
          })
          await manager.save(data)
        }
      }

      // Update rules record if rules content is provided
      if (dto.rulesContent) {
        const rulesRepository = getChallengeRulesRepository()
        const existingRules = await rulesRepository.findOne({ where: { challengeId: id } })
        
        if (existingRules) {
          await rulesRepository.update(existingRules.challengeId, {
            description: dto.rulesContent.description || ''
          })
        } else {
          const rules = rulesRepository.create({
            challengeId: id,
            description: dto.rulesContent.description || ''
          })
          await manager.save(rules)
        }
      }

      return updatedChallenge
    })
  }

  public async deleteChallenge(id: string): Promise<void> {
    // Use transaction to ensure all related records are deleted
    await AppDataSource.transaction(async (manager) => {
      const challengeRepository = manager.getRepository(Challenge)
      
      // Delete the challenge (cascade should handle related records)
      const result = await challengeRepository.delete({ id })
      
      if (result.affected === 0) {
        throw new Error('Challenge not found')
      }
    })
  }
}
