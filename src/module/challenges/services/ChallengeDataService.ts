import { ChallengeData } from '@/models/entity/challengeData.entity'
import { getChallengeDataRepository } from '@/repository/challengeRepo/challenge.repository'

export class ChallengeDataService {
  public async getChallengeData(challengeId: string): Promise<ChallengeData | null> {
    const repository = getChallengeDataRepository()

    const challengeData = await repository.findOne({ where: { challengeId } })

    if (!challengeData) {
      return null
    }

    return challengeData
  }
}
