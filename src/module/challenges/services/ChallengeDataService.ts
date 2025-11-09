import { ChallengeData } from '@/models/entity/challengeData.entity'
import { getChallengeDataRepository, getChallengeDataFileRepository } from '@/repository/challengeRepo/challenge.repository'

export class ChallengeDataService {
  public async getChallengeData(challengeId: string): Promise<ChallengeData | null> {
    const repository = getChallengeDataRepository()
    const dataFileRepository = getChallengeDataFileRepository()

    const challengeData = await repository.findOne({ where: { challengeId } })

    if (!challengeData) {
      return null
    }

    // Fetch files from challenge_data_file table
    const dataFiles = await dataFileRepository.find({
      where: { challengeId },
      order: { displayOrder: 'ASC' }
    })

    // Map files to the format expected by the frontend
    if (dataFiles.length > 0) {
      challengeData.datasetFiles = dataFiles.map((file) => ({
        name: file.fileName,
        description: file.description || '',
        filePath: file.filePath,
        fileSize: file.fileSize,
        fileType: file.fileType
      })) as any
    }

    return challengeData
  }
}
