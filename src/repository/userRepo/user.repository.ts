import { UserEntity } from '@/models/entity/user.entity'
import { Challenge } from '@/models/entity/challenge.entity'
import { ChallengeLeaderboardEntry } from '@/models/entity/challengeLeaderboard.entity'
import { ChallengeNotebook } from '@/models/entity/challengeNotebook.entity'
import { ChallengeOverview } from '@/models/entity/challengeOverview.entity'
import { ChallengeData } from '@/models/entity/challengeData.entity'
import { ChallengeCodeMeta } from '@/models/entity/challengeCode.entity'
import { ChallengeModelMeta } from '@/models/entity/challengeModel.entity'
import { ChallengeDiscussionTopic } from '@/models/entity/challengeDiscussion.entity'
import { ChallengeRules } from '@/models/entity/challengeRules.entity'
import { ChallengeSubmission } from '@/models/entity/challengeSubmission.entity'
import { ChallengeEvaluationCriterion } from '@/models/entity/challengeEvaluationCriterion.entity'
import { ChallengeDataFile } from '@/models/entity/challengeDataFile.entity'
import { ChallengeParticipant } from '@/models/entity/challengeParticipant.entity'
import { AppDataSource } from '@/repository/data-source'
import { Repository } from 'typeorm'

export const userRepository: Repository<any> = AppDataSource.getRepository(UserEntity)

export const getUserRepository = (): Repository<UserEntity> => {
  if (!AppDataSource.isInitialized) {
    throw new Error('Data source has not been initialized')
  }

  return AppDataSource.getRepository(UserEntity)
}

export const getChallengeRepository = (): Repository<Challenge> => {
  if (!AppDataSource.isInitialized) {
    throw new Error('Data source has not been initialized')
  }

  return AppDataSource.getRepository(Challenge)
}

export const getChallengeLeaderboardRepository = (): Repository<ChallengeLeaderboardEntry> => {
  if (!AppDataSource.isInitialized) {
    throw new Error('Data source has not been initialized')
  }

  return AppDataSource.getRepository(ChallengeLeaderboardEntry)
}

export const getChallengeNotebookRepository = (): Repository<ChallengeNotebook> => {
  if (!AppDataSource.isInitialized) {
    throw new Error('Data source has not been initialized')
  }

  return AppDataSource.getRepository(ChallengeNotebook)
}

export const getChallengeOverviewRepository = (): Repository<ChallengeOverview> => {
  if (!AppDataSource.isInitialized) {
    throw new Error('Data source has not been initialized')
  }

  return AppDataSource.getRepository(ChallengeOverview)
}

export const getChallengeDataRepository = (): Repository<ChallengeData> => {
  if (!AppDataSource.isInitialized) {
    throw new Error('Data source has not been initialized')
  }

  return AppDataSource.getRepository(ChallengeData)
}

export const getChallengeCodeRepository = (): Repository<ChallengeCodeMeta> => {
  if (!AppDataSource.isInitialized) {
    throw new Error('Data source has not been initialized')
  }

  return AppDataSource.getRepository(ChallengeCodeMeta)
}

export const getChallengeModelRepository = (): Repository<ChallengeModelMeta> => {
  if (!AppDataSource.isInitialized) {
    throw new Error('Data source has not been initialized')
  }

  return AppDataSource.getRepository(ChallengeModelMeta)
}

export const getChallengeDiscussionRepository = (): Repository<ChallengeDiscussionTopic> => {
  if (!AppDataSource.isInitialized) {
    throw new Error('Data source has not been initialized')
  }

  return AppDataSource.getRepository(ChallengeDiscussionTopic)
}

export const getChallengeRulesRepository = (): Repository<ChallengeRules> => {
  if (!AppDataSource.isInitialized) {
    throw new Error('Data source has not been initialized')
  }

  return AppDataSource.getRepository(ChallengeRules)
}

export const getChallengeSubmissionRepository = (): Repository<ChallengeSubmission> => {
  if (!AppDataSource.isInitialized) {
    throw new Error('Data source has not been initialized')
  }

  return AppDataSource.getRepository(ChallengeSubmission)
}

export const getChallengeEvaluationCriterionRepository = (): Repository<ChallengeEvaluationCriterion> => {
  if (!AppDataSource.isInitialized) {
    throw new Error('Data source has not been initialized')
  }

  return AppDataSource.getRepository(ChallengeEvaluationCriterion)
}

export const getChallengeDataFileRepository = (): Repository<ChallengeDataFile> => {
  if (!AppDataSource.isInitialized) {
    throw new Error('Data source has not been initialized')
  }

  return AppDataSource.getRepository(ChallengeDataFile)
}

export const getChallengeParticipantRepository = (): Repository<ChallengeParticipant> => {
  if (!AppDataSource.isInitialized) {
    throw new Error('Data source has not been initialized')
  }

  return AppDataSource.getRepository(ChallengeParticipant)
}
