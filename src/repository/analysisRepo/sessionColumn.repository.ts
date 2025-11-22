import { SessionColumnEntity } from '@/models/entity/sessionColumn.entity'
import { AppDataSource } from '@/repository/data-source'
import { Repository } from 'typeorm'

export const sessionColumnRepository: Repository<SessionColumnEntity> =
  AppDataSource.getRepository(SessionColumnEntity)
