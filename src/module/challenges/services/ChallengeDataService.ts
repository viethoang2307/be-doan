import { ChallengeData } from '@/models/entity/challengeData.entity'
import { getChallengeDataRepository } from '@/repository/repository'

export class ChallengeDataService {
  public async getChallengeData(challengeId: string): Promise<ChallengeData | null> {
    const repository = getChallengeDataRepository()

    return repository.findOne({ where: { challengeId } })
  }
}
