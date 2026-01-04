import { DownloadHistoryEntity } from '@/models'
import { AppDataSource } from '@/repository/data-source'
import { Repository } from 'typeorm'

export const datasetDownloadHistoryRepository: Repository<DownloadHistoryEntity> =
  AppDataSource.getRepository(DownloadHistoryEntity)
