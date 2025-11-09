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

    // Fetch evaluation criteria from separate table
    const criteria = await criterionRepository.find({
      where: { challengeId },
      order: { displayOrder: 'ASC' }
    })

    // Map to the expected format
    overview.evaluationCriteria = criteria.map(c => ({
      title: c.title,
      description: c.description,
      weight: c.weight ?? undefined
    }))

    return overview
  }
}
