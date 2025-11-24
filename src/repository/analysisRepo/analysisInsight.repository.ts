import { AnalysisInsightEntity } from '@/models/entity/analysisInsight.entity'
import { AppDataSource } from '@/repository/data-source'
import { Repository } from 'typeorm'

export const analysisInsightRepository: Repository<AnalysisInsightEntity> =
  AppDataSource.getRepository(AnalysisInsightEntity)
