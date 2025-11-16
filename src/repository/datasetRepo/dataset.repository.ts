import { DatasetEntity } from '@/models/entity/dataset.entity'
import { AppDataSource } from '@/repository/data-source'
import { Repository } from 'typeorm'

export const datasetRepository: Repository<DatasetEntity> = AppDataSource.getRepository(DatasetEntity)
