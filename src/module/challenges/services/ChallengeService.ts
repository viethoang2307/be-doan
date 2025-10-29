import {
  Challenge,
  ChallengeDataResources,
  ChallengeOverviewContent,
  ChallengeRulesContent,
  ChallengeStatus
} from '@/models/entity/challenge.entity'
import { getChallengeRepository } from '@/repository/repository'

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

export class ChallengeService {
  public async getAllChallenges(): Promise<Challenge[]> {
    const repository = getChallengeRepository()

    return repository
      .createQueryBuilder('challenge')
      .leftJoinAndSelect('challenge.leaderboard', 'leaderboard')
      .orderBy('challenge.isFeatured', 'DESC')
      .addOrderBy('challenge.endDate', 'DESC', 'NULLS LAST')
      .addOrderBy('leaderboard.rank', 'ASC')
      .getMany()
  }

  public async getChallengeById(id: string): Promise<Challenge | null> {
    const repository = getChallengeRepository()

    return repository
      .createQueryBuilder('challenge')
      .leftJoinAndSelect('challenge.leaderboard', 'leaderboard')
      .where('challenge.id = :id', { id })
      .orderBy('leaderboard.rank', 'ASC')
      .getOne()
  }

  public async createChallenge(dto: CreateChallengeDto): Promise<Challenge> {
    const repository = getChallengeRepository()

    const challenge = repository.create({
      id: dto.id,
      name: dto.name,
      description: dto.description,
      organizer: dto.organizer,
      phase: dto.phase,
      bannerImage: dto.bannerImage,
      logo: dto.logo,
      tags: dto.tags ?? [],
      participantsCount: 0,
      startDate: dto.startDate,
      endDate: dto.endDate,
      status: dto.status,
      isFeatured: dto.isFeatured ?? false,
      createdBy: dto.createdBy,
      overviewContent: dto.overviewContent,
      dataResources: dto.dataResources,
      rulesContent: dto.rulesContent
    })

    return repository.save(challenge)
  }
}
