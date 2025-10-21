import { ChallengeOverview } from '@/models/entity/challengeOverview.entity'
import { getChallengeOverviewRepository } from '@/repository/repository'

export class ChallengeOverviewService {
  public async getChallengeOverview(challengeId: string): Promise<ChallengeOverview | null> {
    const repository = getChallengeOverviewRepository()

    return repository.findOne({ where: { challengeId } })
  }
}
