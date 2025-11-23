import { AnalysisSessionEntity } from '@/models/entity/analysisSession.entity'
import { AppDataSource } from '@/repository/data-source'
import { Repository } from 'typeorm'

export const analysisSessionRepository: Repository<AnalysisSessionEntity> =
  AppDataSource.getRepository(AnalysisSessionEntity)
