import {
  Challenge,
  ChallengeDataResources,
  ChallengeOverviewContent,
  ChallengeRulesContent,
  ChallengeStatus
} from '@/models/entity/challenge.entity'
import { 
  getChallengeRepository,
  getChallengeOverviewRepository,
  getChallengeDataRepository,
  getChallengeRulesRepository,
  getChallengeEvaluationCriterionRepository,
  getChallengeDataFileRepository,
  getChallengeParticipantRepository
} from '@/repository/userRepo/user.repository'
import { ParticipantStatus } from '@/models/entity/challengeParticipant.entity'
import { AppDataSource } from '@/repository/data-source'

export interface CreateChallengeDto {
  id: string
  name: string
  description: string
  organizer: string
  phase?: string
  bannerImage?: string
  logo?: string
  tags?: string[]
  startDate?: string
  endDate?: string
  status: ChallengeStatus
  isFeatured?: boolean
  createdBy?: number
  overviewContent?: ChallengeOverviewContent
  dataResources?: ChallengeDataResources
  rulesContent?: ChallengeRulesContent
}

export type ChallengeWithCount = Challenge & { participantsCount: number }

export class ChallengeService {
  public async getAllChallenges(): Promise<ChallengeWithCount[]> {
    const repository = getChallengeRepository()
    const participantRepository = getChallengeParticipantRepository()

    const challenges = await repository
      .createQueryBuilder('challenge')
      .leftJoinAndSelect('challenge.leaderboard', 'leaderboard')
      .orderBy('challenge.isFeatured', 'DESC')
      .addOrderBy('challenge.endDate', 'DESC', 'NULLS LAST')
      .addOrderBy('leaderboard.rank', 'ASC')
      .getMany()

    // Calculate participant count for each challenge
    const challengesWithCounts = await Promise.all(
      challenges.map(async (challenge) => {
        const participantsCount = await participantRepository.count({
          where: { challengeId: challenge.id, status: ParticipantStatus.ACTIVE }
        })
        return { ...challenge, participantsCount }
      })
    )

    return challengesWithCounts
  }

  public async getChallengeById(id: string): Promise<ChallengeWithCount | null> {
    const repository = getChallengeRepository()
    const participantRepository = getChallengeParticipantRepository()

    const challenge = await repository
      .createQueryBuilder('challenge')
      .leftJoinAndSelect('challenge.leaderboard', 'leaderboard')
      .where('challenge.id = :id', { id })
      .orderBy('leaderboard.rank', 'ASC')
      .getOne()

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
  public async getAllChallengesWithParticipation(userId?: number): Promise<Array<ChallengeWithCount & { hasJoined?: boolean }>> {
    const challenges = await this.getAllChallenges()

    if (!userId) {
      return challenges.map(c => ({ ...c, hasJoined: false }))
    }

    const participantRepository = getChallengeParticipantRepository()
    const participations = await participantRepository.find({
      where: { userId, status: ParticipantStatus.ACTIVE }
    })

    const participationMap = new Map(participations.map(p => [p.challengeId, true]))

    return challenges.map(challenge => ({
      ...challenge,
      hasJoined: participationMap.get(challenge.id) || false
    }))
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
        organizer: dto.organizer,
        phase: dto.phase,
        bannerImage: dto.bannerImage,
        logo: dto.logo,
        tags: dto.tags ?? [],
        startDate: dto.startDate,
        endDate: dto.endDate,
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
        const overviewRepository = getChallengeOverviewRepository()
        const overview = overviewRepository.create({
          challengeId: dto.id,
          tagline: dto.overviewContent.tagline || '',
          summary: dto.overviewContent.summary || '',
          overviewParagraphs: dto.overviewContent.overviewParagraphs || [],
          descriptionParagraphs: dto.overviewContent.descriptionParagraphs || [],
          host: dto.overviewContent.host || dto.organizer,
          awards: dto.overviewContent.awards || { first: 0, second: 0, third: 0 },
          prizePool: dto.overviewContent.prizePool || null,
          startDate: dto.overviewContent.startDate || null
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
          datasetFiles: dto.dataResources.datasetFiles || [],
          dataFields: dto.dataResources.dataFields || [],
          dataExplorerFiles: dto.dataResources.dataExplorerFiles || [],
          summary: dto.dataResources.summary || [],
          metadata: dto.dataResources.metadata || [],
          banner: dto.dataResources.banner || null,
          actions: dto.dataResources.actions || null
        })
        await manager.save(data)

        // Save data files if provided
        if (dto.dataResources.datasetFiles && Array.isArray(dto.dataResources.datasetFiles)) {
          const dataFileRepository = getChallengeDataFileRepository()
          for (let i = 0; i < dto.dataResources.datasetFiles.length; i++) {
            const file = dto.dataResources.datasetFiles[i]
            const entity = dataFileRepository.create({
              challengeId: dto.id,
              fileName: file.name,
              filePath: file.filePath || '',
              description: file.description,
              fileSize: file.fileSize || null,
              fileType: file.fileType || null,
              displayOrder: i
            })
            await manager.save(entity)
          }
        }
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
}
