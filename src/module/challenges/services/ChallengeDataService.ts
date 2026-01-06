import { ChallengeData } from '@/models/entity/challengeData.entity'
import { ChallengeDataFileType } from '@/models/entity/challengeDataFile.entity'
import { getChallengeDataRepository, getChallengeDataFileRepository } from '@/repository/challengeRepo/challenge.repository'

export class ChallengeDataService {
  public async getChallengeData(challengeId: string): Promise<any | null> {
    const repository = getChallengeDataRepository()
    const dataFileRepository = getChallengeDataFileRepository()

    const challengeData = await repository.findOne({ where: { challengeId } })

    if (!challengeData) {
      return null
    }

    
    const dataFiles = await dataFileRepository.find({ 
      where: { challengeId },
      order: { createdAt: 'ASC' }
    })

    
    const trainingFiles = dataFiles
      .filter(f => f.category === ChallengeDataFileType.TRAINING)
      .map(f => ({
        fileName: f.fileName,
        filePath: f.filePath,
        description: f.description || undefined
      }))
    
    const testFile = dataFiles.find(f => f.category === ChallengeDataFileType.TEST)
    const exampleSubmissionFile = dataFiles.find(f => f.category === ChallengeDataFileType.EXAMPLE_SUBMISSION)

    
    const { scoringRowIndices, ...dataWithoutInternalFields } = challengeData

    
    return {
      ...dataWithoutInternalFields,
      trainingFiles: trainingFiles.length > 0 ? trainingFiles : undefined,
      testFiles: testFile ? {
        fileName: testFile.fileName,
        filePath: testFile.filePath,
        description: testFile.description || undefined
      } : undefined,
      exampleSubmissionFiles: exampleSubmissionFile ? {
        fileName: exampleSubmissionFile.fileName,
        filePath: exampleSubmissionFile.filePath,
        description: exampleSubmissionFile.description || undefined
      } : undefined
      
    }
  }
}
