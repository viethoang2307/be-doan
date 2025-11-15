import { DatasetColumnEntity } from '@/models/entity/datasetColumn.entity'
import { AppDataSource } from '@/repository/data-source'
import { Repository } from 'typeorm'

export const datasetColumnRepository: Repository<DatasetColumnEntity> = AppDataSource.getRepository(DatasetColumnEntity)
