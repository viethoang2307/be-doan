import { ChallengeCodeMeta } from '@/models/entity/challengeCode.entity'
import { getChallengeCodeRepository } from '@/repository/repository'

export class ChallengeCodeService {
  public async getChallengeCodeMeta(challengeId: string): Promise<ChallengeCodeMeta | null> {
    const repository = getChallengeCodeRepository()

    return repository.findOne({ where: { challengeId } })
  }
}
