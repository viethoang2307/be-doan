import { DatasetTableEntity } from '@/models/entity/datasetTable.entity'
import { AppDataSource } from '@/repository/data-source'
import { Repository } from 'typeorm'

export const datasetTableRepository: Repository<DatasetTableEntity> = AppDataSource.getRepository(DatasetTableEntity)
