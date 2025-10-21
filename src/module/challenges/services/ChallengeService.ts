import { Challenge } from '@/models/entity/challenge.entity'
import { getChallengeRepository } from '@/repository/repository'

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
}
