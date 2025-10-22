import { ChallengeNotebook } from '@/models/entity/challengeNotebook.entity'
import { getChallengeNotebookRepository } from '@/repository/repository'

export class ChallengeNotebookService {
  public async getChallengeNotebooks(challengeId: string): Promise<ChallengeNotebook[]> {
    const repository = getChallengeNotebookRepository()

    return repository.find({ where: { challengeId }, order: { createdAt: 'ASC' } })
  }

  public async getChallengeNotebook(challengeId: string, notebookId: string): Promise<ChallengeNotebook | null> {
    const repository = getChallengeNotebookRepository()

    return repository.findOne({ where: { challengeId, id: notebookId } })
  }
}
