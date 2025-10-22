import { ChallengeModelMeta } from '@/models/entity/challengeModel.entity'
import { getChallengeModelRepository } from '@/repository/repository'

export class ChallengeModelService {
  public async getChallengeModelMeta(challengeId: string): Promise<ChallengeModelMeta | null> {
    const repository = getChallengeModelRepository()

    return repository.findOne({ where: { challengeId } })
  }
}
