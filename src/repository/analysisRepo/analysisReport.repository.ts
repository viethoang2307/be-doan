import { AnalysisReportEntity } from '@/models/entity/analysisReport.entity'
import { AppDataSource } from '@/repository/data-source'
import { Repository } from 'typeorm'

export const analysisReportRepository: Repository<AnalysisReportEntity> =
  AppDataSource.getRepository(AnalysisReportEntity)
