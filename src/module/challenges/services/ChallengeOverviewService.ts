import { ChallengeOverview } from '@/models/entity/challengeOverview.entity'
import { getChallengeOverviewRepository, getChallengeEvaluationCriterionRepository } from '@/repository/challengeRepo/challenge.repository'

export class ChallengeOverviewService {
  public async getChallengeOverview(challengeId: string): Promise<ChallengeOverview | null> {
    const repository = getChallengeOverviewRepository()
    const criterionRepository = getChallengeEvaluationCriterionRepository()

    const overview = await repository.findOne({ where: { challengeId } })
    
    if (!overview) {
      return null
    }

    // Note: evaluationCriteria is loaded from challenge_evaluation_criterion table
    // but not stored in challenge_overview table anymore
    
    return overview
  }
}
