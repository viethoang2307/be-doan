import { SavedQueryEntity } from '@/models/entity/savedQuery.entity'
import { AppDataSource } from '@/repository/data-source'
import { Repository } from 'typeorm'

export const savedQueryRepository: Repository<SavedQueryEntity> =
  AppDataSource.getRepository(SavedQueryEntity)
